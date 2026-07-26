from __future__ import annotations

import uuid
from datetime import UTC, datetime

from app.core.config import Settings
from app.data_pipeline.authorization import DataActor
from app.data_pipeline.contracts import (
    UploadGrantRequest,
    UploadGrantResponse,
    UploadStoredResponse,
    WorkbookInspection,
)
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.file_validation import (
    ValidatedMetadata,
    validate_content,
    validate_metadata,
)
from app.data_pipeline.inspection import inspect_workbook
from app.data_pipeline.repository import UploadRepository
from app.data_pipeline.tokens import UploadTokenSigner


class DataUploadService:
    def __init__(self, repository: UploadRepository, settings: Settings) -> None:
        self._repository = repository
        self._settings = settings
        self._signer = UploadTokenSigner(settings.upload_signing_secret.get_secret_value())

    def create_grant(
        self,
        project_id: uuid.UUID,
        actor: DataActor,
        request: UploadGrantRequest,
    ) -> UploadGrantResponse:
        metadata = validate_metadata(
            request.filename,
            request.mime_type,
            request.size_bytes,
            request.sha256,
            max_bytes=self._settings.upload_max_bytes,
        )
        upload = self._repository.create_pending(project_id, actor, metadata)
        token, expires_at = self._signer.issue(
            upload.id,
            size_bytes=upload.size_bytes,
            sha256=upload.sha256,
            ttl_seconds=self._settings.upload_grant_ttl_seconds,
        )
        return UploadGrantResponse(
            upload_id=upload.id,
            upload_url=f"/v1/uploads/{upload.id}/content?token={token}",
            expires_at=datetime.fromtimestamp(expires_at, tz=UTC),
        )

    def store(
        self,
        upload_id: uuid.UUID,
        token: str,
        content: bytes,
    ) -> UploadStoredResponse:
        grant = self._signer.verify(token)
        if grant.upload_id != upload_id:
            raise DataPipelineError(
                "INVALID_UPLOAD_TOKEN",
                "The upload grant is invalid.",
                401,
            )
        upload = self._repository.get(upload_id)
        if (
            upload.size_bytes != grant.size_bytes
            or upload.sha256 != grant.sha256
            or upload.status != "pending"
        ):
            raise DataPipelineError(
                "UPLOAD_ALREADY_FINALIZED",
                "The upload grant has already been finalized.",
                409,
            )
        metadata = ValidatedMetadata(
            filename=upload.original_filename,
            extension=upload.extension,
            mime_type=upload.declared_mime_type,
            size_bytes=upload.size_bytes,
            sha256=upload.sha256,
        )
        try:
            detected_mime_type = validate_content(content, metadata)
        except DataPipelineError:
            self._repository.reject(upload_id)
            raise
        self._repository.store_once(upload_id, content, detected_mime_type)
        return UploadStoredResponse(upload_id=upload_id, status="stored")

    def inspect(self, upload_id: uuid.UUID, actor: DataActor) -> WorkbookInspection:
        upload = self._repository.get_for_editor(upload_id, actor)
        if upload.inspection_json is not None:
            return WorkbookInspection.model_validate(upload.inspection_json)
        if upload.status != "stored" or upload.content is None:
            raise DataPipelineError(
                "UPLOAD_NOT_READY",
                "The original file must be stored before inspection.",
                409,
            )
        inspection = inspect_workbook(upload.content, upload.extension, upload.id)
        self._repository.save_inspection(
            upload,
            inspection.model_dump(mode="json", by_alias=True),
        )
        return inspection

    def get_inspection(
        self,
        upload_id: uuid.UUID,
        actor: DataActor,
    ) -> WorkbookInspection:
        upload = self._repository.get_for_editor(upload_id, actor)
        if upload.inspection_json is None:
            raise DataPipelineError(
                "INSPECTION_NOT_READY",
                "The workbook has not been inspected.",
                409,
            )
        return WorkbookInspection.model_validate(upload.inspection_json)
