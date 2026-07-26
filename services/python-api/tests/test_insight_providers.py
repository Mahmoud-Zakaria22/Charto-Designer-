from __future__ import annotations

import json
import uuid
from typing import Any

from pydantic import SecretStr

from app.insights.contracts import (
    InsightEnhancementRequest,
    InsightRequest,
    ProviderMode,
    ProviderSelection,
)
from app.insights.engine import generate_insights
from app.insights.providers import (
    InsightProviderService,
    ProviderRuntime,
    build_structured_prompt,
)


def _deterministic():
    return generate_insights(
        InsightRequest(
            category_field="quarter",
            dataset_version_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
            rows=[
                {"quarter": "Q1", "revenue": 100},
                {"quarter": "Q2", "revenue": 120},
                {"quarter": "Q3", "revenue": 150},
            ],
            value_field="revenue",
        )
    )


class FakeTransport:
    def __init__(self, *, fail_remote: bool = False, invalid_number: bool = False) -> None:
        self.fail_remote = fail_remote
        self.invalid_number = invalid_number
        self.prompts: list[str] = []
        self.keys: list[str | None] = []

    def health(self, endpoint: str, timeout_seconds: float) -> bool:
        return endpoint.startswith("http") and timeout_seconds > 0

    def complete(
        self,
        endpoint: str,
        *,
        api_key: SecretStr | None,
        model: str,
        prompt: str,
        timeout_seconds: float,
    ) -> dict[str, Any]:
        del model, timeout_seconds
        self.prompts.append(prompt)
        self.keys.append(api_key.get_secret_value() if api_key else None)
        if self.fail_remote and "remote" in endpoint:
            raise TimeoutError
        facts = json.loads(prompt)["facts"]
        return {
            "insights": [
                {
                    "sourceInsightId": fact["id"],
                    "title": f"Clear {fact['title']}",
                    "text": f"Verified value: {fact['numericValue']}.",
                    "claimedValue": fact["numericValue"] + (1 if self.invalid_number else 0),
                }
                for fact in facts
            ]
        }


def _service(transport: FakeTransport) -> InsightProviderService:
    return InsightProviderService(
        {
            ProviderMode.REMOTE: ProviderRuntime(
                api_key=SecretStr("provider-secret"),
                endpoint="https://remote.example",
                max_retries=1,
                mode=ProviderMode.REMOTE,
                model="remote-model",
            ),
            ProviderMode.LOCAL: ProviderRuntime(
                endpoint="http://127.0.0.1:11434",
                max_retries=0,
                mode=ProviderMode.LOCAL,
                model="local-model",
            ),
        },
        sleep=lambda _: None,
        transport=transport,
    )


def test_disabled_mode_never_calls_a_provider() -> None:
    transport = FakeTransport()
    result = _service(transport).enhance(
        InsightEnhancementRequest(deterministic_result=_deterministic())
    )
    assert result.enhanced_insights == []
    assert result.attempts[0].status == "disabled"
    assert transport.prompts == []


def test_remote_failure_falls_back_to_local_without_blocking() -> None:
    transport = FakeTransport(fail_remote=True)
    result = _service(transport).enhance(
        InsightEnhancementRequest(
            deterministic_result=_deterministic(),
            provider=ProviderSelection(
                fallback_mode=ProviderMode.LOCAL,
                mode=ProviderMode.REMOTE,
                privacy_consent=True,
            ),
        )
    )
    assert result.fallback_used
    assert [attempt.status for attempt in result.attempts] == ["failed", "completed"]
    assert result.enhanced_insights
    assert all(item.provider == ProviderMode.LOCAL for item in result.enhanced_insights)


def test_invalid_numbers_fail_closed_to_deterministic_evidence() -> None:
    result = _service(FakeTransport(invalid_number=True)).enhance(
        InsightEnhancementRequest(
            deterministic_result=_deterministic(),
            provider=ProviderSelection(
                mode=ProviderMode.REMOTE,
                privacy_consent=True,
            ),
        )
    )
    assert result.enhanced_insights == []
    assert result.attempts[0].status == "invalid"
    assert result.deterministic_result.insights


def test_prompt_is_bounded_structured_and_excludes_raw_rows() -> None:
    prompt = build_structured_prompt(_deterministic().insights)
    assert "Q1" not in prompt
    assert "quarter" not in prompt
    assert len(json.loads(prompt)["facts"]) <= 24
    assert "numericValue" in prompt
