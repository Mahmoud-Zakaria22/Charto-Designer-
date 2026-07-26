from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.data_pipeline.dataset_contracts import (
    CleaningDecisionRequest,
    CleaningRunResponse,
    DatasetCreateRequest,
    DatasetResponse,
    DatasetVersionListResponse,
    DatasetVersionResponse,
)
from app.data_pipeline.dataset_repository import DatasetRepository
from app.data_pipeline.dataset_service import DatasetService
from app.data_pipeline.errors import DataPipelineError

router = APIRouter(prefix="/v1", tags=["datasets"])


def get_dataset_service(
    session: Annotated[Session, Depends(get_database_session)],
) -> DatasetService:
    return DatasetService(DatasetRepository(session))


@router.post(
    "/uploads/{upload_id}/datasets",
    response_model=DatasetResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_dataset(
    upload_id: uuid.UUID,
    request: DatasetCreateRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> DatasetResponse:
    try:
        return service.create_dataset(upload_id, actor, request)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.post(
    "/datasets/{dataset_id}/cleaning-runs",
    response_model=CleaningRunResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_cleaning_run(
    dataset_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> CleaningRunResponse:
    try:
        return service.create_cleaning_run(dataset_id, actor)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.post(
    "/cleaning-runs/{run_id}/approve",
    response_model=DatasetVersionResponse,
    status_code=status.HTTP_201_CREATED,
)
def approve_cleaning_run(
    run_id: uuid.UUID,
    request: CleaningDecisionRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> DatasetVersionResponse:
    try:
        return service.decide_cleaning_run(run_id, actor, request)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.get(
    "/datasets/{dataset_id}/versions",
    response_model=DatasetVersionListResponse,
)
def list_dataset_versions(
    dataset_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> DatasetVersionListResponse:
    try:
        return service.list_versions(dataset_id, actor)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.get(
    "/dataset-versions/{version_id}",
    response_model=DatasetVersionResponse,
)
def get_dataset_version(
    version_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> DatasetVersionResponse:
    try:
        return service.get_version(version_id, actor)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


def _http_error(error: DataPipelineError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
