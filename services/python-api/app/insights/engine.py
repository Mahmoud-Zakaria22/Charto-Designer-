from __future__ import annotations

import hashlib
import json
import math
import statistics
from collections.abc import Callable, Sequence
from dataclasses import dataclass

from app.insights.contracts import (
    DeterministicInsight,
    InsightEvidence,
    InsightRequest,
    InsightResult,
    InsightType,
)

_ORDER = {insight_type: index for index, insight_type in enumerate(InsightType)}


@dataclass(frozen=True)
class _Point:
    index: int
    label: str
    value: float
    row: dict[str, object]


def generate_insights(request: InsightRequest) -> InsightResult:
    points = _points(request)
    if not points:
        return InsightResult(
            dataset_version_id=request.dataset_version_id,
            insights=[],
        )
    candidates: list[DeterministicInsight | None] = [
        _extreme(request, points, highest=True, insight_type=InsightType.HIGHEST_VALUE),
        _extreme(request, points, highest=False, insight_type=InsightType.LOWEST_VALUE),
        _change(request, points, percentage=False),
        _change(request, points, percentage=True),
        _trend(request, points),
        _target_variance(request, points),
        _contribution(request, points, concentration=False),
        _contribution(request, points, concentration=True),
        _outlier(request, points),
        _correlation_warning(request, points),
        _extreme(request, points, highest=True, insight_type=InsightType.TOP_CATEGORY),
        _top_driver(request, points),
    ]
    insights = sorted(
        (candidate for candidate in candidates if candidate is not None),
        key=lambda insight: (_ORDER[insight.type], insight.id),
    )
    return InsightResult(
        dataset_version_id=request.dataset_version_id,
        insights=insights,
    )


def _points(request: InsightRequest) -> list[_Point]:
    points: list[_Point] = []
    for index, row in enumerate(request.rows):
        value = _number(row.get(request.value_field))
        if value is None:
            continue
        points.append(
            _Point(
                index=index,
                label=str(row.get(request.category_field, index)),
                row=row,
                value=value,
            )
        )
    return points


def _extreme(
    request: InsightRequest,
    points: Sequence[_Point],
    *,
    highest: bool,
    insight_type: InsightType,
) -> DeterministicInsight:
    select: Callable[[_Point], tuple[float, int]]
    select = (
        (lambda point: (point.value, -point.index))
        if highest
        else (lambda point: (-point.value, -point.index))
    )
    point = max(points, key=select)
    descriptor = "highest" if highest else "lowest"
    title = (
        "Top category"
        if insight_type == InsightType.TOP_CATEGORY
        else f"{descriptor.title()} value"
    )
    text = (
        f"{point.label} is the top category at {_format(point.value)}."
        if insight_type == InsightType.TOP_CATEGORY
        else f"{point.label} has the {descriptor} value at {_format(point.value)}."
    )
    return _insight(
        request,
        insight_type,
        title,
        text,
        point.value,
        [request.category_field, request.value_field],
        [point],
        {"value": point.value},
        f"{descriptor}({request.value_field})",
    )


def _change(
    request: InsightRequest,
    points: Sequence[_Point],
    *,
    percentage: bool,
) -> DeterministicInsight | None:
    if len(points) < 2:
        return None
    first, last = points[0], points[-1]
    change = last.value - first.value
    if percentage:
        if first.value == 0:
            return None
        value = change / abs(first.value) * 100
        insight_type = InsightType.PERCENTAGE_CHANGE
        title = "Percentage change"
        text = f"{request.value_field} changed {value:+.2f}% from {first.label} to {last.label}."
        calculation = "(last - first) / abs(first) * 100"
    else:
        value = change
        insight_type = InsightType.ABSOLUTE_CHANGE
        title = "Absolute change"
        text = (
            f"{request.value_field} changed by {_format(change, signed=True)} "
            f"from {first.label} to {last.label}."
        )
        calculation = "last - first"
    return _insight(
        request,
        insight_type,
        title,
        text,
        value,
        [request.category_field, request.value_field],
        [first, last],
        {"change": change, "first": first.value, "last": last.value},
        calculation,
    )


def _trend(
    request: InsightRequest,
    points: Sequence[_Point],
) -> DeterministicInsight | None:
    if len(points) < 2:
        return None
    x_values = list(range(len(points)))
    mean_x = statistics.fmean(x_values)
    mean_y = statistics.fmean(point.value for point in points)
    denominator = sum((value - mean_x) ** 2 for value in x_values)
    if denominator == 0:
        return None
    slope = (
        sum(
            (x_value - mean_x) * (point.value - mean_y)
            for x_value, point in zip(x_values, points, strict=True)
        )
        / denominator
    )
    tolerance = max(abs(point.value) for point in points) * 1e-9
    direction = "flat" if abs(slope) <= tolerance else "increasing" if slope > 0 else "decreasing"
    return _insight(
        request,
        InsightType.TREND_DIRECTION,
        "Trend direction",
        f"The overall trend is {direction} with a slope of {_format(slope)} per period.",
        slope,
        [request.category_field, request.value_field],
        list(points),
        {"slope": slope},
        "ordinary least squares slope over row order",
    )


def _target_variance(
    request: InsightRequest,
    points: Sequence[_Point],
) -> DeterministicInsight | None:
    if request.target_value is None:
        return None
    point = points[-1]
    variance = point.value - request.target_value
    direction = "above" if variance >= 0 else "below"
    return _insight(
        request,
        InsightType.TARGET_VARIANCE,
        "Target variance",
        f"{point.label} is {_format(abs(variance))} {direction} target.",
        variance,
        [request.category_field, request.value_field],
        [point],
        {"actual": point.value, "target": request.target_value, "variance": variance},
        "actual - target",
    )


def _contribution(
    request: InsightRequest,
    points: Sequence[_Point],
    *,
    concentration: bool,
) -> DeterministicInsight | None:
    positive = [point for point in points if point.value > 0]
    total = sum(point.value for point in positive)
    if not positive or total == 0:
        return None
    ranked = sorted(positive, key=lambda point: (-point.value, point.index))
    selected = ranked[:3] if concentration else ranked[:1]
    share = sum(point.value for point in selected) / total * 100
    if concentration:
        insight_type = InsightType.CONCENTRATION
        title = "Concentration"
        labels = ", ".join(point.label for point in selected)
        text = f"The top {len(selected)} categories ({labels}) contribute {share:.2f}%."
        calculation = "sum(top 3 positive values) / sum(positive values) * 100"
    else:
        insight_type = InsightType.CONTRIBUTION_SHARE
        title = "Contribution share"
        text = f"{selected[0].label} contributes {share:.2f}% of positive value."
        calculation = "top positive value / sum(positive values) * 100"
    return _insight(
        request,
        insight_type,
        title,
        text,
        share,
        [request.category_field, request.value_field],
        selected,
        {"sharePercent": share, "totalPositive": total},
        calculation,
    )


def _outlier(
    request: InsightRequest,
    points: Sequence[_Point],
) -> DeterministicInsight | None:
    if len(points) < 4:
        return None
    values = sorted(point.value for point in points)
    lower_half, upper_half = _halves(values)
    q1 = statistics.median(lower_half)
    q3 = statistics.median(upper_half)
    iqr = q3 - q1
    lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    outliers = [point for point in points if point.value < lower or point.value > upper]
    if not outliers:
        return None
    point = max(
        outliers,
        key=lambda candidate: (
            max(lower - candidate.value, candidate.value - upper),
            -candidate.index,
        ),
    )
    return _insight(
        request,
        InsightType.OUTLIER,
        "Outlier",
        f"{point.label} at {_format(point.value)} lies outside the IQR bounds.",
        point.value,
        [request.category_field, request.value_field],
        [point],
        {"iqr": iqr, "lowerBound": lower, "upperBound": upper, "value": point.value},
        "outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR]",
    )


def _correlation_warning(
    request: InsightRequest,
    points: Sequence[_Point],
) -> DeterministicInsight | None:
    if request.correlation_field is None:
        return None
    paired = [
        (point, value)
        for point in points
        if (value := _number(point.row.get(request.correlation_field))) is not None
    ]
    if len(paired) < 3:
        return None
    correlation = _pearson(
        [point.value for point, _ in paired],
        [value for _, value in paired],
    )
    if correlation is None or abs(correlation) < 0.8:
        return None
    direction = "positive" if correlation > 0 else "negative"
    return _insight(
        request,
        InsightType.CORRELATION_WARNING,
        "Correlation warning",
        (
            f"{request.value_field} and {request.correlation_field} have a strong "
            f"{direction} correlation (r={correlation:.3f}); correlation is not causation."
        ),
        correlation,
        [request.value_field, request.correlation_field],
        [point for point, _ in paired],
        {"correlation": correlation},
        "Pearson correlation; warning threshold abs(r) >= 0.8",
    )


def _top_driver(
    request: InsightRequest,
    points: Sequence[_Point],
) -> DeterministicInsight | None:
    candidates: list[tuple[float, str, float, list[_Point]]] = []
    for field in sorted(request.driver_fields):
        paired = [
            (point, value)
            for point in points
            if (value := _number(point.row.get(field))) is not None
        ]
        if len(paired) < 3:
            continue
        correlation = _pearson(
            [point.value for point, _ in paired],
            [value for _, value in paired],
        )
        if correlation is not None:
            candidates.append(
                (
                    abs(correlation),
                    field,
                    correlation,
                    [point for point, _ in paired],
                )
            )
    if not candidates:
        return None
    _, field, correlation, selected = max(
        candidates,
        key=lambda candidate: (candidate[0], candidate[1]),
    )
    return _insight(
        request,
        InsightType.TOP_DRIVER,
        "Top driver",
        f"{field} is the strongest linear driver of {request.value_field} (r={correlation:.3f}).",
        correlation,
        [request.value_field, field],
        selected,
        {"correlation": correlation},
        "driver with maximum absolute Pearson correlation",
    )


def _insight(
    request: InsightRequest,
    insight_type: InsightType,
    title: str,
    text: str,
    numeric_value: float,
    fields: list[str],
    points: Sequence[_Point],
    values: dict[str, float],
    calculation: str,
) -> DeterministicInsight:
    evidence = InsightEvidence(
        calculation=calculation,
        dataset_version_id=request.dataset_version_id,
        fields=fields,
        labels=[point.label for point in points],
        row_indices=[point.index for point in points],
        values={key: _stable(value) for key, value in sorted(values.items())},
    )
    identity = json.dumps(
        {
            "evidence": evidence.model_dump(mode="json", by_alias=True),
            "type": insight_type.value,
        },
        separators=(",", ":"),
        sort_keys=True,
    )
    return DeterministicInsight(
        evidence=evidence,
        id=hashlib.sha256(identity.encode()).hexdigest()[:24],
        numeric_value=_stable(numeric_value),
        text=text,
        title=title,
        type=insight_type,
    )


def _halves(values: Sequence[float]) -> tuple[Sequence[float], Sequence[float]]:
    midpoint = len(values) // 2
    if len(values) % 2:
        return values[:midpoint], values[midpoint + 1 :]
    return values[:midpoint], values[midpoint:]


def _pearson(left: Sequence[float], right: Sequence[float]) -> float | None:
    if len(left) != len(right) or len(left) < 2:
        return None
    mean_left, mean_right = statistics.fmean(left), statistics.fmean(right)
    covariance = sum((x - mean_left) * (y - mean_right) for x, y in zip(left, right, strict=True))
    left_sum = sum((value - mean_left) ** 2 for value in left)
    right_sum = sum((value - mean_right) ** 2 for value in right)
    denominator = math.sqrt(left_sum * right_sum)
    return covariance / denominator if denominator else None


def _number(value: object) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    numeric = float(value)
    return numeric if math.isfinite(numeric) else None


def _stable(value: float) -> float:
    return round(value, 12)


def _format(value: float, *, signed: bool = False) -> str:
    prefix = "+" if signed and value > 0 else ""
    return f"{prefix}{value:,.2f}"
