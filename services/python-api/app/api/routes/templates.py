from __future__ import annotations

import hashlib
import uuid
from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_database_session
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.templates.contracts import TemplateDetail
from app.templates.errors import TemplateImportError
from app.templates.repository import TemplateRepository
from app.templates.service import TemplateImportService

router = APIRouter(prefix="/v1/admin/templates", tags=["template-import"])


def get_template_service(
    session: Annotated[Session, Depends(get_database_session)],
) -> TemplateImportService:
    return TemplateImportService(TemplateRepository(session), get_settings())


@router.post("", response_model=TemplateDetail, status_code=status.HTTP_201_CREATED)
async def import_template(
    request: Request,
    name: Annotated[str, Query(min_length=1, max_length=160)],
    filename: Annotated[str, Header(alias="X-Charto-Filename")],
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> TemplateDetail:
    try:
        content = await _read_bounded_body(request, get_settings().template_max_bytes)
        return service.import_template(actor, name, filename, content)
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.post(
    "/{template_id}/versions",
    response_model=TemplateDetail,
    status_code=status.HTTP_201_CREATED,
)
async def add_template_version(
    template_id: uuid.UUID,
    request: Request,
    filename: Annotated[str, Header(alias="X-Charto-Filename")],
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> TemplateDetail:
    try:
        content = await _read_bounded_body(request, get_settings().template_max_bytes)
        return service.add_version(actor, template_id, filename, content)
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.get("/{template_id}", response_model=TemplateDetail)
def get_template(
    template_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> TemplateDetail:
    try:
        return service.get_template(actor, template_id)
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.post("/{template_id}/publish", response_model=TemplateDetail)
def publish_template(
    template_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> TemplateDetail:
    try:
        return service.publish(actor, template_id, True)
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.post("/{template_id}/unpublish", response_model=TemplateDetail)
def unpublish_template(
    template_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> TemplateDetail:
    try:
        return service.publish(actor, template_id, False)
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.get("/{template_id}/versions/{version_number}/source")
def get_template_source(
    template_id: uuid.UUID,
    version_number: int,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> Response:
    try:
        filename, sha256, content = service.source(actor, template_id, version_number)
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}",
                "ETag": f'"{sha256}"',
            },
        )
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


@router.get("/{template_id}/versions/{version_number}/previews/{slide_index}")
def get_template_preview(
    template_id: uuid.UUID,
    version_number: int,
    slide_index: int,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[TemplateImportService, Depends(get_template_service)],
) -> Response:
    try:
        content = service.preview(
            actor,
            template_id,
            version_number,
            slide_index,
        )
        return Response(
            content=content,
            headers={
                "Cache-Control": "private, max-age=3600, immutable",
                "ETag": f'"{hashlib.sha256(content).hexdigest()}"',
            },
            media_type="image/svg+xml",
        )
    except TemplateImportError as exc:
        raise _http_error(exc) from exc


async def _read_bounded_body(request: Request, max_bytes: int) -> bytes:
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            declared_length = int(content_length)
        except ValueError as exc:
            raise TemplateImportError(
                "INVALID_CONTENT_LENGTH",
                "The request content length is invalid.",
                400,
            ) from exc
        if declared_length > max_bytes:
            raise TemplateImportError(
                "TEMPLATE_SIZE_OUT_OF_RANGE",
                f"The PPTX must be no larger than {max_bytes} bytes.",
                413,
            )
    content = bytearray()
    async for chunk in request.stream():
        content.extend(chunk)
        if len(content) > max_bytes:
            raise TemplateImportError(
                "TEMPLATE_SIZE_OUT_OF_RANGE",
                f"The PPTX must be no larger than {max_bytes} bytes.",
                413,
            )
    return bytes(content)


def _http_error(error: TemplateImportError) -> HTTPException:
    return HTTPException(
        status_code=error.status_code,
        detail={"code": error.code, "message": error.message},
    )
