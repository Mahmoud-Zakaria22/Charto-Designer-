from __future__ import annotations

import io

import openpyxl

from app.data_pipeline.extraction import extract_table


def test_xlsx_extraction_preserves_formula_text_and_merged_cell_warning() -> None:
    workbook = openpyxl.Workbook()
    sheet = workbook.active
    sheet.title = "Sales"
    sheet.append(["Category", "Value", None, None])
    sheet.append(["North", 120, "=SUM(B2:B2)", None])
    sheet.merge_cells("C1:D1")
    output = io.BytesIO()
    workbook.save(output)
    workbook.close()

    table = extract_table(
        output.getvalue(),
        ".xlsx",
        sheet_name="Sales",
        source_range="A1:D2",
        header_row=1,
    )

    assert table.headers == ("Category", "Value", None, None)
    assert table.rows[0].values == ("North", 120, "=SUM(B2:B2)", None)
    assert table.merged_cells == ("C1:D1",)
