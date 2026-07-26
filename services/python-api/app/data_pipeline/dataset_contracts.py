from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field, model_validator

from app.data_pipeline.contracts import ContractModel, JsonScalar

type CleaningRule = Literal[
    "empty_row",
    "empty_column",
    "duplicate_row",
    "duplicate_header",
    "missing_header",
    "whitespace",
    "numeric_text",
    "inconsistent_percentage",
    "malformed_date",
    "mixed_date_format",
    "invalid_boolean",
    "currency_symbol",
    "formula_or_error",
    "merged_cell",
]
type FindingSeverity = Literal["info", "warning", "error"]
type FindingAction = Literal[
    "drop_row",
    "drop_column",
    "rename_header",
    "trim_whitespace",
    "convert_number",
    "convert_percentage",
    "convert_date",
    "convert_boolean",
    "replace_with_null",
    "review_only",
]


class ColumnMappingContract(ContractModel):
    category_column: int = Field(ge=1)
    value_columns: list[int] = Field(min_length=1, max_length=128)
    series_column: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def validate_distinct_columns(self) -> ColumnMappingContract:
        values = set(self.value_columns)
        if len(values) != len(self.value_columns):
            raise ValueError("Value columns must be unique.")
        if self.category_column in values:
            raise ValueError("The category column cannot also be a value column.")
        if self.series_column is not None and (
            self.series_column == self.category_column or self.series_column in values
        ):
            raise ValueError("The series column must be distinct.")
        return self


class DatasetCreateRequest(ContractModel):
    source_sheet: str = Field(min_length=1, max_length=120)
    source_range: str = Field(pattern=r"^[A-Z]{1,3}[1-9]\d*:[A-Z]{1,3}[1-9]\d*$")
    header_row: int | None = Field(default=None, ge=1)
    mapping: ColumnMappingContract


class DatasetResponse(ContractModel):
    dataset_id: uuid.UUID
    project_id: uuid.UUID
    upload_id: uuid.UUID
    source_sheet: str
    source_range: str
    header_row: int | None
    mapping: ColumnMappingContract
    created_at: datetime


class CleaningFinding(ContractModel):
    id: uuid.UUID
    rule: CleaningRule
    severity: FindingSeverity
    sheet: str
    row: int | None = None
    column: str | None = None
    column_index: int | None = None
    original_value: JsonScalar = None
    suggested_value: JsonScalar = None
    explanation: str = Field(min_length=1, max_length=400)
    suggested_action: FindingAction
    destructive: bool
    actionable: bool = True


class CleaningRunResponse(ContractModel):
    cleaning_run_id: uuid.UUID
    dataset_id: uuid.UUID
    rules_version: str
    input_sha256: str
    status: Literal["pending", "completed"]
    findings: list[CleaningFinding]
    created_at: datetime


class CleaningDecisionRequest(ContractModel):
    approve_all: bool = False
    approved_finding_ids: list[uuid.UUID] = Field(default_factory=list, max_length=10_000)
    rejected_finding_ids: list[uuid.UUID] = Field(default_factory=list, max_length=10_000)
    confirm_destructive: bool = False

    @model_validator(mode="after")
    def validate_decision_sets(self) -> CleaningDecisionRequest:
        approved = set(self.approved_finding_ids)
        rejected = set(self.rejected_finding_ids)
        if len(approved) != len(self.approved_finding_ids):
            raise ValueError("Approved finding IDs must be unique.")
        if len(rejected) != len(self.rejected_finding_ids):
            raise ValueError("Rejected finding IDs must be unique.")
        if approved & rejected:
            raise ValueError("A finding cannot be both approved and rejected.")
        if self.approve_all and (self.approved_finding_ids or self.rejected_finding_ids):
            raise ValueError("approveAll cannot be combined with finding ID lists.")
        return self


class DatasetColumnSchema(ContractModel):
    name: str
    source_name: str
    inferred_type: Literal["boolean", "integer", "number", "text"]
    nullable: bool


class DatasetVersionSummary(ContractModel):
    dataset_version_id: uuid.UUID
    dataset_id: uuid.UUID
    cleaning_run_id: uuid.UUID
    version: int
    row_count: int
    parquet_sha256: str
    columns: list[DatasetColumnSchema] = Field(
        validation_alias="schema",
        serialization_alias="schema",
    )
    created_at: datetime


class DatasetVersionResponse(DatasetVersionSummary):
    preview: list[list[JsonScalar]]


class DatasetVersionListResponse(ContractModel):
    versions: list[DatasetVersionSummary]
