from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.data_pipeline.contracts import (
    UploadGrantRequest,
    UploadGrantResponse,
    UploadStoredResponse,
    WorkbookInspection,
)
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.repository import UploadRepository
from app.data_pipeline.service import DataUploadService

router = APIRouter(prefix="/v1", tags=["data-intake"])


def get_upload_service(
    session: Annotated[Session, Depends(get_database_session)],
) -> DataUploadService:
    return DataUploadService(UploadRepository(session), get_settings())


@router.post(
    "/projects/{project_id}/uploads",
    response_model=UploadGrantResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_upload_grant(
    project_id: uuid.UUID,
    request: UploadGrantRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DataUploadService, Depends(get_upload_service)],
) -> UploadGrantResponse:
    try:
        return service.create_grant(project_id, actor, request)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.put(
    "/uploads/{upload_id}/content",
    response_model=UploadStoredResponse,
)
async def store_upload_content(
    upload_id: uuid.UUID,
    request: Request,
    service: Annotated[DataUploadService, Depends(get_upload_service)],
    token: Annotated[str, Query(min_length=20)],
) -> UploadStoredResponse:
    try:
        content = await _read_bounded_body(request, get_settings().upload_max_bytes)
        return service.store(upload_id, token, content)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.post(
    "/uploads/{upload_id}/inspect",
    response_model=WorkbookInspection,
)
def inspect_upload(
    upload_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DataUploadService, Depends(get_upload_service)],
) -> WorkbookInspection:
    try:
        return service.inspect(upload_id, actor)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


@router.get(
    "/uploads/{upload_id}/workbook",
    response_model=WorkbookInspection,
)
def get_workbook_inspection(
    upload_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DataUploadService, Depends(get_upload_service)],
) -> WorkbookInspection:
    try:
        return service.get_inspection(upload_id, actor)
    except DataPipelineError as exc:
        raise _http_error(exc) from exc


async def _read_bounded_body(request: Request, max_bytes: int) -> bytes:
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            declared_length = int(content_length)
        except ValueError as exc:
            raise DataPipelineError(
                "INVALID_CONTENT_LENGTH",
                "The request content length is invalid.",
                400,
            ) from exc
        if declared_length > max_bytes:
            raise DataPipelineError(
                "FILE_SIZE_OUT_OF_RANGE",
                f"The file must be no larger than {max_bytes} bytes.",
                413,
            )

    content = bytearray()
    async for chunk in request.stream():
        content.extend(chunk)
        if len(content) > max_bytes:
            raise DataPipelineError(
                "FILE_SIZE_OUT_OF_RANGE",
                f"The file must be no larger than {max_bytes} bytes.",
                413,
            )
    return bytes(content)


def _http_error(error: DataPipelineError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
