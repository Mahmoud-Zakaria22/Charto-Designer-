from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.data_pipeline.contracts import ContractModel


class RetentionPolicyRequest(ContractModel):
    retention_days: int = Field(default=365, ge=30, le=3_650)
    export_retention_days: int = Field(default=90, ge=1, le=365)
    llm_consent_required: bool = True


class RetentionPolicy(RetentionPolicyRequest):
    project_id: uuid.UUID
    updated_at: datetime
    updated_by: uuid.UUID


class DeleteProjectDataRequest(ContractModel):
    confirmation: str = Field(min_length=43, max_length=50)


class DeleteProjectDataResponse(ContractModel):
    project_id: uuid.UUID
    status: str = "deleted"
    audit_id: uuid.UUID
