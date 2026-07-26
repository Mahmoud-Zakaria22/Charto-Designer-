from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.insights.contracts import (
    InsightEnhancementRequest,
    InsightEnhancementResult,
    ProviderMode,
)
from app.insights.providers import InsightProviderService, ProviderRuntime

router = APIRouter(prefix="/v1/insights", tags=["insights"])


def get_insight_provider_service() -> InsightProviderService:
    settings = get_settings()
    runtimes: dict[ProviderMode, ProviderRuntime] = {}
    if settings.insight_remote_provider_url:
        runtimes[ProviderMode.REMOTE] = ProviderRuntime(
            api_key=settings.insight_remote_provider_api_key,
            endpoint=settings.insight_remote_provider_url,
            mode=ProviderMode.REMOTE,
            model=settings.insight_remote_provider_model,
        )
    if settings.insight_local_provider_url:
        runtimes[ProviderMode.LOCAL] = ProviderRuntime(
            endpoint=settings.insight_local_provider_url,
            mode=ProviderMode.LOCAL,
            model=settings.insight_local_provider_model,
        )
    return InsightProviderService(runtimes)


@router.get("/providers/{mode}/health")
def provider_health(
    mode: ProviderMode,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[InsightProviderService, Depends(get_insight_provider_service)],
) -> dict[str, str | bool]:
    del actor
    return {"mode": mode.value, "healthy": service.health(mode)}


@router.post("/enhance", response_model=InsightEnhancementResult)
def enhance_insights(
    request: InsightEnhancementRequest,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[InsightProviderService, Depends(get_insight_provider_service)],
) -> InsightEnhancementResult:
    del actor
    return service.enhance(request)
