from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import cast

from sqlalchemy import select, update
from sqlalchemy.engine import CursorResult
from sqlalchemy.orm import Session

from app.data_pipeline.authorization import DataActor
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.file_validation import ValidatedMetadata
from app.models import DataUpload, Project, WorkspaceMembership


class UploadRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def require_project_editor(self, project_id: uuid.UUID, actor: DataActor) -> None:
        role = self._session.scalar(
            select(WorkspaceMembership.role)
            .join(Project, Project.workspace_id == WorkspaceMembership.workspace_id)
            .where(
                Project.id == project_id,
                Project.status == "active",
                WorkspaceMembership.user_id == actor.user_id,
            )
        )
        if role not in {"owner", "editor"}:
            raise DataPipelineError(
                "PROJECT_NOT_FOUND",
                "The project was not found.",
                404,
            )

    def create_pending(
        self,
        project_id: uuid.UUID,
        actor: DataActor,
        metadata: ValidatedMetadata,
    ) -> DataUpload:
        self.require_project_editor(project_id, actor)
        upload = DataUpload(
            id=uuid.uuid4(),
            project_id=project_id,
            original_filename=metadata.filename,
            extension=metadata.extension,
            declared_mime_type=metadata.mime_type,
            size_bytes=metadata.size_bytes,
            sha256=metadata.sha256,
            status="pending",
        )
        self._session.add(upload)
        self._session.commit()
        return upload

    def get(self, upload_id: uuid.UUID) -> DataUpload:
        upload = self._session.get(DataUpload, upload_id)
        if upload is None:
            raise DataPipelineError("UPLOAD_NOT_FOUND", "The upload was not found.", 404)
        return upload

    def get_for_editor(self, upload_id: uuid.UUID, actor: DataActor) -> DataUpload:
        upload = self.get(upload_id)
        self.require_project_editor(upload.project_id, actor)
        return upload

    def store_once(
        self,
        upload_id: uuid.UUID,
        content: bytes,
        detected_mime_type: str,
    ) -> DataUpload:
        result = cast(
            CursorResult[object],
            self._session.execute(
                update(DataUpload)
                .where(
                    DataUpload.id == upload_id,
                    DataUpload.status == "pending",
                    DataUpload.content.is_(None),
                )
                .values(
                    content=content,
                    detected_mime_type=detected_mime_type,
                    status="stored",
                    stored_at=datetime.now(UTC),
                )
            ),
        )
        if result.rowcount != 1:
            self._session.rollback()
            raise DataPipelineError(
                "UPLOAD_ALREADY_FINALIZED",
                "The upload grant has already been finalized.",
                409,
            )
        self._session.commit()
        return self.get(upload_id)

    def reject(self, upload_id: uuid.UUID) -> None:
        self._session.execute(
            update(DataUpload)
            .where(
                DataUpload.id == upload_id,
                DataUpload.status == "pending",
                DataUpload.content.is_(None),
            )
            .values(status="rejected")
        )
        self._session.commit()

    def save_inspection(
        self,
        upload: DataUpload,
        inspection_json: dict[str, object],
    ) -> None:
        upload.inspection_json = inspection_json
        upload.inspected_at = datetime.now(UTC)
        upload.status = "inspected"
        self._session.commit()
