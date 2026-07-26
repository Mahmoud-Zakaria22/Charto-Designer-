from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field

from app.data_pipeline.contracts import ContractModel


class EditableSlot(ContractModel):
    id: str
    name: str
    type: Literal["text", "chart", "image", "shape"]
    placeholder: str | None = None
    sample_text: str = ""
    x: float = Field(ge=0)
    y: float = Field(ge=0)
    width: float = Field(gt=0)
    height: float = Field(gt=0)


class TemplateSlideLayout(ContractModel):
    index: int = Field(ge=0)
    preview_asset_id: uuid.UUID
    slots: list[EditableSlot]


class TemplateTheme(ContractModel):
    colors: dict[str, str]
    major_font: str | None = None
    minor_font: str | None = None


class TemplateMediaSummary(ContractModel):
    id: uuid.UUID
    archive_path: str
    mime_type: str
    size_bytes: int
    sha256: str


class TemplateVersionDetail(ContractModel):
    id: uuid.UUID
    template_id: uuid.UUID
    source_asset_id: uuid.UUID
    source_filename: str
    source_sha256: str
    source_size_bytes: int
    version: int
    slide_count: int
    slide_width_emu: int
    slide_height_emu: int
    slide_width_inches: float
    slide_height_inches: float
    theme: TemplateTheme
    slides: list[TemplateSlideLayout]
    media: list[TemplateMediaSummary]
    created_at: datetime


class TemplateDetail(ContractModel):
    id: uuid.UUID
    name: str
    status: Literal["draft", "published"]
    current_version: TemplateVersionDetail
    versions: list[int]
    created_at: datetime
    updated_at: datetime
