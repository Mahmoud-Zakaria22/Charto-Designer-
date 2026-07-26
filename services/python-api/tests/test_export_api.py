from __future__ import annotations

import uuid
from datetime import UTC, datetime

from fastapi.testclient import TestClient

from app.api.routes.exports import get_export_service
from app.data_pipeline.authorization import DataActor
from app.exports.contracts import (
    CreateExportRequest,
    ExportFormat,
    ExportJobDetail,
    ExportOptions,
    ExportSourceKind,
    ExportStatus,
)
from app.main import app

USER_ID = uuid.uuid4()
PROJECT_ID = uuid.uuid4()
SOURCE_ID = uuid.uuid4()
JOB_ID = uuid.uuid4()
TRUSTED_HEADERS = {
    "X-Charto-User-Id": str(USER_ID),
    "X-Charto-Internal-Secret": "charto_local_data_api_only",
}


def _job(status: ExportStatus = ExportStatus.PENDING) -> ExportJobDetail:
    return ExportJobDetail(
        attempt=0,
        completed_at=None,
        created_at=datetime.now(UTC),
        error_code=None,
        error_message=None,
        filename=None,
        format=ExportFormat.PPTX,
        id=JOB_ID,
        media_type=None,
        options=ExportOptions(filename="board"),
        project_id=PROJECT_ID,
        sha256=None,
        source_id=SOURCE_ID,
        source_kind=ExportSourceKind.PRESENTATION,
        started_at=None,
        status=status,
        warnings=[],
    )


class FakeExportService:
    def create(
        self,
        actor: DataActor,
        request: CreateExportRequest,
    ) -> ExportJobDetail:
        assert actor.user_id == USER_ID
        assert request.source_id == SOURCE_ID
        return _job()

    def list(self, actor: DataActor, project_id: uuid.UUID) -> list[ExportJobDetail]:
        assert actor.user_id == USER_ID
        assert project_id == PROJECT_ID
        return [_job()]

    def get(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        assert actor.user_id == USER_ID and job_id == JOB_ID
        return _job()

    def process(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        assert actor.user_id == USER_ID and job_id == JOB_ID
        return _job(ExportStatus.COMPLETED).model_copy(
            update={
                "filename": "board.pptx",
                "media_type": (
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
                ),
                "sha256": "a" * 64,
            }
        )

    def retry(self, actor: DataActor, job_id: uuid.UUID) -> ExportJobDetail:
        assert actor.user_id == USER_ID and job_id == JOB_ID
        return _job()

    def download(
        self,
        actor: DataActor,
        job_id: uuid.UUID,
    ) -> tuple[str, str, str, bytes]:
        assert actor.user_id == USER_ID and job_id == JOB_ID
        return "board.svg", "image/svg+xml", "b" * 64, b"<svg/>"


def test_export_job_lifecycle_routes_are_trusted_and_asynchronous() -> None:
    app.dependency_overrides[get_export_service] = FakeExportService
    client = TestClient(app)
    payload = {
        "projectId": str(PROJECT_ID),
        "sourceKind": "presentation",
        "sourceId": str(SOURCE_ID),
        "format": "pptx",
        "options": {"filename": "board"},
    }
    try:
        denied = client.post("/v1/exports", json=payload)
        created = client.post("/v1/exports", json=payload, headers=TRUSTED_HEADERS)
        history = client.get(
            f"/v1/exports?project_id={PROJECT_ID}",
            headers=TRUSTED_HEADERS,
        )
        completed = client.post(
            f"/v1/exports/{JOB_ID}/process",
            headers=TRUSTED_HEADERS,
        )
        retried = client.post(
            f"/v1/exports/{JOB_ID}/retry",
            headers=TRUSTED_HEADERS,
        )
        downloaded = client.get(
            f"/v1/exports/{JOB_ID}/download",
            headers=TRUSTED_HEADERS,
        )
    finally:
        app.dependency_overrides.clear()
    assert denied.status_code == 401
    assert created.status_code == 202
    assert created.json()["status"] == "pending"
    assert history.json()[0]["id"] == str(JOB_ID)
    assert completed.json()["status"] == "completed"
    assert retried.json()["status"] == "pending"
    assert downloaded.content == b"<svg/>"
    assert downloaded.headers["etag"] == f'"{"b" * 64}"'
