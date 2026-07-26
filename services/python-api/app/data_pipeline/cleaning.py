from __future__ import annotations

import hashlib
import json
import re
import uuid
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal

from app.data_pipeline.dataset_contracts import (
    CleaningFinding,
    FindingAction,
    FindingSeverity,
)
from app.data_pipeline.errors import DataPipelineError
from app.data_pipeline.extraction import ExtractedRow, ExtractedTable
from app.data_pipeline.profiling import safe_scalar

RULES_VERSION = "2026.1"
FINDING_NAMESPACE = uuid.UUID("576c2cf6-f3f7-5a9c-a9f7-f9339ed35f15")
MAX_CLEANING_CELLS = 250_000

NUMBER_PATTERN = re.compile(r"^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$")
CURRENCY_PATTERN = re.compile(
    r"^(?P<prefix>[$€£¥])\s*(?P<number>[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)$"
)
PERCENT_PATTERN = re.compile(r"^(?P<number>[+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*%$")
DATE_FORMATS: tuple[tuple[str, str], ...] = (
    ("%Y-%m-%d", "iso"),
    ("%d/%m/%Y", "day_first"),
    ("%m/%d/%Y", "month_first"),
    ("%Y/%m/%d", "year_first"),
)
ERROR_VALUES = {
    "#DIV/0!",
    "#N/A",
    "#NAME?",
    "#NULL!",
    "#NUM!",
    "#REF!",
    "#VALUE!",
}


@dataclass(frozen=True)
class CleaningAnalysis:
    input_sha256: str
    findings: tuple[CleaningFinding, ...]


def analyze_table(table: ExtractedTable) -> CleaningAnalysis:
    if len(table.rows) * max(1, len(table.headers)) > MAX_CLEANING_CELLS:
        raise DataPipelineError(
            "DATASET_CLEANING_TOO_LARGE",
            "The selected dataset exceeds the synchronous cleaning limit.",
            413,
        )
    input_sha256 = table_input_sha256(table)
    findings: list[CleaningFinding] = []
    column_count = len(table.headers)

    for row in table.rows:
        if all(_is_blank(value) for value in row.values):
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="empty_row",
                    severity="warning",
                    row=row.row_number,
                    explanation="This row contains no values and can be removed.",
                    action="drop_row",
                    destructive=True,
                )
            )

    for relative_column in range(column_count):
        values = [_value_at(row.values, relative_column) for row in table.rows]
        if all(_is_blank(value) for value in values):
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="empty_column",
                    severity="warning",
                    column_index=table.min_column + relative_column,
                    column=_column_name(table, relative_column),
                    original_value=safe_scalar(table.headers[relative_column]),
                    explanation="This column contains no data values and can be removed.",
                    action="drop_column",
                    destructive=True,
                )
            )

    seen_rows: dict[str, int] = {}
    for row in table.rows:
        if all(_is_blank(value) for value in row.values):
            continue
        marker = _canonical_json([_canonical_value(value) for value in row.values])
        if marker in seen_rows:
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="duplicate_row",
                    severity="warning",
                    row=row.row_number,
                    original_value=f"Matches row {seen_rows[marker]}",
                    explanation="This row duplicates an earlier row exactly.",
                    action="drop_row",
                    destructive=True,
                )
            )
        else:
            seen_rows[marker] = row.row_number

    seen_headers: dict[str, int] = {}
    header_names = [_header_text(value) for value in table.headers]
    for relative_column, header in enumerate(header_names):
        if not header:
            continue
        marker = header.casefold()
        if marker in seen_headers:
            suffix = sum(
                1
                for candidate in header_names[: relative_column + 1]
                if candidate.casefold() == marker
            )
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="duplicate_header",
                    severity="error",
                    row=table.header_row,
                    column=header,
                    column_index=table.min_column + relative_column,
                    original_value=header,
                    suggested_value=f"{header}_{suffix}",
                    explanation="Column headers must be unique in a normalized dataset.",
                    action="rename_header",
                    destructive=False,
                )
            )
        else:
            seen_headers[marker] = relative_column

    for relative_column, header in enumerate(header_names):
        if header:
            continue
        absolute_column = table.min_column + relative_column
        findings.append(
            _finding(
                input_sha256,
                table,
                rule="missing_header",
                severity="error",
                row=table.header_row,
                column=f"Column {absolute_column}",
                column_index=absolute_column,
                original_value=safe_scalar(table.headers[relative_column]),
                suggested_value=f"Column {absolute_column}",
                explanation="This column has no readable header.",
                action="rename_header",
                destructive=False,
            )
        )

    for row, relative_column, value in _cells(table):
        if isinstance(value, str) and value != value.strip():
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="whitespace",
                    severity="info",
                    row=row.row_number,
                    column=_column_name(table, relative_column),
                    column_index=table.min_column + relative_column,
                    original_value=safe_scalar(value),
                    suggested_value=value.strip(),
                    explanation="Leading or trailing whitespace can be removed.",
                    action="trim_whitespace",
                    destructive=False,
                )
            )

    for row, relative_column, value in _cells(table):
        number = _numeric_text(value)
        if number is not None:
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="numeric_text",
                    severity="warning",
                    row=row.row_number,
                    column=_column_name(table, relative_column),
                    column_index=table.min_column + relative_column,
                    original_value=safe_scalar(value),
                    suggested_value=number,
                    explanation="This text value can be represented as a number.",
                    action="convert_number",
                    destructive=False,
                )
            )

    for relative_column in range(column_count):
        values = [_value_at(row.values, relative_column) for row in table.rows]
        has_percentage = any(_percentage(value) is not None for value in values)
        has_plain_numeric = any(
            isinstance(value, (int, float, Decimal)) and not isinstance(value, bool)
            for value in values
        ) or any(_numeric_text(value) is not None for value in values)
        if not (has_percentage and has_plain_numeric):
            continue
        for row in table.rows:
            value = _value_at(row.values, relative_column)
            percentage = _percentage(value)
            if percentage is None:
                continue
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="inconsistent_percentage",
                    severity="warning",
                    row=row.row_number,
                    column=_column_name(table, relative_column),
                    column_index=table.min_column + relative_column,
                    original_value=safe_scalar(value),
                    suggested_value=percentage,
                    explanation=(
                        "This column mixes percent-formatted text with plain numeric values."
                    ),
                    action="convert_percentage",
                    destructive=False,
                )
            )

    for relative_column in range(column_count):
        values = [_value_at(row.values, relative_column) for row in table.rows]
        parsed = [_parsed_date(value) for value in values]
        has_valid_date = any(result is not None for result in parsed)
        if has_valid_date:
            for row, value, result in zip(table.rows, values, parsed, strict=True):
                if isinstance(value, str) and result is None and _looks_like_date(value.strip()):
                    findings.append(
                        _finding(
                            input_sha256,
                            table,
                            rule="malformed_date",
                            severity="error",
                            row=row.row_number,
                            column=_column_name(table, relative_column),
                            column_index=table.min_column + relative_column,
                            original_value=safe_scalar(value),
                            suggested_value=None,
                            explanation="This date-like value is not a valid supported date.",
                            action="replace_with_null",
                            destructive=True,
                        )
                    )

        formats = {
            result[1]
            for value, result in zip(values, parsed, strict=True)
            if result is not None and isinstance(value, str)
        }
        if len(formats) <= 1:
            continue
        for row, value, result in zip(table.rows, values, parsed, strict=True):
            if result is None or not isinstance(value, str):
                continue
            normalized, _ = result
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="mixed_date_format",
                    severity="warning",
                    row=row.row_number,
                    column=_column_name(table, relative_column),
                    column_index=table.min_column + relative_column,
                    original_value=safe_scalar(value),
                    suggested_value=normalized,
                    explanation="This column uses more than one supported date format.",
                    action="convert_date",
                    destructive=False,
                )
            )

    for relative_column in range(column_count):
        values = [_value_at(row.values, relative_column) for row in table.rows]
        has_boolean = any(
            isinstance(value, bool)
            or (isinstance(value, str) and value.strip().casefold() in {"true", "false"})
            for value in values
        )
        if not has_boolean:
            continue
        for row, value in zip(table.rows, values, strict=True):
            boolean_value = _near_boolean(value)
            if boolean_value is None:
                continue
            findings.append(
                _finding(
                    input_sha256,
                    table,
                    rule="invalid_boolean",
                    severity="warning",
                    row=row.row_number,
                    column=_column_name(table, relative_column),
                    column_index=table.min_column + relative_column,
                    original_value=safe_scalar(value),
                    suggested_value=boolean_value,
                    explanation="This value is not a canonical true/false boolean.",
                    action="convert_boolean",
                    destructive=False,
                )
            )

    for row, relative_column, value in _cells(table):
        currency = _currency(value)
        if currency is None:
            continue
        findings.append(
            _finding(
                input_sha256,
                table,
                rule="currency_symbol",
                severity="warning",
                row=row.row_number,
                column=_column_name(table, relative_column),
                column_index=table.min_column + relative_column,
                original_value=safe_scalar(value),
                suggested_value=currency,
                explanation="The currency symbol can be removed to store a numeric value.",
                action="convert_number",
                destructive=False,
            )
        )

    for row, relative_column, value in _cells(table):
        if not _formula_or_error(value):
            continue
        findings.append(
            _finding(
                input_sha256,
                table,
                rule="formula_or_error",
                severity="error",
                row=row.row_number,
                column=_column_name(table, relative_column),
                column_index=table.min_column + relative_column,
                original_value=safe_scalar(value),
                suggested_value=None,
                explanation=(
                    "Formula and spreadsheet error cells are never executed and require review."
                ),
                action="replace_with_null",
                destructive=True,
            )
        )

    for merged_range in sorted(table.merged_cells):
        findings.append(
            _finding(
                input_sha256,
                table,
                rule="merged_cell",
                severity="warning",
                original_value=merged_range,
                explanation=(
                    "Merged cells can make row and column meaning ambiguous during normalization."
                ),
                action="review_only",
                destructive=False,
                actionable=False,
            )
        )

    return CleaningAnalysis(input_sha256=input_sha256, findings=tuple(findings))


def apply_approved_findings(
    table: ExtractedTable,
    findings: list[CleaningFinding],
    approved_ids: set[uuid.UUID],
) -> ExtractedTable:
    headers = list(table.headers)
    rows = {row.row_number: list(row.values) for row in table.rows}
    rows_to_drop: set[int] = set()
    columns_to_drop: set[int] = set()

    for finding in findings:
        if finding.id not in approved_ids:
            continue
        relative_column = (
            finding.column_index - table.min_column if finding.column_index is not None else None
        )
        if finding.suggested_action == "drop_row" and finding.row is not None:
            rows_to_drop.add(finding.row)
        elif finding.suggested_action == "drop_column" and relative_column is not None:
            columns_to_drop.add(relative_column)
        elif finding.suggested_action == "rename_header" and relative_column is not None:
            headers[relative_column] = finding.suggested_value
        elif (
            finding.row is not None
            and relative_column is not None
            and finding.row in rows
            and finding.suggested_action
            in {
                "trim_whitespace",
                "convert_number",
                "convert_percentage",
                "convert_date",
                "convert_boolean",
                "replace_with_null",
            }
        ):
            rows[finding.row][relative_column] = finding.suggested_value

    kept_columns = [index for index in range(len(headers)) if index not in columns_to_drop]
    return ExtractedTable(
        sheet=table.sheet,
        source_range=table.source_range,
        min_column=table.min_column,
        headers=tuple(headers[index] for index in kept_columns),
        header_row=table.header_row,
        rows=tuple(
            ExtractedRow(
                row_number=row_number,
                values=tuple(values[index] for index in kept_columns),
            )
            for row_number, values in rows.items()
            if row_number not in rows_to_drop
        ),
        merged_cells=table.merged_cells,
    )


def table_input_sha256(table: ExtractedTable) -> str:
    payload = {
        "sheet": table.sheet,
        "range": table.source_range,
        "minColumn": table.min_column,
        "headerRow": table.header_row,
        "headers": [_canonical_value(value) for value in table.headers],
        "rows": [
            {
                "row": row.row_number,
                "values": [_canonical_value(value) for value in row.values],
            }
            for row in table.rows
        ],
        "mergedCells": sorted(table.merged_cells),
        "rulesVersion": RULES_VERSION,
    }
    return hashlib.sha256(_canonical_json(payload).encode()).hexdigest()


def _finding(
    input_sha256: str,
    table: ExtractedTable,
    *,
    rule: str,
    severity: FindingSeverity,
    explanation: str,
    action: FindingAction,
    destructive: bool,
    row: int | None = None,
    column: str | None = None,
    column_index: int | None = None,
    original_value: object | None = None,
    suggested_value: object | None = None,
    actionable: bool = True,
) -> CleaningFinding:
    original = safe_scalar(original_value)
    suggested = safe_scalar(suggested_value)
    identity = _canonical_json(
        {
            "input": input_sha256,
            "rule": rule,
            "sheet": table.sheet,
            "row": row,
            "columnIndex": column_index,
            "original": original,
            "suggested": suggested,
            "action": action,
        }
    )
    return CleaningFinding(
        id=uuid.uuid5(FINDING_NAMESPACE, identity),
        rule=rule,  # type: ignore[arg-type]
        severity=severity,
        sheet=table.sheet,
        row=row,
        column=column,
        column_index=column_index,
        original_value=original,
        suggested_value=suggested,
        explanation=explanation,
        suggested_action=action,
        destructive=destructive,
        actionable=actionable,
    )


def _cells(
    table: ExtractedTable,
) -> list[tuple[ExtractedRow, int, object | None]]:
    return [
        (row, relative_column, _value_at(row.values, relative_column))
        for row in table.rows
        for relative_column in range(len(table.headers))
    ]


def _column_name(table: ExtractedTable, relative_column: int) -> str:
    header = _header_text(table.headers[relative_column])
    return header or f"Column {table.min_column + relative_column}"


def _header_text(value: object | None) -> str:
    return str(value).strip()[:120] if not _is_blank(value) else ""


def _value_at(values: tuple[object | None, ...], index: int) -> object | None:
    return values[index] if index < len(values) else None


def _is_blank(value: object | None) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())


def _numeric_text(value: object | None) -> int | float | None:
    if not isinstance(value, str):
        return None
    stripped = value.strip()
    if not NUMBER_PATTERN.fullmatch(stripped):
        return None
    normalized = stripped.replace(",", "")
    if "." not in normalized:
        return int(normalized)
    return float(normalized)


def _currency(value: object | None) -> int | float | None:
    if not isinstance(value, str):
        return None
    match = CURRENCY_PATTERN.fullmatch(value.strip())
    if not match:
        return None
    normalized = match.group("number").replace(",", "")
    return float(normalized) if "." in normalized else int(normalized)


def _percentage(value: object | None) -> float | None:
    if not isinstance(value, str):
        return None
    match = PERCENT_PATTERN.fullmatch(value.strip())
    return float(match.group("number")) / 100 if match else None


def _parsed_date(value: object | None) -> tuple[str, str] | None:
    if isinstance(value, datetime):
        return value.isoformat(), "native_datetime"
    if isinstance(value, date):
        return value.isoformat(), "native_date"
    if not isinstance(value, str):
        return None
    stripped = value.strip()
    for date_format, label in DATE_FORMATS:
        try:
            parsed = datetime.strptime(stripped, date_format)
        except ValueError:
            continue
        return parsed.date().isoformat(), label
    return None


def _looks_like_date(value: str) -> bool:
    return bool(re.fullmatch(r"\d{1,4}[-/]\d{1,2}[-/]\d{1,4}", value))


def _near_boolean(value: object | None) -> bool | None:
    if not isinstance(value, str):
        return None
    lowered = value.strip().casefold()
    if lowered in {"yes", "y"}:
        return True
    if lowered in {"no", "n"}:
        return False
    return None


def _formula_or_error(value: object | None) -> bool:
    if not isinstance(value, str):
        return False
    stripped = value.strip()
    return (
        stripped.startswith("=")
        or stripped.upper() in ERROR_VALUES
        or stripped.startswith("#ERROR_")
    )


def _canonical_value(value: object | None) -> object | None:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    return safe_scalar(value)


def _canonical_json(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
