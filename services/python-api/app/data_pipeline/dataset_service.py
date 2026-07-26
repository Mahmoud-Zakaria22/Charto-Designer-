from __future__ import annotations

import uuid

from openpyxl.utils.cell import range_boundaries

from app.data_pipeline.authorization import DataActor
from app.data_pipeline.cleaning import (
    RULES_VERSION,
    analyze_table,
    apply_approved_findings,
)
from app.data_pipeline.contracts import JsonScalar, WorkbookInspection
from app.data_pipeline.dataset_contracts import (
    CleaningDecisionRequest,
    CleaningFinding,
    CleaningRunResponse,
    ColumnMappingContract,
    DatasetColumnSchema,
    DatasetCreateRequest,
    DatasetResponse,
    DatasetVersionListResponse,
    DatasetVersionResponse,
    DatasetVersionSummary,
)
from app.data_pipeline.dataset_repository import DatasetRepository
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.extraction import ExtractedTable, extract_table
from app.data_pipeline.normalization import normalize_to_parquet, read_parquet_preview
from app.models import CleaningRun, Dataset, DatasetVersion, DataUpload


class DatasetService:
    def __init__(self, repository: DatasetRepository) -> None:
        self._repository = repository

    def create_dataset(
        self,
        upload_id: uuid.UUID,
        actor: DataActor,
        request: DatasetCreateRequest,
    ) -> DatasetResponse:
        upload, project = self._repository.get_upload_for_editor(upload_id, actor)
        self._validate_selection(upload, request)
        dataset = self._repository.create_dataset(upload, project, actor, request)
        return self._dataset_response(dataset)

    def create_cleaning_run(
        self,
        dataset_id: uuid.UUID,
        actor: DataActor,
    ) -> CleaningRunResponse:
        dataset, upload, project = self._repository.get_dataset_for_editor(
            dataset_id,
            actor,
        )
        table = self._extract(dataset, upload)
        analysis = analyze_table(table)
        run = self._repository.create_cleaning_run(
            dataset,
            project,
            actor,
            rules_version=RULES_VERSION,
            input_sha256=analysis.input_sha256,
            findings=[
                finding.model_dump(mode="json", by_alias=True) for finding in analysis.findings
            ],
        )
        return self._run_response(run)

    def decide_cleaning_run(
        self,
        run_id: uuid.UUID,
        actor: DataActor,
        request: CleaningDecisionRequest,
    ) -> DatasetVersionResponse:
        run, dataset, upload, project = self._repository.get_run_for_editor(run_id, actor)
        if run.status != "pending":
            raise DataPipelineError(
                "CLEANING_RUN_ALREADY_COMPLETED",
                "The cleaning run has already been completed.",
                409,
            )
        table = self._extract(dataset, upload)
        analysis = analyze_table(table)
        if run.rules_version != RULES_VERSION or run.input_sha256 != analysis.input_sha256:
            raise DataPipelineError(
                "CLEANING_INPUT_CHANGED",
                "The source selection no longer matches this cleaning run.",
                409,
            )
        findings = [CleaningFinding.model_validate(finding) for finding in run.findings_json]
        approved_ids, rejected_ids = self._resolve_decisions(findings, request)
        if (
            any(finding.id in approved_ids and finding.destructive for finding in findings)
            and not request.confirm_destructive
        ):
            raise DataPipelineError(
                "DESTRUCTIVE_CONFIRMATION_REQUIRED",
                "Confirm destructive cleaning actions before creating a version.",
                409,
            )

        cleaned = apply_approved_findings(table, findings, approved_ids)
        normalized = normalize_to_parquet(cleaned)
        decisions: dict[str, object] = {
            "approveAll": request.approve_all,
            "approvedFindingIds": sorted(str(value) for value in approved_ids),
            "rejectedFindingIds": sorted(str(value) for value in rejected_ids),
            "destructiveConfirmed": request.confirm_destructive,
            "approvedCount": len(approved_ids),
            "rejectedCount": len(rejected_ids),
        }
        version = self._repository.complete_run(
            run,
            dataset,
            project,
            actor,
            decisions=decisions,
            schema=[column.model_dump(mode="json", by_alias=True) for column in normalized.schema],
            row_count=normalized.row_count,
            parquet_content=normalized.parquet_content,
            parquet_sha256=normalized.parquet_sha256,
        )
        return self._version_response(version, preview=[list(row) for row in normalized.preview])

    def list_versions(
        self,
        dataset_id: uuid.UUID,
        actor: DataActor,
    ) -> DatasetVersionListResponse:
        return DatasetVersionListResponse(
            versions=[
                self._version_summary(version)
                for version in self._repository.list_versions(dataset_id, actor)
            ]
        )

    def get_version(
        self,
        version_id: uuid.UUID,
        actor: DataActor,
    ) -> DatasetVersionResponse:
        version = self._repository.get_version(version_id, actor)
        return self._version_response(
            version,
            preview=read_parquet_preview(version.parquet_content),
        )

    def _extract(self, dataset: Dataset, upload: DataUpload) -> ExtractedTable:
        return extract_table(
            upload.content or b"",
            upload.extension,
            sheet_name=dataset.source_sheet,
            source_range=dataset.source_range,
            header_row=dataset.header_row,
        )

    def _validate_selection(
        self,
        upload: DataUpload,
        request: DatasetCreateRequest,
    ) -> None:
        if upload.inspection_json is None:
            raise DataPipelineError(
                "INSPECTION_NOT_READY",
                "The workbook must be inspected before creating a dataset.",
                409,
            )
        inspection = WorkbookInspection.model_validate(upload.inspection_json)
        sheet = next(
            (
                candidate
                for candidate in inspection.sheets
                if candidate.name == request.source_sheet
            ),
            None,
        )
        if sheet is None:
            raise DataPipelineError(
                "DATASET_SOURCE_NOT_FOUND",
                "The selected worksheet was not found.",
                404,
            )
        allowed_ranges = {region.range for region in sheet.regions} | {
            table.range for table in sheet.tables
        }
        allowed_ranges |= {
            destination.split("!", 1)[1]
            for named_range in inspection.named_ranges
            for destination in named_range.destinations
            if destination.startswith(f"{sheet.name}!")
        }
        if request.source_range not in allowed_ranges:
            raise DataPipelineError(
                "DATASET_SOURCE_NOT_FOUND",
                "The selected table or range was not found.",
                404,
            )
        min_column, min_row, max_column, max_row = range_boundaries(request.source_range)
        if any(value is None for value in (min_column, min_row, max_column, max_row)):
            raise DataPipelineError(
                "DATASET_RANGE_INVALID",
                "The selected source range is invalid.",
                400,
            )
        assert min_column is not None
        assert min_row is not None
        assert max_column is not None
        assert max_row is not None
        if request.header_row is not None and not min_row <= request.header_row <= max_row:
            raise DataPipelineError(
                "DATASET_HEADER_OUT_OF_RANGE",
                "The selected header row is outside the source range.",
                400,
            )
        mapping_columns = {
            request.mapping.category_column,
            *request.mapping.value_columns,
        }
        if request.mapping.series_column is not None:
            mapping_columns.add(request.mapping.series_column)
        if any(column < min_column or column > max_column for column in mapping_columns):
            raise DataPipelineError(
                "DATASET_MAPPING_INVALID",
                "A mapped column is outside the selected source range.",
                400,
            )

    def _resolve_decisions(
        self,
        findings: list[CleaningFinding],
        request: CleaningDecisionRequest,
    ) -> tuple[set[uuid.UUID], set[uuid.UUID]]:
        all_ids = {finding.id for finding in findings}
        actionable_ids = {finding.id for finding in findings if finding.actionable}
        approved_ids = actionable_ids if request.approve_all else set(request.approved_finding_ids)
        rejected_ids = set(request.rejected_finding_ids)
        if not approved_ids <= actionable_ids or not rejected_ids <= all_ids:
            raise DataPipelineError(
                "CLEANING_DECISION_INVALID",
                "One or more cleaning findings are invalid.",
                400,
            )
        if request.approve_all:
            rejected_ids |= all_ids - actionable_ids
        decided_actionable = approved_ids | (rejected_ids & actionable_ids)
        if decided_actionable != actionable_ids:
            raise DataPipelineError(
                "CLEANING_DECISIONS_INCOMPLETE",
                "Approve or reject every actionable finding before creating a version.",
                409,
            )
        return approved_ids, rejected_ids

    def _dataset_response(self, dataset: Dataset) -> DatasetResponse:
        return DatasetResponse(
            dataset_id=dataset.id,
            project_id=dataset.project_id,
            upload_id=dataset.upload_id,
            source_sheet=dataset.source_sheet,
            source_range=dataset.source_range,
            header_row=dataset.header_row,
            mapping=ColumnMappingContract.model_validate(dataset.mapping_json),
            created_at=dataset.created_at,
        )

    def _run_response(self, run: CleaningRun) -> CleaningRunResponse:
        return CleaningRunResponse(
            cleaning_run_id=run.id,
            dataset_id=run.dataset_id,
            rules_version=run.rules_version,
            input_sha256=run.input_sha256,
            status=run.status,  # type: ignore[arg-type]
            findings=[CleaningFinding.model_validate(finding) for finding in run.findings_json],
            created_at=run.created_at,
        )

    def _version_summary(self, version: DatasetVersion) -> DatasetVersionSummary:
        return DatasetVersionSummary(
            dataset_version_id=version.id,
            dataset_id=version.dataset_id,
            cleaning_run_id=version.cleaning_run_id,
            version=version.version,
            row_count=version.row_count,
            parquet_sha256=version.parquet_sha256,
            columns=[DatasetColumnSchema.model_validate(column) for column in version.schema_json],
            created_at=version.created_at,
        )

    def _version_response(
        self,
        version: DatasetVersion,
        *,
        preview: list[list[JsonScalar]],
    ) -> DatasetVersionResponse:
        summary = self._version_summary(version)
        return DatasetVersionResponse(
            **summary.model_dump(),
            preview=preview,
        )
