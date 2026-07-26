from __future__ import annotations

import hashlib
import uuid
from typing import cast

from fastapi.testclient import TestClient

from app.api.routes.uploads import get_upload_service
from app.data_pipeline.authorization import DataActor
from app.data_pipeline.contracts import (
    UploadGrantRequest,
    UploadGrantResponse,
    UploadStoredResponse,
)
from app.data_pipeline.errors import DataPipelineError
from app.main import app

USER_ID = uuid.uuid4()
PROJECT_ID = uuid.uuid4()
UPLOAD_ID = uuid.uuid4()
TRUSTED_HEADERS = {
    "X-Charto-User-Id": str(USER_ID),
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
}


class FakeUploadService:
    def __init__(self) -> None:
        self.stored = False

    def create_grant(
        self,
        project_id: uuid.UUID,
        actor: DataActor,
        request: UploadGrantRequest,
    ) -> UploadGrantResponse:
        assert project_id == PROJECT_ID
        assert actor.user_id == USER_ID
        assert request.filename == "data.csv"
        return UploadGrantResponse(
            upload_id=UPLOAD_ID,
            upload_url=f"/v1/uploads/{UPLOAD_ID}/content?token={'t' * 24}",
            expires_at="2026-07-26T12:00:00Z",  # type: ignore[arg-type]
        )

    def store(
        self,
        upload_id: uuid.UUID,
        token: str,
        content: bytes,
    ) -> UploadStoredResponse:
        assert upload_id == UPLOAD_ID
        assert token == "t" * 24
        assert content == b"Name,Value\nA,1\n"
        if self.stored:
            raise DataPipelineError(
                "UPLOAD_ALREADY_FINALIZED",
                "The upload grant has already been finalized.",
                409,
            )
        self.stored = True
        return UploadStoredResponse(upload_id=upload_id, status="stored")


def test_upload_grant_requires_trusted_bff_identity() -> None:
    service = FakeUploadService()
    app.dependency_overrides[get_upload_service] = lambda: service
    client = TestClient(app)
    content = b"Name,Value\nA,1\n"
    payload = {
        "filename": "data.csv",
        "mimeType": "text/csv",
        "sizeBytes": len(content),
        "sha256": hashlib.sha256(content).hexdigest(),
    }
    try:
        denied = client.post(f"/v1/projects/{PROJECT_ID}/uploads", json=payload)
        allowed = client.post(
            f"/v1/projects/{PROJECT_ID}/uploads",
            json=payload,
            headers=TRUSTED_HEADERS,
        )
    finally:
        app.dependency_overrides.clear()

    assert denied.status_code == 401
    assert denied.json()["detail"]["code"] == "DATA_API_AUTH_REQUIRED"
    assert allowed.status_code == 201
    assert allowed.json()["uploadId"] == str(UPLOAD_ID)


def test_signed_content_put_is_single_use() -> None:
    service = FakeUploadService()
    app.dependency_overrides[get_upload_service] = lambda: service
    client = TestClient(app)
    url = f"/v1/uploads/{UPLOAD_ID}/content?token={'t' * 24}"
    try:
        stored = client.put(url, content=b"Name,Value\nA,1\n")
        replayed = client.put(url, content=b"Name,Value\nA,1\n")
    finally:
        app.dependency_overrides.clear()

    assert stored.status_code == 200
    assert stored.json() == {"uploadId": str(UPLOAD_ID), "status": "stored"}
    assert replayed.status_code == 409
    assert replayed.json()["detail"]["code"] == "UPLOAD_ALREADY_FINALIZED"


def test_api_schema_exposes_approved_data_and_template_import_routes_only() -> None:
    client = TestClient(app)
    schema = cast(dict[str, object], client.get("/openapi.json").json())
    paths = cast(dict[str, object], schema["paths"])

    assert "/v1/projects/{project_id}/uploads" in paths
    assert "/v1/uploads/{upload_id}/content" in paths
    assert "/v1/uploads/{upload_id}/inspect" in paths
    assert "/v1/uploads/{upload_id}/workbook" in paths
    assert "/v1/uploads/{upload_id}/datasets" in paths
    assert "/v1/datasets/{dataset_id}/cleaning-runs" in paths
    assert "/v1/cleaning-runs/{run_id}/approve" in paths
    assert "/v1/datasets/{dataset_id}/versions" in paths
    assert "/v1/dataset-versions/{version_id}" in paths
    assert "/v1/admin/templates" in paths
    assert "/v1/admin/templates/{template_id}/versions" in paths
    assert "/v1/admin/templates/{template_id}/publish" in paths
    assert "/v1/exports" in paths
    assert "/v1/exports/{job_id}/process" in paths
    assert "/v1/exports/{job_id}/retry" in paths
    assert "/v1/exports/{job_id}/download" in paths
    assert "/v1/datasets/{dataset_id}/recommendations" not in paths
    assert "/v1/projects/{project_id}/charts" not in paths
    assert "/v1/templates" not in paths
