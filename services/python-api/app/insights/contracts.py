from __future__ import annotations

import uuid
from enum import StrEnum
from typing import Any

from pydantic import Field, field_validator

from app.data_pipeline.contracts import ContractModel


class InsightType(StrEnum):
    HIGHEST_VALUE = "highestValue"
    LOWEST_VALUE = "lowestValue"
    ABSOLUTE_CHANGE = "absoluteChange"
    PERCENTAGE_CHANGE = "percentageChange"
    TREND_DIRECTION = "trendDirection"
    TARGET_VARIANCE = "targetVariance"
    CONTRIBUTION_SHARE = "contributionShare"
    CONCENTRATION = "concentration"
    OUTLIER = "outlier"
    CORRELATION_WARNING = "correlationWarning"
    TOP_CATEGORY = "topCategory"
    TOP_DRIVER = "topDriver"


class InsightRequest(ContractModel):
    dataset_version_id: uuid.UUID
    rows: list[dict[str, Any]] = Field(min_length=1, max_length=1_000_000)
    category_field: str = Field(min_length=1, max_length=120)
    value_field: str = Field(min_length=1, max_length=120)
    target_value: float | None = None
    correlation_field: str | None = Field(default=None, min_length=1, max_length=120)
    driver_fields: list[str] = Field(default_factory=list, max_length=32)

    @field_validator("category_field", "value_field", "correlation_field")
    @classmethod
    def clean_field(cls, value: str | None) -> str | None:
        if value is not None and value != value.strip():
            raise ValueError("Field names cannot have surrounding whitespace.")
        return value

    @field_validator("driver_fields")
    @classmethod
    def unique_drivers(cls, value: list[str]) -> list[str]:
        if len(value) != len(set(value)):
            raise ValueError("Driver fields must be unique.")
        return value


class InsightEvidence(ContractModel):
    dataset_version_id: uuid.UUID
    fields: list[str]
    row_indices: list[int]
    labels: list[str]
    values: dict[str, float]
    calculation: str


class DeterministicInsight(ContractModel):
    id: str
    type: InsightType
    title: str
    text: str
    numeric_value: float
    evidence: InsightEvidence


class InsightResult(ContractModel):
    version: int = 1
    rules_version: str = "deterministic-insights/1.0"
    dataset_version_id: uuid.UUID
    insights: list[DeterministicInsight]
