"""Deterministic chart recommendations for normalized dataset versions."""

from app.chart_recommendation.contracts import (
    ChartRecommendation,
    CorrelationPair,
    DatasetProfile,
    NormalizedRecommendationDataset,
    PartToWholePair,
    RecommendationColumn,
    RecommendationResponse,
)
from app.chart_recommendation.profiling import profile_dataset
from app.chart_recommendation.recommender import RECOMMENDATION_RULES_VERSION, recommend_charts

__all__ = [
    "RECOMMENDATION_RULES_VERSION",
    "ChartRecommendation",
    "CorrelationPair",
    "DatasetProfile",
    "NormalizedRecommendationDataset",
    "PartToWholePair",
    "RecommendationColumn",
    "RecommendationResponse",
    "profile_dataset",
    "recommend_charts",
]
