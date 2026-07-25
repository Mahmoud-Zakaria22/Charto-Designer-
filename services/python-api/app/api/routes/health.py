from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.core.database import check_database

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    service: str
    status: Literal["ok"]
    version: str


@router.get("/health/live", response_model=HealthResponse)
def live() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        service="charto-python-api",
        status="ok",
        version=settings.app_version,
    )


@router.get("/health/ready", response_model=HealthResponse)
def ready() -> HealthResponse:
    settings = get_settings()
    try:
        check_database()
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "DATABASE_UNAVAILABLE",
                "message": "The database dependency is not ready.",
            },
        ) from exc

    return HealthResponse(
        service="charto-python-api",
        status="ok",
        version=settings.app_version,
    )
