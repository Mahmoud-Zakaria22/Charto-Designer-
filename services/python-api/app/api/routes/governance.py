from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.governance.contracts import (
    DeleteProjectDataRequest,
    DeleteProjectDataResponse,
    RetentionPolicy,
    RetentionPolicyRequest,
)
from app.governance.repository import GovernanceError, GovernanceRepository

router = APIRouter(prefix="/v1/projects/{project_id}", tags=["governance"])


def get_governance_repository(
    session: Annotated[Session, Depends(get_database_session)],
) -> GovernanceRepository:
    return GovernanceRepository(session)


@router.put("/retention", response_model=RetentionPolicy)
def set_retention_policy(
    project_id: uuid.UUID,
    request: RetentionPolicyRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[GovernanceRepository, Depends(get_governance_repository)],
) -> RetentionPolicy:
    try:
        return repository.set_retention(actor, project_id, request)
    except GovernanceError as exc:
        raise _http_error(exc) from exc


@router.delete("", response_model=DeleteProjectDataResponse)
def delete_project_data(
    project_id: uuid.UUID,
    request: DeleteProjectDataRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[GovernanceRepository, Depends(get_governance_repository)],
) -> DeleteProjectDataResponse:
    try:
        return repository.delete_project(actor, project_id, request.confirmation)
    except (GovernanceError, ValueError) as exc:
        if isinstance(exc, GovernanceError):
            raise _http_error(exc) from exc
        raise HTTPException(
            status_code=400,
            detail={
                "code": "DELETION_CONFIRMATION_INVALID",
                "message": "Type DELETE followed by the exact project ID.",
            },
        ) from exc


def _http_error(error: GovernanceError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
