from __future__ import annotations

import math
import re
from datetime import datetime
from itertools import combinations

from app.chart_recommendation.contracts import (
    CorrelationPair,
    DatasetProfile,
    NormalizedRecommendationDataset,
    PartToWholePair,
    RecommendationColumn,
)
from app.data_pipeline.contracts import JsonScalar

_TEMPORAL_NAME = re.compile(
    r"(?:^|[_\s-])(date|time|month|quarter|year|week|day|period)(?:$|[_\s-])",
    re.IGNORECASE,
)
_TARGET_NAME = re.compile(
    r"(?:^|[_\s-])(target|goal|plan|budget|benchmark|quota)(?:$|[_\s-])",
    re.IGNORECASE,
)
_PERCENTAGE_NAME = re.compile(
    r"(?:^|[_\s-])(percent|percentage|pct|rate|ratio|share|margin|utilization|conversion)"
    r"(?:$|[_\s-])",
    re.IGNORECASE,
)
_MONTH = re.compile(
    r"^(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
    r"jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|"
    r"dec(?:ember)?)(?:[\s-]+\d{2,4})?$",
    re.IGNORECASE,
)
_QUARTER = re.compile(r"^(?:q[1-4](?:[\s-]+\d{2,4})?|\d{4}[\s-]+q[1-4])$", re.IGNORECASE)
_YEAR = re.compile(r"^(?:19|20|21)\d{2}$")
_KNOWN_ORDERS = (
    ("low", "medium", "high"),
    ("small", "medium", "large"),
    ("bronze", "silver", "gold", "platinum"),
    ("strongly disagree", "disagree", "neutral", "agree", "strongly agree"),
)


def profile_dataset(dataset: NormalizedRecommendationDataset) -> DatasetProfile:
    numeric_columns = [
        column.name for column in dataset.columns if column.inferred_type in {"integer", "number"}
    ]
    categorical_columns = [
        column.name for column in dataset.columns if column.inferred_type in {"boolean", "text"}
    ]
    values = {column.name: [row[column.name] for row in dataset.rows] for column in dataset.columns}
    category_cardinality = {
        field: len({_value_marker(value) for value in values[field] if value is not None})
        for field in categorical_columns
    }
    temporal_columns = [
        column.name
        for column in dataset.columns
        if column.name in categorical_columns and _is_temporal_column(column, values[column.name])
    ]
    ordered_category_columns = [
        field
        for field in categorical_columns
        if field in temporal_columns or _is_ordered_category(values[field])
    ]
    numeric_values = {field: _numbers(values[field]) for field in numeric_columns}
    target_fields = [
        field
        for field in numeric_columns
        if field == dataset.target_field
        or _TARGET_NAME.search(_column_label(dataset.columns, field))
    ]
    percentage_fields = [
        field
        for field in numeric_columns
        if _is_percentage_field(
            _column_label(dataset.columns, field),
            numeric_values[field],
        )
    ]
    distribution_fields = [
        field for field in numeric_columns if _is_distribution_suitable(numeric_values[field])
    ]
    correlation_pairs = _correlation_pairs(dataset, numeric_columns)
    part_to_whole_pairs = _part_to_whole_pairs(
        dataset,
        categorical_columns,
        temporal_columns,
        numeric_columns,
    )
    all_numbers = [value for field in numeric_columns for value in numeric_values[field]]
    denominator = len(dataset.rows) * len(dataset.columns)
    missing = sum(
        value is None or (isinstance(value, str) and not value.strip())
        for row in dataset.rows
        for value in row.values()
    )

    return DatasetProfile(
        row_count=dataset.row_count,
        sample_size=len(dataset.rows),
        numeric_column_count=len(numeric_columns),
        numeric_columns=numeric_columns,
        categorical_columns=categorical_columns,
        temporal_columns=temporal_columns,
        ordered_category_columns=ordered_category_columns,
        category_cardinality=category_cardinality,
        has_positive_values=any(value > 0 for value in all_numbers),
        has_negative_values=any(value < 0 for value in all_numbers),
        target_fields=target_fields,
        percentage_fields=percentage_fields,
        distribution_fields=distribution_fields,
        correlation_pairs=correlation_pairs,
        part_to_whole_pairs=part_to_whole_pairs,
        multi_series_suitable=bool(
            len(numeric_columns) >= 2
            and any(field not in temporal_columns for field in categorical_columns)
        ),
        missing_ratio=round(missing / denominator, 6) if denominator else 0,
    )


def _column_label(columns: list[RecommendationColumn], field: str) -> str:
    column = next(column for column in columns if column.name == field)
    return f"{column.name} {column.source_name}"


def _numbers(values: list[JsonScalar]) -> list[float]:
    return [
        float(value)
        for value in values
        if isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(float(value))
    ]


def _is_temporal_column(column: RecommendationColumn, values: list[JsonScalar]) -> bool:
    text_values = [value.strip() for value in values if isinstance(value, str) and value.strip()]
    if len(text_values) < 2:
        return False
    matches = sum(_is_temporal_value(value) for value in text_values)
    ratio = matches / len(text_values)
    return ratio >= 0.8 or (
        ratio >= 0.6 and bool(_TEMPORAL_NAME.search(f"{column.name} {column.source_name}"))
    )


def _is_temporal_value(value: str) -> bool:
    if _MONTH.fullmatch(value) or _QUARTER.fullmatch(value) or _YEAR.fullmatch(value):
        return True
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return False
    return bool(re.search(r"[-/:T]", value))


def _is_ordered_category(values: list[JsonScalar]) -> bool:
    text = [
        value.strip().casefold() for value in values if isinstance(value, str) and value.strip()
    ]
    if len(text) < 2:
        return False
    unique = list(dict.fromkeys(text))
    return any(set(unique) <= set(order) for order in _KNOWN_ORDERS)


def _is_percentage_field(label: str, values: list[float]) -> bool:
    if not values:
        return False
    if _PERCENTAGE_NAME.search(label):
        return all(0 <= value <= 100 for value in values)
    return (
        len(set(values)) >= 3
        and all(0 <= value <= 1 for value in values)
        and any(not value.is_integer() for value in values)
    )


def _is_distribution_suitable(values: list[float]) -> bool:
    return len(values) >= 12 and len(set(values)) >= 8 and len(set(values)) / len(values) >= 0.5


def _correlation_pairs(
    dataset: NormalizedRecommendationDataset,
    numeric_columns: list[str],
) -> list[CorrelationPair]:
    pairs: list[CorrelationPair] = []
    for left, right in combinations(numeric_columns, 2):
        points: list[tuple[float, float]] = []
        for row in dataset.rows:
            left_value = _number(row[left])
            right_value = _number(row[right])
            if left_value is not None and right_value is not None:
                points.append((left_value, right_value))
        if len(points) < 8:
            continue
        coefficient = _pearson(points)
        if coefficient is None:
            continue
        pairs.append(
            CorrelationPair(
                left=left,
                right=right,
                coefficient=round(coefficient, 6),
                observations=len(points),
            )
        )
    return pairs


def _pearson(points: list[tuple[float, float]]) -> float | None:
    count = len(points)
    left_mean = sum(left for left, _ in points) / count
    right_mean = sum(right for _, right in points) / count
    numerator = sum((left - left_mean) * (right - right_mean) for left, right in points)
    left_scale = math.sqrt(sum((left - left_mean) ** 2 for left, _ in points))
    right_scale = math.sqrt(sum((right - right_mean) ** 2 for _, right in points))
    denominator = left_scale * right_scale
    return numerator / denominator if denominator else None


def _part_to_whole_pairs(
    dataset: NormalizedRecommendationDataset,
    categorical_columns: list[str],
    temporal_columns: list[str],
    numeric_columns: list[str],
) -> list[PartToWholePair]:
    if len(numeric_columns) != 1:
        return []
    value_field = numeric_columns[0]
    pairs: list[PartToWholePair] = []
    for category_field in categorical_columns:
        if category_field in temporal_columns:
            continue
        rows: list[tuple[JsonScalar, float]] = []
        for row in dataset.rows:
            number = _number(row[value_field])
            if row[category_field] is not None and number is not None:
                rows.append((row[category_field], number))
        categories = {_value_marker(category) for category, _ in rows}
        numbers = [number for _, number in rows]
        if 2 <= len(categories) <= 8 and numbers and all(value >= 0 for value in numbers):
            if sum(numbers) > 0:
                pairs.append(
                    PartToWholePair(
                        category_field=category_field,
                        value_field=value_field,
                        category_count=len(categories),
                    )
                )
    return pairs


def _value_marker(value: JsonScalar) -> tuple[str, str]:
    return type(value).__name__, str(value)


def _number(value: JsonScalar) -> float | None:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return float(value)
    return None
