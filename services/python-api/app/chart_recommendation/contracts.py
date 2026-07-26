from __future__ import annotations

import math
import uuid
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    StrictInt,
    StrictStr,
    field_validator,
    model_validator,
)

from app.chart_rendering.chart_specification import ChartType
from app.data_pipeline.contracts import JsonScalar, to_camel

MAX_RECOMMENDATION_COLUMNS = 256
MAX_RECOMMENDATION_SAMPLE_ROWS = 10_000
type RecommendationFieldType = Literal["boolean", "integer", "number", "text"]


class RecommendationContract(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        extra="forbid",
        populate_by_name=True,
    )


class RecommendationColumn(RecommendationContract):
    name: StrictStr = Field(min_length=1, max_length=120)
    source_name: StrictStr = Field(min_length=1, max_length=120)
    inferred_type: RecommendationFieldType
    nullable: StrictBool

    @field_validator("name", "source_name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if value != value.strip() or any(
            ord(character) < 32 or ord(character) == 127 for character in value
        ):
            raise ValueError("Column names must be trimmed printable text.")
        return value


class NormalizedRecommendationDataset(RecommendationContract):
    dataset_version_id: uuid.UUID
    row_count: StrictInt = Field(ge=0, le=100_000_000)
    columns: list[RecommendationColumn] = Field(
        min_length=1,
        max_length=MAX_RECOMMENDATION_COLUMNS,
    )
    rows: list[dict[StrictStr, JsonScalar]] = Field(
        max_length=MAX_RECOMMENDATION_SAMPLE_ROWS,
    )
    target_field: StrictStr | None = Field(default=None, min_length=1, max_length=120)

    @model_validator(mode="after")
    def validate_normalized_projection(self) -> NormalizedRecommendationDataset:
        field_map = {column.name: column for column in self.columns}
        if len(field_map) != len(self.columns):
            raise ValueError("Recommendation column names must be unique.")
        if self.row_count < len(self.rows):
            raise ValueError("rowCount cannot be smaller than the bounded sample.")
        if self.row_count > 0 and not self.rows:
            raise ValueError("A non-empty dataset requires a bounded normalized sample.")
        if self.target_field is not None:
            target = field_map.get(self.target_field)
            if target is None or target.inferred_type not in {"integer", "number"}:
                raise ValueError("targetField must identify a numeric normalized column.")

        expected_fields = set(field_map)
        for row in self.rows:
            if set(row) != expected_fields:
                raise ValueError("Every sampled row must contain exactly the declared columns.")
            for field, value in row.items():
                column = field_map[field]
                if value is None:
                    if not column.nullable:
                        raise ValueError(f"{field} is not nullable.")
                    continue
                if not _matches_type(value, column.inferred_type):
                    raise ValueError(f"{field} does not match its normalized inferred type.")
        return self


class CorrelationPair(RecommendationContract):
    left: str
    right: str
    coefficient: float = Field(ge=-1, le=1)
    observations: int = Field(ge=2)


class PartToWholePair(RecommendationContract):
    category_field: str
    value_field: str
    category_count: int = Field(ge=2)


class DatasetProfile(RecommendationContract):
    row_count: int = Field(ge=0)
    sample_size: int = Field(ge=0)
    numeric_column_count: int = Field(ge=0)
    numeric_columns: list[str]
    categorical_columns: list[str]
    temporal_columns: list[str]
    ordered_category_columns: list[str]
    category_cardinality: dict[str, int]
    has_positive_values: bool
    has_negative_values: bool
    target_fields: list[str]
    percentage_fields: list[str]
    distribution_fields: list[str]
    correlation_pairs: list[CorrelationPair]
    part_to_whole_pairs: list[PartToWholePair]
    multi_series_suitable: bool
    missing_ratio: float = Field(ge=0, le=1)


class ChartRecommendation(RecommendationContract):
    chart_type: ChartType
    score: float = Field(ge=0, le=1)
    reason: str = Field(min_length=1, max_length=400)
    warnings: list[str] = Field(default_factory=list, max_length=8)


class RecommendationResponse(RecommendationContract):
    dataset_version_id: uuid.UUID
    rules_version: str
    profile: DatasetProfile
    recommendations: list[ChartRecommendation] = Field(max_length=8)


def _matches_type(value: JsonScalar, inferred_type: RecommendationFieldType) -> bool:
    if inferred_type == "boolean":
        return isinstance(value, bool)
    if inferred_type == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if inferred_type == "number":
        return (
            isinstance(value, (int, float))
            and not isinstance(value, bool)
            and math.isfinite(float(value))
        )
    return isinstance(value, str)
