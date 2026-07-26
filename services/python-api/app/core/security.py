from __future__ import annotations

import logging
import secrets
import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

LOGGER = logging.getLogger("charto.security")


@dataclass(frozen=True)
class RateLimitDecision:
    allowed: bool
    remaining: int
    retry_after_seconds: int


class SlidingWindowRateLimiter:
    def __init__(
        self,
        *,
        limit: int,
        window_seconds: int,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.limit = limit
        self.window_seconds = window_seconds
        self.clock = clock
        self._requests: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> RateLimitDecision:
        now = self.clock()
        entries = self._requests[key]
        threshold = now - self.window_seconds
        while entries and entries[0] <= threshold:
            entries.popleft()
        if len(entries) >= self.limit:
            retry_after = max(1, int(entries[0] + self.window_seconds - now) + 1)
            return RateLimitDecision(False, 0, retry_after)
        entries.append(now)
        return RateLimitDecision(True, self.limit - len(entries), 0)


class SecurityMiddleware(BaseHTTPMiddleware):
    def __init__(
        self,
        app: object,
        *,
        rate_limit: int = 600,
        rate_window_seconds: int = 60,
    ) -> None:
        super().__init__(app)  # type: ignore[arg-type]
        self.limiter = SlidingWindowRateLimiter(
            limit=rate_limit,
            window_seconds=rate_window_seconds,
        )

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        started = time.monotonic()
        request_id = request.headers.get("X-Request-Id") or secrets.token_hex(12)
        if request.url.path.startswith("/v1/"):
            actor = request.headers.get("X-Charto-User-Id")
            forwarded = request.headers.get("X-Forwarded-For", "").split(",", maxsplit=1)[0]
            key = (
                actor or forwarded.strip() or (request.client.host if request.client else "unknown")
            )
            decision = self.limiter.check(f"{key}:{request.url.path}")
            if not decision.allowed:
                response = Response(
                    content='{"detail":{"code":"RATE_LIMITED","message":"Try again shortly."}}',
                    media_type="application/json",
                    status_code=429,
                )
                response.headers["Retry-After"] = str(decision.retry_after_seconds)
                return _secure(response, request_id)
        response = await call_next(request)
        elapsed_ms = round((time.monotonic() - started) * 1_000, 2)
        LOGGER.info(
            "request_complete method=%s path=%s status=%s duration_ms=%s request_id=%s",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
            request_id,
        )
        return _secure(response, request_id)


def _secure(response: Response, request_id: str) -> Response:
    response.headers.setdefault("Cache-Control", "no-store")
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Request-Id"] = request_id
    return response
