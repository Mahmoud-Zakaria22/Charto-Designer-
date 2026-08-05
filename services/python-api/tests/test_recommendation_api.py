from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.api.routes.datasets import get_dataset_service
from app.data_pipeline.authorization import DataActor
from app.data_pipeline.dataset_contracts import (
    DatasetColumnSchema,
    DatasetVersionResponse,
)
from app.main import app

USER_ID = uuid.uuid4()
VERSION_ID = uuid.uuid4()
TRUSTED_HEADERS = {
    "X-Charto-User-Id": str(USER_ID),
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
}


class FakeDatasetService:
    def get_version(
        self,
        version_id: uuid.UUID,
        actor: DataActor,
    ) -> DatasetVersionResponse:
        assert version_id == VERSION_ID
        assert actor.user_id == USER_ID
        return DatasetVersionResponse(
            dataset_version_id=VERSION_ID,
            dataset_id=uuid.uuid4(),
            cleaning_run_id=uuid.uuid4(),
            version=1,
            row_count=3,
            parquet_sha256="a" * 64,
            schema=[
                DatasetColumnSchema(
                    name="region",
                    source_name="Region",
                    inferred_type="text",
                    nullable=False,
                ),
                DatasetColumnSchema(
                    name="sales",
                    source_name="Sales",
                    inferred_type="number",
                    nullable=False,
                ),
            ],
            preview=[
                ["North", 12.0],
                ["South", 18.0],
                ["West", 15.0],
            ],
            created_at="2026-07-28T12:00:00Z",  # type: ignore[arg-type]
        )


def test_recommendations_are_generated_from_authorized_dataset_version() -> None:
    app.dependency_overrides[get_dataset_service] = lambda: FakeDatasetService()
    client = TestClient(app)
    try:
        denied = client.get(f"/v1/dataset-versions/{VERSION_ID}/recommendations")
        response = client.get(
            f"/v1/dataset-versions/{VERSION_ID}/recommendations",
            headers=TRUSTED_HEADERS,
        )
    finally:
        app.dependency_overrides.clear()

    assert denied.status_code == 401
    assert response.status_code == 200
    body = response.json()
    assert body["datasetVersionId"] == str(VERSION_ID)
    assert any(recommendation["chartType"] == "bar" for recommendation in body["recommendations"])
    assert body["profile"]["rowCount"] == 3
