from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.data_pipeline.contracts import ContractModel


class WorkspaceLocation(ContractModel):
    route: str = Field(min_length=1, max_length=500)
    selected_panel: str | None = Field(default=None, max_length=120)
    zoom: float = Field(default=1, ge=0.1, le=4)
    selected_element_id: str | None = Field(default=None, max_length=160)

    @field_validator("route")
    @classmethod
    def project_relative_route(cls, value: str) -> str:
        if not value.startswith("/") or "://" in value:
            raise ValueError("Resume route must be application relative.")
        return value


class WorkspaceResourceReferences(ContractModel):
    brand_pack_version_id: uuid.UUID | None = None
    upload_ids: list[uuid.UUID] = Field(default_factory=list, max_length=1_000)
    dataset_version_ids: list[uuid.UUID] = Field(default_factory=list, max_length=1_000)
    cleaning_run_ids: list[uuid.UUID] = Field(default_factory=list, max_length=1_000)
    chart_version_ids: list[uuid.UUID] = Field(default_factory=list, max_length=2_000)
    dashboard_ids: list[uuid.UUID] = Field(default_factory=list, max_length=500)
    presentation_version_ids: list[uuid.UUID] = Field(default_factory=list, max_length=1_000)
    export_job_ids: list[uuid.UUID] = Field(default_factory=list, max_length=2_000)


class PersistedInsightPreference(ContractModel):
    insight_id: str = Field(min_length=24, max_length=64)
    display_title: str = Field(min_length=1, max_length=160)
    display_text: str = Field(min_length=1, max_length=1_000)
    hidden: bool = False
    approved: bool = False
    provider: Literal["deterministic", "remote", "local"] = "deterministic"
    model: str | None = Field(default=None, max_length=160)


class WorkspaceState(ContractModel):
    schema_version: Literal[1] = 1
    resources: WorkspaceResourceReferences = Field(default_factory=WorkspaceResourceReferences)
    insights: list[PersistedInsightPreference] = Field(default_factory=list, max_length=500)
    location: WorkspaceLocation


class SaveWorkspaceStateRequest(ContractModel):
    client_mutation_id: uuid.UUID
    expected_revision: int = Field(ge=0)
    mode: Literal["autosave", "checkpoint"] = "autosave"
    checkpoint_label: str | None = Field(default=None, min_length=1, max_length=120)
    state: WorkspaceState


class WorkspaceStateRecord(ContractModel):
    project_id: uuid.UUID
    revision: int
    state: WorkspaceState
    saved_at: datetime
    saved_by: uuid.UUID


class DuplicateWorkspaceStateRequest(ContractModel):
    destination_project_id: uuid.UUID


class WorkspaceActivity(ContractModel):
    id: uuid.UUID
    action: Literal["autosave", "checkpoint", "duplicate", "resume"]
    actor_id: uuid.UUID
    revision: int
    created_at: datetime
    metadata: dict[str, str | int | bool | None]
