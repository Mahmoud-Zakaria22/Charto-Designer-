from __future__ import annotations

import io
from zipfile import ZIP_DEFLATED, ZipFile

import openpyxl
import xlwt
from openpyxl.utils import get_column_letter
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.table import Table, TableStyleInfo


def xlsx_workbook(*, rows: int = 4, columns: int = 3) -> bytes:
    workbook = openpyxl.Workbook()
    sales = workbook.active
    sales.title = "Sales"
    sales.append([f"Metric {index}" for index in range(1, columns + 1)])
    for row_index in range(1, rows):
        sales.append(
            [
                f"Category {row_index}" if column_index == 0 else row_index * (column_index + 1)
                for column_index in range(columns)
            ]
        )

    table_range = f"A1:{get_column_letter(columns)}{rows}"
    table = Table(displayName="SalesTable", ref=table_range)
    table.tableStyleInfo = TableStyleInfo(
        name="TableStyleMedium2",
        showFirstColumn=False,
        showLastColumn=False,
        showRowStripes=True,
        showColumnStripes=False,
    )
    sales.add_table(table)
    merged_start = columns + 2
    merged_end = columns + 3
    merged_range = f"{get_column_letter(merged_start)}1:{get_column_letter(merged_end)}1"
    sales.merge_cells(merged_range)
    sales.cell(row=1, column=merged_start, value="Merged heading")
    sales.cell(row=2, column=merged_start, value="=SUM(B2:C2)")

    hidden = workbook.create_sheet("Hidden source")
    hidden.sheet_state = "hidden"
    hidden.append(["Date", "Amount"])
    hidden.append(["2026-01-01", 10])

    very_hidden = workbook.create_sheet("System")
    very_hidden.sheet_state = "veryHidden"
    very_hidden.append(["Key", "Value"])
    very_hidden.append(["status", "active"])

    workbook.defined_names.add(
        DefinedName("SalesRange", attr_text=f"'Sales'!$A$1:${get_column_letter(columns)}${rows}")
    )
    output = io.BytesIO()
    workbook.save(output)
    workbook.close()
    return output.getvalue()


def xls_workbook() -> bytes:
    workbook = xlwt.Workbook()
    sales = workbook.add_sheet("Legacy Sales")
    for column, value in enumerate(["Category", "Revenue", "Active"]):
        sales.write(0, column, value)
    for row, values in enumerate(
        [("North", 100, True), ("South", 250, False)],
        start=1,
    ):
        for column, value in enumerate(values):
            sales.write(row, column, value)
    hidden = workbook.add_sheet("Hidden")
    hidden.visibility = 1
    hidden.write(0, 0, "Hidden value")
    output = io.BytesIO()
    workbook.save(output)
    return output.getvalue()


def disguised_macro_xlsx() -> bytes:
    source = xlsx_workbook()
    output = io.BytesIO()
    with (
        ZipFile(io.BytesIO(source)) as source_archive,
        ZipFile(
            output,
            "w",
            ZIP_DEFLATED,
        ) as target_archive,
    ):
        for info in source_archive.infolist():
            target_archive.writestr(info, source_archive.read(info.filename))
        target_archive.writestr("xl/vbaProject.bin", b"not executable")
    return output.getvalue()
