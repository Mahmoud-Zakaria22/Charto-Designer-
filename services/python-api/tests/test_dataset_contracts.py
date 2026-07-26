from __future__ import annotations

import uuid

import pytest
from pydantic import ValidationError

from app.data_pipeline.dataset_contracts import (
    CleaningDecisionRequest,
    ColumnMappingContract,
)


def test_mapping_requires_distinct_semantic_columns() -> None:
    with pytest.raises(ValidationError):
        ColumnMappingContract(
            category_column=1,
            value_columns=[1, 2],
            series_column=None,
        )
    with pytest.raises(ValidationError):
        ColumnMappingContract(
            category_column=1,
            value_columns=[2, 2],
            series_column=None,
        )


def test_cleaning_decisions_are_disjoint_and_unambiguous() -> None:
    finding_id = uuid.uuid4()
    with pytest.raises(ValidationError):
        CleaningDecisionRequest(
            approved_finding_ids=[finding_id],
            rejected_finding_ids=[finding_id],
        )
    with pytest.raises(ValidationError):
        CleaningDecisionRequest(
            approve_all=True,
            rejected_finding_ids=[finding_id],
        )
