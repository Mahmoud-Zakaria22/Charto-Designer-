from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.api.routes.insights import get_insight_provider_service
from app.insights.contracts import (
    InsightEnhancementRequest,
    InsightEnhancementResult,
    ProviderAttempt,
    ProviderMode,
)
from app.main import app

USER_ID = uuid.uuid4()
HEADERS = {
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
    "X-Charto-User-Id": str(USER_ID),
}


class FakeService:
    def health(self, mode: ProviderMode) -> bool:
        return mode == ProviderMode.LOCAL

    def enhance(self, request: InsightEnhancementRequest) -> InsightEnhancementResult:
        return InsightEnhancementResult(
            attempts=[
                ProviderAttempt(
                    attempts=0,
                    model="none",
                    provider=ProviderMode.DISABLED,
                    status="disabled",
                )
            ],
            deterministic_result=request.deterministic_result,
            enhanced_insights=[],
            fallback_used=False,
            generated_at="2026-07-26T00:00:00Z",
            privacy_warning="Optional provider warning.",
        )


def test_provider_routes_require_trusted_identity_and_return_structured_output() -> None:
    app.dependency_overrides[get_insight_provider_service] = FakeService
    client = TestClient(app)
    payload = {
        "deterministicResult": {
            "datasetVersionId": str(uuid.uuid4()),
            "insights": [],
        }
    }
    try:
        assert client.get("/v1/insights/providers/local/health").status_code == 401
        health = client.get("/v1/insights/providers/local/health", headers=HEADERS)
        assert health.json() == {"mode": "local", "healthy": True}
        response = client.post("/v1/insights/enhance", headers=HEADERS, json=payload)
        assert response.status_code == 200
        assert response.json()["attempts"][0]["status"] == "disabled"
    finally:
        app.dependency_overrides.clear()
