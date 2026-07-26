from __future__ import annotations

import uuid

from app.data_pipeline.inspection import (
    MAX_PREVIEW_COLUMNS,
    MAX_PREVIEW_ROWS,
    inspect_workbook,
)
from tests.data_fixtures import xls_workbook, xlsx_workbook


def test_xlsx_inspection_discovers_workbook_structure() -> None:
    inspection = inspect_workbook(xlsx_workbook(), ".xlsx", uuid.uuid4())

    assert [sheet.name for sheet in inspection.sheets] == [
        "Sales",
        "Hidden source",
        "System",
    ]
    assert [sheet.visibility for sheet in inspection.sheets] == [
        "visible",
        "hidden",
        "veryHidden",
    ]
    assert inspection.sheets[0].tables[0].name == "SalesTable"
    assert inspection.sheets[0].tables[0].range == "A1:C4"
    assert "E1:F1" in inspection.sheets[0].merged_cells
    assert inspection.named_ranges[0].name == "SalesRange"
    primary_region = inspection.sheets[0].regions[0]
    assert primary_region.header_row == 1
    assert [column.inferred_type for column in primary_region.columns] == [
        "text",
        "integer",
        "integer",
    ]


def test_xls_and_csv_are_inspected_without_executing_formulas() -> None:
    legacy = inspect_workbook(xls_workbook(), ".xls", uuid.uuid4())
    csv_result = inspect_workbook(
        b"Month,Revenue,Approved\nJan,120,true\nFeb,180,false\n",
        ".csv",
        uuid.uuid4(),
    )

    assert legacy.file_type == "xls"
    assert len(legacy.sheets) == 2
    assert legacy.sheets[1].visibility == "hidden"
    assert csv_result.file_type == "csv"
    assert csv_result.sheets[0].regions[0].header_row == 1
    assert [column.inferred_type for column in csv_result.sheets[0].regions[0].columns] == [
        "text",
        "integer",
        "boolean",
    ]


def test_large_preview_is_bounded() -> None:
    inspection = inspect_workbook(
        xlsx_workbook(rows=80, columns=40),
        ".xlsx",
        uuid.uuid4(),
    )
    preview = inspection.sheets[0].regions[0].preview

    assert len(preview.rows) == MAX_PREVIEW_ROWS
    assert all(len(row) <= MAX_PREVIEW_COLUMNS for row in preview.rows)
    assert preview.truncated_rows is True
    assert preview.truncated_columns is True
    assert inspection.sheets[0].regions[0].row_count == 80
    assert inspection.sheets[0].regions[0].column_count == 40
