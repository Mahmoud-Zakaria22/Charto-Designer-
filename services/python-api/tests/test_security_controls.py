from __future__ import annotations

import hashlib

import pytest
from fastapi.testclient import TestClient

from app.core.security import SlidingWindowRateLimiter
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.file_validation import ValidatedMetadata, validate_content
from app.main import app


def test_sliding_rate_limit_expires_and_returns_retry_after() -> None:
    now = [100.0]
    limiter = SlidingWindowRateLimiter(
        clock=lambda: now[0],
        limit=2,
        window_seconds=10,
    )
    assert limiter.check("actor").allowed
    assert limiter.check("actor").allowed
    denied = limiter.check("actor")
    assert not denied.allowed and denied.retry_after_seconds > 0
    now[0] = 111
    assert limiter.check("actor").allowed


def test_api_responses_include_security_and_request_headers() -> None:
    response = TestClient(app).get("/health/live", headers={"X-Request-Id": "test-request"})
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["x-request-id"] == "test-request"
    assert response.headers["cache-control"] == "no-store"


def test_eicar_upload_is_rejected_before_parsing() -> None:
    content = b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    metadata = ValidatedMetadata(
        extension=".csv",
        filename="eicar.csv",
        mime_type="text/csv",
        sha256=hashlib.sha256(content).hexdigest(),
        size_bytes=len(content),
    )
    with pytest.raises(DataPipelineError) as caught:
        validate_content(content, metadata)
    assert caught.value.code == "MALWARE_DETECTED"
