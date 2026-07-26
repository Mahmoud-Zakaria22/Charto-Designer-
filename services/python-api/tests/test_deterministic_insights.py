from __future__ import annotations

import json
import math
from pathlib import Path

from app.insights import InsightRequest, InsightType, generate_insights

FIXTURE = Path(__file__).parent / "insight_fixtures" / "business_performance.json"


def _request() -> InsightRequest:
    return InsightRequest.model_validate_json(FIXTURE.read_text())


def test_all_initial_insight_types_match_the_dataset() -> None:
    result = generate_insights(_request())
    by_type = {insight.type: insight for insight in result.insights}
    assert set(by_type) == set(InsightType)
    assert by_type[InsightType.HIGHEST_VALUE].numeric_value == 100
    assert by_type[InsightType.HIGHEST_VALUE].evidence.labels == ["Jul"]
    assert by_type[InsightType.LOWEST_VALUE].numeric_value == 10
    assert by_type[InsightType.ABSOLUTE_CHANGE].numeric_value == 90
    assert by_type[InsightType.PERCENTAGE_CHANGE].numeric_value == 900
    assert by_type[InsightType.TARGET_VARIANCE].numeric_value == 20
    assert math.isclose(
        by_type[InsightType.CONTRIBUTION_SHARE].numeric_value,
        52.631578947368,
    )
    assert math.isclose(
        by_type[InsightType.CONCENTRATION].numeric_value,
        72.631578947368,
    )
    outlier = by_type[InsightType.OUTLIER]
    assert outlier.numeric_value == 100
    assert outlier.evidence.values == {
        "iqr": 8.0,
        "lowerBound": 0.0,
        "upperBound": 32.0,
        "value": 100.0,
    }
    assert by_type[InsightType.CORRELATION_WARNING].numeric_value > 0.99
    assert by_type[InsightType.TOP_CATEGORY].evidence.labels == ["Jul"]
    assert by_type[InsightType.TOP_DRIVER].evidence.fields == [
        "revenue",
        "marketDemand",
    ]


def test_output_order_identity_and_serialization_are_reproducible() -> None:
    first = generate_insights(_request())
    second = generate_insights(_request())
    assert first == second
    assert [insight.type for insight in first.insights] == list(InsightType)
    assert first.model_dump_json(by_alias=True) == second.model_dump_json(by_alias=True)
    assert len({insight.id for insight in first.insights}) == len(InsightType)
    assert all(
        insight.evidence.dataset_version_id == first.dataset_version_id
        for insight in first.insights
    )


def test_zero_baseline_missing_values_and_constant_fields_fail_safely() -> None:
    request = InsightRequest(
        category_field="period",
        correlation_field="constant",
        dataset_version_id="50000000-0000-0000-0000-000000000002",
        driver_fields=["constant"],
        rows=[
            {"constant": 1, "period": "A", "value": 0},
            {"constant": 1, "period": "B", "value": None},
            {"constant": 1, "period": "C", "value": float("nan")},
            {"constant": 1, "period": "D", "value": 5},
        ],
        value_field="value",
    )
    result = generate_insights(request)
    types = {insight.type for insight in result.insights}
    assert InsightType.PERCENTAGE_CHANGE not in types
    assert InsightType.CORRELATION_WARNING not in types
    assert InsightType.TOP_DRIVER not in types
    assert all(math.isfinite(insight.numeric_value) for insight in result.insights)


def test_empty_numeric_series_returns_a_valid_empty_result_without_ai() -> None:
    request = InsightRequest(
        category_field="category",
        dataset_version_id="50000000-0000-0000-0000-000000000003",
        rows=[{"category": "A", "value": "not numeric"}],
        value_field="value",
    )
    result = generate_insights(request)
    assert result.insights == []
    assert json.loads(result.model_dump_json())["rules_version"] == ("deterministic-insights/1.0")
