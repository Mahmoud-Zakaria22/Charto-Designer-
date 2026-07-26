from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from app.chart_recommendation import (
    NormalizedRecommendationDataset,
    profile_dataset,
    recommend_charts,
)
from app.chart_rendering.chart_specification import ChartType

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "recommendations" / "major_patterns.json"


def _cases() -> list[dict[str, Any]]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))["cases"]


def _case(name: str) -> dict[str, Any]:
    return next(case for case in _cases() if case["name"] == name)


@pytest.mark.parametrize("case", _cases(), ids=lambda case: str(case["name"]))
def test_approved_major_pattern_fixtures(case: dict[str, Any]) -> None:
    dataset = NormalizedRecommendationDataset.model_validate(case["input"])
    first = recommend_charts(dataset)
    second = recommend_charts(dataset)
    chart_types = [recommendation.chart_type.value for recommendation in first.recommendations]

    assert first.model_dump_json(by_alias=True) == second.model_dump_json(by_alias=True)
    assert (chart_types[0] if chart_types else None) == case["expectedTop"]
    assert set(chart_types).isdisjoint(case["excluded"])
    assert len(chart_types) == len(set(chart_types))
    assert all(
        isinstance(recommendation.chart_type, ChartType)
        and 0 <= recommendation.score <= 1
        and recommendation.reason
        for recommendation in first.recommendations
    )
    assert [recommendation.score for recommendation in first.recommendations] == sorted(
        (recommendation.score for recommendation in first.recommendations),
        reverse=True,
    )


def test_profile_exposes_every_planned_data_feature() -> None:
    profiles = {
        case["name"]: profile_dataset(NormalizedRecommendationDataset.model_validate(case["input"]))
        for case in _cases()
    }

    assert profiles["time_series"].temporal_columns == ["period"]
    assert profiles["time_series"].ordered_category_columns == ["period"]
    assert profiles["many_categories"].category_cardinality["region"] == 9
    assert profiles["positive_and_negative"].has_positive_values
    assert profiles["positive_and_negative"].has_negative_values
    assert profiles["kpi_with_target"].target_fields == ["target"]
    assert profiles["percentage_composition"].percentage_fields == [
        "mobile_share",
        "desktop_share",
    ]
    assert profiles["distribution"].distribution_fields == ["response_time"]
    assert profiles["correlation"].correlation_pairs[0].coefficient > 0.99
    assert profiles["part_to_whole"].part_to_whole_pairs[0].category_count == 4
    assert profiles["multi_series"].multi_series_suitable
    assert profiles["time_series"].row_count == 6
    assert profiles["multi_series"].numeric_column_count == 2


def test_response_warnings_cover_bounded_samples_and_missing_values() -> None:
    value = deepcopy(_case("many_categories")["input"])
    value["rowCount"] = 90
    value["columns"][1]["nullable"] = True
    value["rows"][0]["sales"] = None
    value["rows"][1]["sales"] = None
    response = recommend_charts(NormalizedRecommendationDataset.model_validate(value))
    warnings = response.recommendations[0].warnings

    assert any("bounded sample" in warning for warning in warnings)
    assert any("missing" in warning for warning in warnings)


@pytest.mark.parametrize(
    "change",
    [
        lambda value: value["rows"][0].update({"unexpected": 4}),
        lambda value: value["rows"][0].update({"sales": "not normalized"}),
        lambda value: value.update({"targetField": "missing"}),
        lambda value: value.update({"rowCount": 0}),
        lambda value: value.update({"filename": "raw.xlsx"}),
    ],
)
def test_contract_rejects_non_normalized_or_raw_input(change: Any) -> None:
    value = deepcopy(_case("many_categories")["input"])
    change(value)
    with pytest.raises(ValidationError):
        NormalizedRecommendationDataset.model_validate(value)


def test_empty_normalized_dataset_returns_no_unsuitable_chart() -> None:
    dataset = NormalizedRecommendationDataset.model_validate(
        {
            "datasetVersionId": "10000000-0000-4000-8000-000000000011",
            "rowCount": 0,
            "columns": [
                {
                    "name": "value",
                    "sourceName": "Value",
                    "inferredType": "number",
                    "nullable": True,
                }
            ],
            "rows": [],
        }
    )

    assert recommend_charts(dataset).recommendations == []


def test_response_never_echoes_sampled_raw_values() -> None:
    value = deepcopy(_case("part_to_whole")["input"])
    value["rows"][0]["channel"] = "PRIVATE-RAW-MARKER"
    value["rows"][0]["share_value"] = 987654
    response = recommend_charts(NormalizedRecommendationDataset.model_validate(value))
    serialized = response.model_dump_json(by_alias=True)

    assert "PRIVATE-RAW-MARKER" not in serialized
    assert "987654" not in serialized
