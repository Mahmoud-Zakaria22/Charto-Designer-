from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.data_pipeline.authorization import DataActor
from app.data_pipeline.dataset_contracts import DatasetCreateRequest
from app.data_pipeline.errors import DataPipelineError
from app.models import (
    AuditEvent,
    CleaningRun,
    Dataset,
    DatasetVersion,
    DataUpload,
    Project,
    WorkspaceMembership,
)


class DatasetRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def require_project_access(
        self,
        project_id: uuid.UUID,
        actor: DataActor,
        *,
        write: bool,
    ) -> Project:
        result = self._session.execute(
            select(Project, WorkspaceMembership.role)
            .join(
                WorkspaceMembership,
                Project.workspace_id == WorkspaceMembership.workspace_id,
            )
            .where(
                Project.id == project_id,
                Project.status == "active",
                WorkspaceMembership.user_id == actor.user_id,
            )
        ).one_or_none()
        if result is None:
            raise DataPipelineError(
                "PROJECT_NOT_FOUND",
                "The project was not found.",
                404,
            )
        project, role = result
        if write and role not in {"owner", "editor"}:
            raise DataPipelineError(
                "PROJECT_NOT_FOUND",
                "The project was not found.",
                404,
            )
        return project

    def get_upload_for_editor(
        self,
        upload_id: uuid.UUID,
        actor: DataActor,
    ) -> tuple[DataUpload, Project]:
        upload = self._session.get(DataUpload, upload_id)
        if upload is None:
            raise DataPipelineError("UPLOAD_NOT_FOUND", "The upload was not found.", 404)
        project = self.require_project_access(upload.project_id, actor, write=True)
        if upload.status != "inspected" or upload.content is None:
            raise DataPipelineError(
                "INSPECTION_NOT_READY",
                "The workbook must be inspected before creating a dataset.",
                409,
            )
        return upload, project

    def create_dataset(
        self,
        upload: DataUpload,
        project: Project,
        actor: DataActor,
        request: DatasetCreateRequest,
    ) -> Dataset:
        dataset = Dataset(
            id=uuid.uuid4(),
            project_id=project.id,
            upload_id=upload.id,
            source_sheet=request.source_sheet,
            source_range=request.source_range,
            header_row=request.header_row,
            mapping_json=request.mapping.model_dump(mode="json", by_alias=True),
            created_by=actor.user_id,
        )
        self._session.add(dataset)
        self._session.flush()
        self._add_audit(
            project,
            actor,
            action="dataset.selection_created",
            resource_type="dataset",
            resource_id=dataset.id,
            metadata={
                "uploadId": str(upload.id),
                "sourceSheet": request.source_sheet,
                "sourceRange": request.source_range,
            },
        )
        self._session.commit()
        return dataset

    def get_dataset_for_editor(
        self,
        dataset_id: uuid.UUID,
        actor: DataActor,
    ) -> tuple[Dataset, DataUpload, Project]:
        dataset = self._session.get(Dataset, dataset_id)
        if dataset is None:
            raise DataPipelineError("DATASET_NOT_FOUND", "The dataset was not found.", 404)
        project = self.require_project_access(dataset.project_id, actor, write=True)
        upload = self._session.get(DataUpload, dataset.upload_id)
        if upload is None or upload.content is None:
            raise DataPipelineError("DATASET_NOT_FOUND", "The dataset was not found.", 404)
        return dataset, upload, project

    def create_cleaning_run(
        self,
        dataset: Dataset,
        project: Project,
        actor: DataActor,
        *,
        rules_version: str,
        input_sha256: str,
        findings: list[dict[str, object]],
    ) -> CleaningRun:
        run = CleaningRun(
            id=uuid.uuid4(),
            dataset_id=dataset.id,
            rules_version=rules_version,
            input_sha256=input_sha256,
            findings_json=findings,
            status="pending",
            created_by=actor.user_id,
        )
        self._session.add(run)
        self._session.flush()
        self._add_audit(
            project,
            actor,
            action="dataset.cleaning_run_created",
            resource_type="cleaning_run",
            resource_id=run.id,
            metadata={
                "datasetId": str(dataset.id),
                "rulesVersion": rules_version,
                "findingCount": len(findings),
                "inputSha256": input_sha256,
            },
        )
        self._session.commit()
        return run

    def get_run_for_editor(
        self,
        run_id: uuid.UUID,
        actor: DataActor,
    ) -> tuple[CleaningRun, Dataset, DataUpload, Project]:
        run = self._session.get(CleaningRun, run_id)
        if run is None:
            raise DataPipelineError(
                "CLEANING_RUN_NOT_FOUND",
                "The cleaning run was not found.",
                404,
            )
        dataset, upload, project = self.get_dataset_for_editor(run.dataset_id, actor)
        return run, dataset, upload, project

    def complete_run(
        self,
        run: CleaningRun,
        dataset: Dataset,
        project: Project,
        actor: DataActor,
        *,
        decisions: dict[str, object],
        schema: list[dict[str, object]],
        row_count: int,
        parquet_content: bytes,
        parquet_sha256: str,
    ) -> DatasetVersion:
        if run.status != "pending":
            raise DataPipelineError(
                "CLEANING_RUN_ALREADY_COMPLETED",
                "The cleaning run has already been completed.",
                409,
            )
        self._session.execute(
            select(Dataset.id).where(Dataset.id == dataset.id).with_for_update()
        ).scalar_one()
        current_version = self._session.scalar(
            select(func.max(DatasetVersion.version)).where(DatasetVersion.dataset_id == dataset.id)
        )
        version = DatasetVersion(
            id=uuid.uuid4(),
            dataset_id=dataset.id,
            cleaning_run_id=run.id,
            version=(current_version or 0) + 1,
            schema_json=schema,
            row_count=row_count,
            parquet_content=parquet_content,
            parquet_sha256=parquet_sha256,
            created_by=actor.user_id,
        )
        run.status = "completed"
        run.decisions_json = decisions
        run.completed_at = datetime.now(UTC)
        self._session.add(version)
        self._session.flush()
        self._add_audit(
            project,
            actor,
            action="dataset.cleaning_decisions_recorded",
            resource_type="cleaning_run",
            resource_id=run.id,
            metadata=decisions,
        )
        self._add_audit(
            project,
            actor,
            action="dataset.version_created",
            resource_type="dataset_version",
            resource_id=version.id,
            metadata={
                "datasetId": str(dataset.id),
                "cleaningRunId": str(run.id),
                "version": version.version,
                "rowCount": row_count,
                "parquetSha256": parquet_sha256,
            },
        )
        self._session.commit()
        return version

    def list_versions(
        self,
        dataset_id: uuid.UUID,
        actor: DataActor,
    ) -> list[DatasetVersion]:
        dataset = self._session.get(Dataset, dataset_id)
        if dataset is None:
            raise DataPipelineError("DATASET_NOT_FOUND", "The dataset was not found.", 404)
        self.require_project_access(dataset.project_id, actor, write=False)
        return list(
            self._session.scalars(
                select(DatasetVersion)
                .where(DatasetVersion.dataset_id == dataset.id)
                .order_by(DatasetVersion.version)
            )
        )

    def get_version(
        self,
        version_id: uuid.UUID,
        actor: DataActor,
    ) -> DatasetVersion:
        version = self._session.get(DatasetVersion, version_id)
        if version is None:
            raise DataPipelineError(
                "DATASET_VERSION_NOT_FOUND",
                "The dataset version was not found.",
                404,
            )
        dataset = self._session.get(Dataset, version.dataset_id)
        if dataset is None:
            raise DataPipelineError(
                "DATASET_VERSION_NOT_FOUND",
                "The dataset version was not found.",
                404,
            )
        self.require_project_access(dataset.project_id, actor, write=False)
        return version

    def _add_audit(
        self,
        project: Project,
        actor: DataActor,
        *,
        action: str,
        resource_type: str,
        resource_id: uuid.UUID,
        metadata: dict[str, object],
    ) -> None:
        self._session.add(
            AuditEvent(
                id=uuid.uuid4(),
                workspace_id=project.workspace_id,
                project_id=project.id,
                user_id=actor.user_id,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                metadata_json=metadata,
            )
        )
