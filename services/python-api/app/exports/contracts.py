from __future__ import annotations

import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any, Literal

from pydantic import Field

from app.chart_rendering.chart_specification import ChartSpecification
from app.data_pipeline.contracts import ContractModel


class ExportFormat(StrEnum):
    PNG = "png"
    SVG = "svg"
    PDF = "pdf"
    PPTX = "pptx"
    HTML = "html"


class ExportSourceKind(StrEnum):
    CHART = "chart"
    PRESENTATION = "presentation"
    DASHBOARD = "dashboard"


class ExportStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class ExportOptions(ContractModel):
    width: int = Field(default=1600, ge=320, le=4096)
    height: int = Field(default=900, ge=180, le=4096)
    transparent_background: bool = False
    background: str = Field(default="#FFFFFF", pattern=r"^#[0-9A-Fa-f]{6}$")
    filename: str = Field(default="charto-export", min_length=1, max_length=120)


class CreateExportRequest(ContractModel):
    project_id: uuid.UUID
    source_kind: ExportSourceKind
    source_id: uuid.UUID
    format: ExportFormat
    options: ExportOptions = Field(default_factory=ExportOptions)


class ChartExportInput(ContractModel):
    chart_version_id: uuid.UUID
    editor_state: dict[str, Any] = Field(default_factory=dict)
    name: str
    specification: ChartSpecification
    rows: list[dict[str, Any]]


class ExportSource(ContractModel):
    id: uuid.UUID
    kind: ExportSourceKind
    project_id: uuid.UUID
    title: str
    charts: list[ChartExportInput]
    presentation_document: dict[str, Any] | None = None


class RenderedExport(ContractModel):
    content: bytes
    extension: ExportFormat
    media_type: str
    warnings: list[str]


class ExportJobDetail(ContractModel):
    id: uuid.UUID
    project_id: uuid.UUID
    source_kind: ExportSourceKind
    source_id: uuid.UUID
    format: ExportFormat
    options: ExportOptions
    status: ExportStatus
    attempt: int
    error_code: str | None
    error_message: str | None
    warnings: list[str]
    filename: str | None
    media_type: str | None
    sha256: str | None
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None


type ExportErrorCode = Literal[
    "EXPORT_NOT_FOUND",
    "EXPORT_SOURCE_INVALID",
    "EXPORT_RENDER_FAILED",
    "EXPORT_NOT_READY",
    "EXPORT_FORBIDDEN",
]
