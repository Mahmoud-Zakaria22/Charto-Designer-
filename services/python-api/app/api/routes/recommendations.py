from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.api.routes.datasets import get_dataset_service
from app.chart_recommendation import (
    NormalizedRecommendationDataset,
    RecommendationColumn,
    RecommendationResponse,
    recommend_charts,
)
from app.data_pipeline.authorization import DataActor, require_data_actor
from app.data_pipeline.dataset_service import DatasetService
from app.data_pipeline.errors import DataPipelineError

router = APIRouter(prefix="/v1", tags=["chart-recommendations"])


@router.get(
    "/dataset-versions/{version_id}/recommendations",
    response_model=RecommendationResponse,
)
def get_chart_recommendations(
    version_id: uuid.UUID,
    actor: Annotated[DataActor, Depends(require_data_actor)],
    service: Annotated[DatasetService, Depends(get_dataset_service)],
) -> RecommendationResponse:
    try:
        version = service.get_version(version_id, actor)
    except DataPipelineError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    column_names = [column.name for column in version.columns]
    rows = [dict(zip(column_names, row, strict=True)) for row in version.preview]
    dataset = NormalizedRecommendationDataset(
        dataset_version_id=version.dataset_version_id,
        row_count=version.row_count,
        columns=[
            RecommendationColumn(
                name=column.name,
                source_name=column.source_name,
                inferred_type=column.inferred_type,
                nullable=column.nullable,
            )
            for column in version.columns
        ],
        rows=rows,
    )
    return recommend_charts(dataset)
