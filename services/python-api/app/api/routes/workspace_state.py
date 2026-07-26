from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.workspace_persistence.contracts import (
    DuplicateWorkspaceStateRequest,
    SaveWorkspaceStateRequest,
    WorkspaceActivity,
    WorkspaceStateRecord,
)
from app.workspace_persistence.errors import WorkspacePersistenceError
from app.workspace_persistence.repository import WorkspacePersistenceRepository

router = APIRouter(prefix="/v1/projects/{project_id}/workspace-state", tags=["workspace-state"])


def get_workspace_persistence_repository(
    session: Annotated[Session, Depends(get_database_session)],
) -> WorkspacePersistenceRepository:
    return WorkspacePersistenceRepository(session)


@router.put("", response_model=WorkspaceStateRecord)
def save_workspace_state(
    project_id: uuid.UUID,
    request: SaveWorkspaceStateRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[
        WorkspacePersistenceRepository,
        Depends(get_workspace_persistence_repository),
    ],
) -> WorkspaceStateRecord:
    try:
        return repository.save(actor, project_id, request)
    except WorkspacePersistenceError as exc:
        raise _http_error(exc) from exc


@router.get("", response_model=WorkspaceStateRecord)
def resume_workspace_state(
    project_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[
        WorkspacePersistenceRepository,
        Depends(get_workspace_persistence_repository),
    ],
) -> WorkspaceStateRecord:
    try:
        return repository.resume(actor, project_id)
    except WorkspacePersistenceError as exc:
        raise _http_error(exc) from exc


@router.post("/duplicate", response_model=WorkspaceStateRecord)
def duplicate_workspace_state(
    project_id: uuid.UUID,
    request: DuplicateWorkspaceStateRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[
        WorkspacePersistenceRepository,
        Depends(get_workspace_persistence_repository),
    ],
) -> WorkspaceStateRecord:
    try:
        return repository.duplicate(actor, project_id, request.destination_project_id)
    except WorkspacePersistenceError as exc:
        raise _http_error(exc) from exc


@router.get("/activity", response_model=list[WorkspaceActivity])
def workspace_activity(
    project_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    repository: Annotated[
        WorkspacePersistenceRepository,
        Depends(get_workspace_persistence_repository),
    ],
    limit: Annotated[int, Query(ge=1, le=100)] = 100,
) -> list[WorkspaceActivity]:
    try:
        return repository.activity(actor, project_id, limit)
    except WorkspacePersistenceError as exc:
        raise _http_error(exc) from exc


def _http_error(error: WorkspacePersistenceError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
