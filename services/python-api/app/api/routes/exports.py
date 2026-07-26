from __future__ import annotations

import uuid
from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.exports.contracts import CreateExportRequest, ExportJobDetail
from app.exports.errors import ExportError
from app.exports.repository import ExportRepository
from app.exports.service import ExportService

router = APIRouter(prefix="/v1/exports", tags=["exports"])


def get_export_service(
    session: Annotated[Session, Depends(get_database_session)],
) -> ExportService:
    return ExportService(ExportRepository(session))


@router.post("", response_model=ExportJobDetail, status_code=status.HTTP_202_ACCEPTED)
def create_export(
    request: CreateExportRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> ExportJobDetail:
    try:
        return service.create(actor, request)
    except ExportError as exc:
        raise _http_error(exc) from exc


@router.get("", response_model=list[ExportJobDetail])
def list_exports(
    project_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> list[ExportJobDetail]:
    try:
        return service.list(actor, project_id)
    except ExportError as exc:
        raise _http_error(exc) from exc


@router.get("/{job_id}", response_model=ExportJobDetail)
def get_export(
    job_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> ExportJobDetail:
    try:
        return service.get(actor, job_id)
    except ExportError as exc:
        raise _http_error(exc) from exc


@router.post("/{job_id}/process", response_model=ExportJobDetail)
def process_export(
    job_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> ExportJobDetail:
    try:
        return service.process(actor, job_id)
    except ExportError as exc:
        raise _http_error(exc) from exc


@router.post("/{job_id}/retry", response_model=ExportJobDetail)
def retry_export(
    job_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> ExportJobDetail:
    try:
        return service.retry(actor, job_id)
    except ExportError as exc:
        raise _http_error(exc) from exc


@router.get("/{job_id}/download")
def download_export(
    job_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[ExportService, Depends(get_export_service)],
) -> Response:
    try:
        filename, media_type, sha256, content = service.download(actor, job_id)
        return Response(
            content=content,
            media_type=media_type,
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}",
                "ETag": f'"{sha256}"',
            },
        )
    except ExportError as exc:
        raise _http_error(exc) from exc


def _http_error(error: ExportError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
