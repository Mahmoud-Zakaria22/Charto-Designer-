from __future__ import annotations

import csv
import io
import uuid
from collections import deque
from typing import Literal, cast

import openpyxl
import xlrd
from openpyxl.utils.cell import get_column_letter, range_boundaries

from app.data_pipeline.contracts import (
    InspectionLimits,
    NamedRangeInspection,
    PreviewInspection,
    RegionInspection,
    SheetInspection,
    TableInspection,
    WorkbookInspection,
)
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.profiling import build_column_profiles, safe_scalar

MAX_SHEETS = 50
MAX_SCAN_ROWS = 2_000
MAX_SCAN_COLUMNS = 128
MAX_PREVIEW_ROWS = 25
MAX_PREVIEW_COLUMNS = 25
MAX_CELL_CHARACTERS = 256
MAX_REGIONS = 50
MAX_MERGED_CELLS = 100
MAX_NAMED_RANGES = 100

LIMITS = InspectionLimits(
    max_sheets=MAX_SHEETS,
    max_scan_rows=MAX_SCAN_ROWS,
    max_scan_columns=MAX_SCAN_COLUMNS,
    max_preview_rows=MAX_PREVIEW_ROWS,
    max_preview_columns=MAX_PREVIEW_COLUMNS,
    max_cell_characters=MAX_CELL_CHARACTERS,
)


def inspect_workbook(
    content: bytes,
    extension: str,
    upload_id: uuid.UUID,
) -> WorkbookInspection:
    try:
        if extension == ".xlsx":
            return _inspect_xlsx(content, upload_id)
        if extension == ".xls":
            return _inspect_xls(content, upload_id)
        if extension == ".csv":
            return _inspect_csv(content, upload_id)
    except DataPipelineError:
        raise
    except Exception as exc:
        raise DataPipelineError(
            "WORKBOOK_INSPECTION_FAILED",
            "The workbook could not be inspected safely.",
        ) from exc
    raise DataPipelineError("UNSUPPORTED_FILE_TYPE", "The file type is not supported.")


def _inspect_xlsx(content: bytes, upload_id: uuid.UUID) -> WorkbookInspection:
    workbook = openpyxl.load_workbook(
        io.BytesIO(content),
        read_only=False,
        data_only=False,
        keep_links=False,
    )
    warnings: list[str] = []
    if len(workbook.worksheets) > MAX_SHEETS:
        warnings.append("SHEET_LIMIT_REACHED")

    sheets = [_inspect_openpyxl_sheet(worksheet) for worksheet in workbook.worksheets[:MAX_SHEETS]]
    named_ranges = _openpyxl_named_ranges(workbook)
    if len(list(workbook.defined_names.values())) > MAX_NAMED_RANGES:
        warnings.append("NAMED_RANGE_LIMIT_REACHED")
    workbook.close()
    return WorkbookInspection(
        upload_id=upload_id,
        file_type="xlsx",
        sheets=sheets,
        named_ranges=named_ranges,
        limits=LIMITS,
        warnings=warnings,
    )


def _inspect_openpyxl_sheet(worksheet: object) -> SheetInspection:
    sheet = worksheet
    max_row = min(int(sheet.max_row or 0), MAX_SCAN_ROWS)  # type: ignore[attr-defined]
    max_column = min(int(sheet.max_column or 0), MAX_SCAN_COLUMNS)  # type: ignore[attr-defined]
    warnings: list[str] = []
    if int(sheet.max_row or 0) > MAX_SCAN_ROWS:  # type: ignore[attr-defined]
        warnings.append("ROW_SCAN_LIMIT_REACHED")
    if int(sheet.max_column or 0) > MAX_SCAN_COLUMNS:  # type: ignore[attr-defined]
        warnings.append("COLUMN_SCAN_LIMIT_REACHED")

    rows = [
        [cell.value for cell in row]
        for row in sheet.iter_rows(  # type: ignore[attr-defined]
            min_row=1,
            max_row=max(1, max_row),
            min_col=1,
            max_col=max(1, max_column),
        )
    ]
    tables: list[TableInspection] = []
    for table in list(sheet.tables.values())[:MAX_REGIONS]:  # type: ignore[attr-defined]
        bounds = range_boundaries(table.ref)
        if any(value is None for value in bounds):
            continue
        min_col, min_row, max_col, max_row_for_table = cast(
            tuple[int, int, int, int],
            bounds,
        )
        tables.append(
            TableInspection(
                name=table.displayName,
                range=table.ref,
                header_row=min_row,
                row_count=max(0, max_row_for_table - min_row),
                column_count=max_col - min_col + 1,
            )
        )
    if len(sheet.tables) > MAX_REGIONS:  # type: ignore[attr-defined]
        warnings.append("TABLE_LIMIT_REACHED")

    merged_cells = [
        str(cell_range)
        for cell_range in list(sheet.merged_cells.ranges)[:MAX_MERGED_CELLS]  # type: ignore[attr-defined]
    ]
    if len(sheet.merged_cells.ranges) > MAX_MERGED_CELLS:  # type: ignore[attr-defined]
        warnings.append("MERGED_CELL_LIMIT_REACHED")

    visibility = _visibility(str(sheet.sheet_state))  # type: ignore[attr-defined]
    return SheetInspection(
        name=str(sheet.title),  # type: ignore[attr-defined]
        visibility=visibility,
        visible=visibility == "visible",
        tables=tables,
        regions=_build_regions(rows),
        merged_cells=merged_cells,
        warnings=warnings,
    )


def _openpyxl_named_ranges(workbook: object) -> list[NamedRangeInspection]:
    results: list[NamedRangeInspection] = []
    for defined_name in list(workbook.defined_names.values())[:MAX_NAMED_RANGES]:  # type: ignore[attr-defined]
        if getattr(defined_name, "is_reserved", None):
            continue
        destinations: list[str] = []
        try:
            destinations = [
                f"{sheet_name}!{reference}" for sheet_name, reference in defined_name.destinations
            ]
        except (AttributeError, TypeError, ValueError):
            continue
        if destinations:
            results.append(
                NamedRangeInspection(name=str(defined_name.name), destinations=destinations[:50])
            )
    return results


def _inspect_xls(content: bytes, upload_id: uuid.UUID) -> WorkbookInspection:
    workbook = xlrd.open_workbook(file_contents=content, on_demand=True)
    warnings = ["LEGACY_EXCEL_TABLE_METADATA_UNAVAILABLE"]
    if workbook.nsheets > MAX_SHEETS:
        warnings.append("SHEET_LIMIT_REACHED")

    sheets: list[SheetInspection] = []
    for sheet_index in range(min(workbook.nsheets, MAX_SHEETS)):
        sheet = workbook.sheet_by_index(sheet_index)
        max_row = min(sheet.nrows, MAX_SCAN_ROWS)
        max_column = min(sheet.ncols, MAX_SCAN_COLUMNS)
        sheet_warnings: list[str] = []
        if sheet.nrows > MAX_SCAN_ROWS:
            sheet_warnings.append("ROW_SCAN_LIMIT_REACHED")
        if sheet.ncols > MAX_SCAN_COLUMNS:
            sheet_warnings.append("COLUMN_SCAN_LIMIT_REACHED")
        rows = [
            [
                _xls_value(sheet, row_index, column_index, workbook.datemode)
                for column_index in range(max_column)
            ]
            for row_index in range(max_row)
        ]
        merged_cells = [
            _range_reference(row_low + 1, column_low + 1, row_high, column_high)
            for row_low, row_high, column_low, column_high in sheet.merged_cells[:MAX_MERGED_CELLS]
        ]
        if len(sheet.merged_cells) > MAX_MERGED_CELLS:
            sheet_warnings.append("MERGED_CELL_LIMIT_REACHED")
        visibility = _legacy_visibility(int(getattr(sheet, "visibility", 0)))
        sheets.append(
            SheetInspection(
                name=sheet.name,
                visibility=visibility,
                visible=visibility == "visible",
                tables=[],
                regions=_build_regions(rows),
                merged_cells=merged_cells,
                warnings=sheet_warnings,
            )
        )

    named_ranges: list[NamedRangeInspection] = []
    for name in getattr(workbook, "name_obj_list", [])[:MAX_NAMED_RANGES]:
        try:
            sheet, row_low, row_high, column_low, column_high = name.area2d(clipped=True)
        except (AttributeError, TypeError, ValueError):
            continue
        named_ranges.append(
            NamedRangeInspection(
                name=str(name.name),
                destinations=[
                    f"{sheet.name}!"
                    f"{_range_reference(row_low + 1, column_low + 1, row_high, column_high)}"
                ],
            )
        )
    workbook.release_resources()
    return WorkbookInspection(
        upload_id=upload_id,
        file_type="xls",
        sheets=sheets,
        named_ranges=named_ranges,
        limits=LIMITS,
        warnings=warnings,
    )


def _xls_value(sheet: object, row: int, column: int, datemode: int) -> object | None:
    cell = sheet.cell(row, column)  # type: ignore[attr-defined]
    if cell.ctype in {xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK}:
        return None
    if cell.ctype == xlrd.XL_CELL_DATE:
        return xlrd.xldate_as_datetime(cell.value, cast(Literal[0, 1], datemode))
    if cell.ctype == xlrd.XL_CELL_BOOLEAN:
        return bool(cell.value)
    if cell.ctype == xlrd.XL_CELL_NUMBER and float(cell.value).is_integer():
        return int(cell.value)
    return cell.value


def _inspect_csv(content: bytes, upload_id: uuid.UUID) -> WorkbookInspection:
    text = _decode_csv(content)
    sample = text[:65_536]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",\t;|")
    except csv.Error:
        dialect = csv.excel

    reader = csv.reader(io.StringIO(text, newline=""), dialect)
    rows: list[list[object | None]] = []
    warnings: list[str] = []
    for index, row in enumerate(reader):
        if index >= MAX_SCAN_ROWS:
            warnings.append("ROW_SCAN_LIMIT_REACHED")
            break
        if len(row) > MAX_SCAN_COLUMNS and "COLUMN_SCAN_LIMIT_REACHED" not in warnings:
            warnings.append("COLUMN_SCAN_LIMIT_REACHED")
        rows.append([value for value in row[:MAX_SCAN_COLUMNS]])

    return WorkbookInspection(
        upload_id=upload_id,
        file_type="csv",
        sheets=[
            SheetInspection(
                name="CSV",
                visibility="visible",
                visible=True,
                tables=[],
                regions=_build_regions(rows),
                merged_cells=[],
                warnings=warnings,
            )
        ],
        named_ranges=[],
        limits=LIMITS,
        warnings=[],
    )


def _decode_csv(content: bytes) -> str:
    try:
        return content.decode("utf-8-sig")
    except UnicodeDecodeError:
        return content.decode("cp1252")


def _build_regions(rows: list[list[object | None]]) -> list[RegionInspection]:
    populated = {
        (row_index, column_index)
        for row_index, row in enumerate(rows)
        for column_index, value in enumerate(row)
        if not _is_blank(value)
    }
    regions: list[RegionInspection] = []
    while populated and len(regions) < MAX_REGIONS:
        start = min(populated)
        queue = deque([start])
        populated.remove(start)
        component = [start]
        while queue:
            row, column = queue.popleft()
            for neighbor in (
                (row - 1, column),
                (row + 1, column),
                (row, column - 1),
                (row, column + 1),
            ):
                if neighbor in populated:
                    populated.remove(neighbor)
                    queue.append(neighbor)
                    component.append(neighbor)

        min_row = min(point[0] for point in component)
        max_row = max(point[0] for point in component)
        min_column = min(point[1] for point in component)
        max_column = max(point[1] for point in component)
        region_rows = [
            [
                rows[row_index][column_index] if column_index < len(rows[row_index]) else None
                for column_index in range(min_column, max_column + 1)
            ]
            for row_index in range(min_row, max_row + 1)
        ]
        header_offset = _probable_header_offset(region_rows)
        header_row = min_row + header_offset + 1 if header_offset is not None else None
        preview_row_count = min(len(region_rows), MAX_PREVIEW_ROWS)
        preview_column_count = min(max_column - min_column + 1, MAX_PREVIEW_COLUMNS)
        preview_rows = [
            [safe_scalar(value) for value in row[:preview_column_count]]
            for row in region_rows[:preview_row_count]
        ]
        regions.append(
            RegionInspection(
                range=_range_reference(
                    min_row + 1,
                    min_column + 1,
                    max_row + 1,
                    max_column + 1,
                ),
                header_row=header_row,
                row_count=max_row - min_row + 1,
                column_count=max_column - min_column + 1,
                preview=PreviewInspection(
                    range=_range_reference(
                        min_row + 1,
                        min_column + 1,
                        min_row + preview_row_count,
                        min_column + preview_column_count,
                    ),
                    rows=preview_rows,
                    truncated_rows=len(region_rows) > MAX_PREVIEW_ROWS,
                    truncated_columns=(max_column - min_column + 1) > MAX_PREVIEW_COLUMNS,
                ),
                columns=build_column_profiles(
                    region_rows,
                    min_column=min_column + 1,
                    max_column=max_column + 1,
                    header_row_offset=header_offset,
                ),
            )
        )
    return sorted(
        regions, key=lambda region: (-region.row_count * region.column_count, region.range)
    )


def _probable_header_offset(rows: list[list[object | None]]) -> int | None:
    candidates = min(10, len(rows))
    if candidates == 0:
        return None
    best_index: int | None = None
    best_score = -1.0
    for index in range(candidates):
        values = [value for value in rows[index] if not _is_blank(value)]
        if not values:
            continue
        text_count = sum(isinstance(value, str) for value in values)
        uniqueness = len({str(value) for value in values}) / len(values)
        score = (text_count / len(values)) * 2 + uniqueness
        if index + 1 < len(rows):
            next_values = [value for value in rows[index + 1] if not _is_blank(value)]
            if next_values and any(not isinstance(value, str) for value in next_values):
                score += 1
        if score > best_score:
            best_score = score
            best_index = index
    return best_index


def _range_reference(
    min_row: int,
    min_column: int,
    max_row: int,
    max_column: int,
) -> str:
    return f"{get_column_letter(min_column)}{min_row}:{get_column_letter(max_column)}{max_row}"


def _visibility(value: str) -> Literal["visible", "hidden", "veryHidden"]:
    if value == "hidden":
        return "hidden"
    if value == "veryHidden":
        return "veryHidden"
    return "visible"


def _legacy_visibility(value: int) -> Literal["visible", "hidden", "veryHidden"]:
    if value == 1:
        return "hidden"
    if value == 2:
        return "veryHidden"
    return "visible"


def _is_blank(value: object | None) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())
