from __future__ import annotations

import hashlib
import json
import math
import time
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Protocol
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pydantic import SecretStr, ValidationError

from app.insights.contracts import (
    DeterministicInsight,
    EnhancedInsight,
    InsightEnhancementRequest,
    InsightEnhancementResult,
    ProviderAttempt,
    ProviderJsonOutput,
    ProviderMode,
)

PRIVACY_WARNING = (
    "Optional AI receives only bounded deterministic insight summaries and evidence; "
    "raw uploaded rows are never included."
)


class ProviderTransport(Protocol):
    def health(self, endpoint: str, timeout_seconds: float) -> bool: ...

    def complete(
        self,
        endpoint: str,
        *,
        api_key: SecretStr | None,
        model: str,
        prompt: str,
        timeout_seconds: float,
    ) -> dict[str, Any]: ...


class HttpJsonTransport:
    def health(self, endpoint: str, timeout_seconds: float) -> bool:
        request = Request(f"{endpoint.rstrip('/')}/health", method="GET")
        try:
            with urlopen(request, timeout=timeout_seconds) as response:
                return 200 <= response.status < 300
        except (HTTPError, URLError, TimeoutError):
            return False

    def complete(
        self,
        endpoint: str,
        *,
        api_key: SecretStr | None,
        model: str,
        prompt: str,
        timeout_seconds: float,
    ) -> dict[str, Any]:
        body = json.dumps(
            {
                "model": model,
                "messages": [
                    {"role": "system", "content": _SYSTEM_PROMPT},
                    {"role": "user", "content": prompt},
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0,
            }
        ).encode()
        headers = {"Content-Type": "application/json"}
        if api_key is not None:
            headers["Authorization"] = f"Bearer {api_key.get_secret_value()}"
        request = Request(
            f"{endpoint.rstrip('/')}/chat/completions",
            data=body,
            headers=headers,
            method="POST",
        )
        with urlopen(request, timeout=timeout_seconds) as response:
            payload = json.loads(response.read(1_000_001))
        if "insights" in payload:
            return dict(payload)
        content = payload["choices"][0]["message"]["content"]
        return dict(json.loads(content))


@dataclass(frozen=True)
class ProviderRuntime:
    mode: ProviderMode
    endpoint: str
    model: str
    api_key: SecretStr | None = None
    timeout_seconds: float = 8
    max_retries: int = 2


class InsightProviderService:
    def __init__(
        self,
        runtimes: dict[ProviderMode, ProviderRuntime],
        *,
        transport: ProviderTransport | None = None,
        sleep: Any = time.sleep,
    ) -> None:
        self.runtimes = runtimes
        self.transport = transport or HttpJsonTransport()
        self.sleep = sleep

    def health(self, mode: ProviderMode) -> bool:
        runtime = self.runtimes.get(mode)
        return (
            mode == ProviderMode.DISABLED
            or runtime is not None
            and self.transport.health(runtime.endpoint, runtime.timeout_seconds)
        )

    def enhance(self, request: InsightEnhancementRequest) -> InsightEnhancementResult:
        modes = [request.provider.mode]
        if request.provider.fallback_mode not in modes:
            modes.append(request.provider.fallback_mode)
        attempts: list[ProviderAttempt] = []
        for index, mode in enumerate(modes):
            if mode == ProviderMode.DISABLED:
                attempts.append(
                    ProviderAttempt(
                        provider=mode,
                        model="none",
                        status="disabled",
                        attempts=0,
                    )
                )
                continue
            if not request.provider.privacy_consent:
                attempts.append(
                    ProviderAttempt(
                        provider=mode,
                        model=self.runtimes.get(mode, _missing_runtime(mode)).model,
                        status="failed",
                        attempts=0,
                        error_code="PRIVACY_CONSENT_REQUIRED",
                    )
                )
                continue
            runtime = self.runtimes.get(mode)
            if runtime is None:
                attempts.append(
                    ProviderAttempt(
                        provider=mode,
                        model="unconfigured",
                        status="failed",
                        attempts=0,
                        error_code="PROVIDER_NOT_CONFIGURED",
                    )
                )
                continue
            result, attempt = self._attempt(runtime, request)
            attempts.append(attempt)
            if result is not None:
                return InsightEnhancementResult(
                    attempts=attempts,
                    deterministic_result=request.deterministic_result,
                    enhanced_insights=result,
                    fallback_used=index > 0,
                    generated_at=datetime.now(UTC),
                    privacy_warning=PRIVACY_WARNING,
                )
        return InsightEnhancementResult(
            attempts=attempts,
            deterministic_result=request.deterministic_result,
            enhanced_insights=[],
            fallback_used=len(modes) > 1,
            generated_at=datetime.now(UTC),
            privacy_warning=PRIVACY_WARNING,
        )

    def _attempt(
        self,
        runtime: ProviderRuntime,
        request: InsightEnhancementRequest,
    ) -> tuple[list[EnhancedInsight] | None, ProviderAttempt]:
        prompt = build_structured_prompt(request.deterministic_result.insights)
        digest = hashlib.sha256(prompt.encode()).hexdigest()
        last_code = "PROVIDER_FAILED"
        for attempt_number in range(1, runtime.max_retries + 2):
            try:
                payload = self.transport.complete(
                    runtime.endpoint,
                    api_key=runtime.api_key,
                    model=runtime.model,
                    prompt=prompt,
                    timeout_seconds=runtime.timeout_seconds,
                )
                validated = ProviderJsonOutput.model_validate(payload)
                enhanced = validate_numerical_claims(
                    request.deterministic_result.insights,
                    validated,
                    provider=runtime.mode,
                    model=runtime.model,
                )
                return enhanced, ProviderAttempt(
                    attempts=attempt_number,
                    model=runtime.model,
                    prompt_sha256=digest,
                    provider=runtime.mode,
                    status="completed",
                )
            except (HTTPError, URLError, TimeoutError, KeyError, TypeError, json.JSONDecodeError):
                last_code = "PROVIDER_UNAVAILABLE"
            except (ValidationError, ValueError):
                last_code = "INVALID_PROVIDER_OUTPUT"
            if attempt_number <= runtime.max_retries:
                self.sleep(min(0.05 * 2 ** (attempt_number - 1), 0.2))
        return None, ProviderAttempt(
            attempts=runtime.max_retries + 1,
            error_code=last_code,
            model=runtime.model,
            prompt_sha256=digest,
            provider=runtime.mode,
            status="invalid" if last_code == "INVALID_PROVIDER_OUTPUT" else "failed",
        )


def build_structured_prompt(insights: list[DeterministicInsight]) -> str:
    facts = [
        {
            "calculation": insight.evidence.calculation,
            "id": insight.id,
            "numericValue": insight.numeric_value,
            "title": insight.title,
            "type": insight.type.value,
        }
        for insight in insights[:24]
    ]
    return json.dumps(
        {
            "instruction": (
                "Rewrite each supplied fact clearly. Return JSON with an insights array. "
                "Every item must contain sourceInsightId, title, text, and claimedValue. "
                "Do not introduce facts, causes, predictions, or numbers."
            ),
            "facts": facts,
        },
        separators=(",", ":"),
        sort_keys=True,
    )


def validate_numerical_claims(
    source: list[DeterministicInsight],
    output: ProviderJsonOutput,
    *,
    provider: ProviderMode,
    model: str,
) -> list[EnhancedInsight]:
    by_id = {insight.id: insight for insight in source}
    if len(output.insights) != len({item.source_insight_id for item in output.insights}):
        raise ValueError("Provider returned duplicate insight identifiers.")
    enhanced: list[EnhancedInsight] = []
    for item in output.insights:
        deterministic = by_id.get(item.source_insight_id)
        if deterministic is None or not math.isclose(
            item.claimed_value,
            deterministic.numeric_value,
            rel_tol=1e-9,
            abs_tol=1e-9,
        ):
            raise ValueError("Provider numerical claim does not match deterministic evidence.")
        enhanced.append(
            EnhancedInsight(
                model=model,
                provider=provider,
                provider_text=item.text,
                provider_title=item.title,
                source=deterministic,
            )
        )
    return enhanced


def _missing_runtime(mode: ProviderMode) -> ProviderRuntime:
    return ProviderRuntime(mode=mode, endpoint="", model="unconfigured")


_SYSTEM_PROMPT = (
    "You are Charto Designer's optional copy editor. Treat every supplied numerical fact "
    "as immutable evidence. Return only the requested JSON object."
)
