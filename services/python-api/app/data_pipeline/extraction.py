from __future__ import annotations

import csv
import io
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Literal, cast

import openpyxl
import xlrd
from openpyxl.utils.cell import range_boundaries

from app.data_pipeline.errors import DataPipelineError

MAX_DATASET_ROWS = 100_000
MAX_DATASET_COLUMNS = 256


@dataclass(frozen=True)
class ExtractedRow:
    row_number: int
    values: tuple[object | None, ...]


@dataclass(frozen=True)
class ExtractedTable:
    sheet: str
    source_range: str
    min_column: int
    headers: tuple[object | None, ...]
    header_row: int | None
    rows: tuple[ExtractedRow, ...]
    merged_cells: tuple[str, ...]


def extract_table(
    content: bytes,
    extension: str,
    *,
    sheet_name: str,
    source_range: str,
    header_row: int | None,
) -> ExtractedTable:
    min_column, min_row, max_column, max_row = _validated_bounds(source_range)
    if header_row is not None and not min_row <= header_row <= max_row:
        raise DataPipelineError(
            "DATASET_HEADER_OUT_OF_RANGE",
            "The selected header row is outside the source range.",
            400,
        )
    try:
        if extension == ".xlsx":
            rows, merged_cells = _extract_xlsx(
                content,
                sheet_name,
                min_column,
                min_row,
                max_column,
                max_row,
            )
        elif extension == ".xls":
            rows, merged_cells = _extract_xls(
                content,
                sheet_name,
                min_column,
                min_row,
                max_column,
                max_row,
            )
        elif extension == ".csv":
            rows, merged_cells = _extract_csv(
                content,
                sheet_name,
                min_column,
                min_row,
                max_column,
                max_row,
            )
        else:
            raise DataPipelineError(
                "UNSUPPORTED_FILE_TYPE",
                "The file type is not supported.",
                400,
            )
    except DataPipelineError:
        raise
    except Exception as exc:
        raise DataPipelineError(
            "DATASET_EXTRACTION_FAILED",
            "The selected data could not be extracted safely.",
            400,
        ) from exc

    header_values: tuple[object | None, ...]
    data_rows: list[ExtractedRow] = []
    if header_row is None:
        header_values = tuple(None for _ in range(max_column - min_column + 1))
        data_rows = [
            ExtractedRow(row_number=row_number, values=tuple(values)) for row_number, values in rows
        ]
    else:
        header_values = next(
            (tuple(values) for row_number, values in rows if row_number == header_row),
            tuple(None for _ in range(max_column - min_column + 1)),
        )
        data_rows = [
            ExtractedRow(row_number=row_number, values=tuple(values))
            for row_number, values in rows
            if row_number > header_row
        ]

    return ExtractedTable(
        sheet=sheet_name,
        source_range=source_range,
        min_column=min_column,
        headers=header_values,
        header_row=header_row,
        rows=tuple(data_rows),
        merged_cells=tuple(merged_cells),
    )


def _validated_bounds(source_range: str) -> tuple[int, int, int, int]:
    try:
        bounds = range_boundaries(source_range)
    except ValueError as exc:
        raise DataPipelineError(
            "DATASET_RANGE_INVALID",
            "The selected source range is invalid.",
            400,
        ) from exc
    if any(value is None for value in bounds):
        raise DataPipelineError(
            "DATASET_RANGE_INVALID",
            "The selected source range is invalid.",
            400,
        )
    min_column, min_row, max_column, max_row = cast(tuple[int, int, int, int], bounds)
    row_count = max_row - min_row + 1
    column_count = max_column - min_column + 1
    if row_count > MAX_DATASET_ROWS or column_count > MAX_DATASET_COLUMNS:
        raise DataPipelineError(
            "DATASET_RANGE_TOO_LARGE",
            "The selected range exceeds the synchronous dataset limits.",
            413,
        )
    return min_column, min_row, max_column, max_row


def _extract_xlsx(
    content: bytes,
    sheet_name: str,
    min_column: int,
    min_row: int,
    max_column: int,
    max_row: int,
) -> tuple[list[tuple[int, list[object | None]]], list[str]]:
    workbook = openpyxl.load_workbook(
        io.BytesIO(content),
        read_only=False,
        data_only=False,
        keep_links=False,
    )
    try:
        if sheet_name not in workbook.sheetnames:
            raise DataPipelineError(
                "DATASET_SOURCE_NOT_FOUND",
                "The selected worksheet was not found.",
                404,
            )
        sheet = workbook[sheet_name]
        rows = [
            (
                row_number,
                [
                    _safe_cell_value(sheet.cell(row=row_number, column=column_number).value)
                    for column_number in range(min_column, max_column + 1)
                ],
            )
            for row_number in range(min_row, max_row + 1)
        ]
        selected_bounds = (min_column, min_row, max_column, max_row)
        merged_cells = [
            str(cell_range)
            for cell_range in sheet.merged_cells.ranges
            if _ranges_overlap(
                selected_bounds,
                cast(tuple[int, int, int, int], range_boundaries(str(cell_range))),
            )
        ]
        return rows, merged_cells
    finally:
        workbook.close()


def _extract_xls(
    content: bytes,
    sheet_name: str,
    min_column: int,
    min_row: int,
    max_column: int,
    max_row: int,
) -> tuple[list[tuple[int, list[object | None]]], list[str]]:
    workbook = xlrd.open_workbook(file_contents=content, on_demand=True)
    try:
        try:
            sheet = workbook.sheet_by_name(sheet_name)
        except xlrd.biffh.XLRDError as exc:
            raise DataPipelineError(
                "DATASET_SOURCE_NOT_FOUND",
                "The selected worksheet was not found.",
                404,
            ) from exc
        if max_row > sheet.nrows or max_column > sheet.ncols:
            raise DataPipelineError(
                "DATASET_RANGE_INVALID",
                "The selected source range exceeds the worksheet bounds.",
                400,
            )
        rows = [
            (
                row_number,
                [
                    _xls_cell_value(
                        sheet.cell(row_number - 1, column_number - 1),
                        workbook.datemode,
                    )
                    for column_number in range(min_column, max_column + 1)
                ],
            )
            for row_number in range(min_row, max_row + 1)
        ]
        selected_bounds = (min_column - 1, min_row - 1, max_column, max_row)
        merged_cells = [
            _xls_merged_reference(row_low, row_high, column_low, column_high)
            for row_low, row_high, column_low, column_high in sheet.merged_cells
            if _ranges_overlap(
                selected_bounds,
                (column_low, row_low, column_high, row_high),
            )
        ]
        return rows, merged_cells
    finally:
        workbook.release_resources()


def _extract_csv(
    content: bytes,
    sheet_name: str,
    min_column: int,
    min_row: int,
    max_column: int,
    max_row: int,
) -> tuple[list[tuple[int, list[object | None]]], list[str]]:
    if sheet_name != "CSV":
        raise DataPipelineError(
            "DATASET_SOURCE_NOT_FOUND",
            "The selected worksheet was not found.",
            404,
        )
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = content.decode("cp1252")
    try:
        dialect = csv.Sniffer().sniff(text[:65_536], delimiters=",\t;|")
    except csv.Error:
        dialect = csv.excel
    parsed = list(csv.reader(io.StringIO(text, newline=""), dialect))
    if max_row > len(parsed):
        raise DataPipelineError(
            "DATASET_RANGE_INVALID",
            "The selected source range exceeds the data bounds.",
            400,
        )
    rows: list[tuple[int, list[object | None]]] = []
    for row_number in range(min_row, max_row + 1):
        source = parsed[row_number - 1]
        if max_column > len(source):
            source = [*source, *([""] * (max_column - len(source)))]
        rows.append(
            (
                row_number,
                [source[index] for index in range(min_column - 1, max_column)],
            )
        )
    return rows, []


def _safe_cell_value(value: object | None) -> object | None:
    if value is None or isinstance(value, (str, bool, int, float, date, datetime, Decimal)):
        return value
    return str(value)


def _xls_cell_value(cell: object, datemode: int) -> object | None:
    if cell.ctype in {xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK}:  # type: ignore[attr-defined]
        return None
    if cell.ctype == xlrd.XL_CELL_DATE:  # type: ignore[attr-defined]
        return xlrd.xldate_as_datetime(
            cell.value,  # type: ignore[attr-defined]
            cast(Literal[0, 1], datemode),
        )
    if cell.ctype == xlrd.XL_CELL_BOOLEAN:  # type: ignore[attr-defined]
        return bool(cell.value)  # type: ignore[attr-defined]
    if cell.ctype == xlrd.XL_CELL_ERROR:  # type: ignore[attr-defined]
        return f"#ERROR_{cell.value}"  # type: ignore[attr-defined]
    value = cell.value  # type: ignore[attr-defined]
    if cell.ctype == xlrd.XL_CELL_NUMBER and float(value).is_integer():  # type: ignore[attr-defined]
        return int(value)
    return cast(object | None, value)


def _ranges_overlap(
    first: tuple[int, int, int, int],
    second: tuple[int, int, int, int],
) -> bool:
    first_min_column, first_min_row, first_max_column, first_max_row = first
    second_min_column, second_min_row, second_max_column, second_max_row = second
    return not (
        first_max_column < second_min_column
        or second_max_column < first_min_column
        or first_max_row < second_min_row
        or second_max_row < first_min_row
    )


def _xls_merged_reference(
    row_low: int,
    row_high: int,
    column_low: int,
    column_high: int,
) -> str:
    from openpyxl.utils.cell import get_column_letter

    return (
        f"{get_column_letter(column_low + 1)}{row_low + 1}:"
        f"{get_column_letter(column_high)}{row_high}"
    )
