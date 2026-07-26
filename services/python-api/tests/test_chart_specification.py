from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from app.chart_rendering.chart_specification import (
    ChartPreset,
    ChartSpecification,
    ChartType,
    DatasetFieldSchema,
    validate_chart_dataset_bindings,
)

FIXTURE_PATH = (
    Path(__file__).resolve().parents[3]
    / "packages"
    / "contracts"
    / "fixtures"
    / "chart-specification.json"
)


def _fixture() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


def test_python_accepts_every_shared_valid_fixture() -> None:
    for example in _fixture()["valid"]:
        specification = ChartSpecification.model_validate(example["spec"])
        serialized = specification.model_dump(mode="json", by_alias=True)
        serialized["style"] = {
            key: value for key, value in serialized["style"].items() if value is not None
        }
        assert serialized == example["spec"]


def test_python_rejects_every_shared_invalid_fixture() -> None:
    for example in _fixture()["invalid"]:
        with pytest.raises(ValidationError, match="validation error"):
            ChartSpecification.model_validate(example["spec"])


def test_python_matches_shared_dataset_binding_fixtures() -> None:
    fixture = _fixture()
    for example in fixture["valid"]:
        specification = ChartSpecification.model_validate(example["spec"])
        dataset_schema = [
            DatasetFieldSchema.model_validate(field) for field in example["datasetSchema"]
        ]
        assert validate_chart_dataset_bindings(specification, dataset_schema) == []

    for example in fixture["bindingErrors"]:
        specification = ChartSpecification.model_validate(example["spec"])
        dataset_schema = [
            DatasetFieldSchema.model_validate(field) for field in example["datasetSchema"]
        ]
        issues = validate_chart_dataset_bindings(specification, dataset_schema)
        assert [issue.model_dump(mode="json", by_alias=True) for issue in issues] == example[
            "expectedIssues"
        ]


def test_python_preserves_all_audited_chart_identifiers() -> None:
    registries = _fixture()["registries"]
    assert [chart_type.value for chart_type in ChartType] == registries["chartTypes"]
    assert [preset.value for preset in ChartPreset] == registries["presets"]
