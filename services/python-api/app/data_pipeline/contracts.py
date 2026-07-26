from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

JsonScalar = str | int | float | bool | None
type InferredType = Literal[
    "empty",
    "boolean",
    "integer",
    "number",
    "date",
    "datetime",
    "text",
    "mixed",
]


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class ContractModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class UploadGrantRequest(ContractModel):
    filename: str = Field(min_length=1, max_length=255)
    mime_type: str = Field(min_length=1, max_length=128)
    size_bytes: int = Field(gt=0)
    sha256: str = Field(min_length=64, max_length=64)


class UploadGrantResponse(ContractModel):
    upload_id: uuid.UUID
    upload_url: str
    expires_at: datetime
    required_method: Literal["PUT"] = "PUT"


class UploadStoredResponse(ContractModel):
    upload_id: uuid.UUID
    status: Literal["stored"]


class TableInspection(ContractModel):
    name: str
    range: str
    header_row: int
    row_count: int
    column_count: int


class NamedRangeInspection(ContractModel):
    name: str
    destinations: list[str]


class PreviewInspection(ContractModel):
    range: str
    rows: list[list[JsonScalar]]
    truncated_rows: bool
    truncated_columns: bool


class ColumnInspection(ContractModel):
    index: int
    name: str
    inferred_type: InferredType
    nullable: bool
    sample_values: list[JsonScalar]


class RegionInspection(ContractModel):
    range: str
    header_row: int | None
    row_count: int
    column_count: int
    preview: PreviewInspection
    columns: list[ColumnInspection]


class SheetInspection(ContractModel):
    name: str
    visibility: Literal["visible", "hidden", "veryHidden"]
    visible: bool
    tables: list[TableInspection]
    regions: list[RegionInspection]
    merged_cells: list[str]
    warnings: list[str] = Field(default_factory=list)


class InspectionLimits(ContractModel):
    max_sheets: int
    max_scan_rows: int
    max_scan_columns: int
    max_preview_rows: int
    max_preview_columns: int
    max_cell_characters: int


class WorkbookInspection(ContractModel):
    upload_id: uuid.UUID
    file_type: Literal["xlsx", "xls", "csv"]
    sheets: list[SheetInspection]
    named_ranges: list[NamedRangeInspection]
    limits: InspectionLimits
    warnings: list[str] = Field(default_factory=list)
