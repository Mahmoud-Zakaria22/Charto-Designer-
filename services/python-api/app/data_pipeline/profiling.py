from __future__ import annotations

import math
import re
from collections import Counter
from datetime import date, datetime
from decimal import Decimal
from typing import cast

from app.data_pipeline.contracts import ColumnInspection, InferredType, JsonScalar

INTEGER_PATTERN = re.compile(r"^[+-]?\d+$")
NUMBER_PATTERN = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$")
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%Y/%m/%d")
DATETIME_FORMATS = ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S")
MAX_TYPE_SAMPLES = 200
MAX_SAMPLE_VALUES = 5


def build_column_profiles(
    rows: list[list[object | None]],
    *,
    min_column: int,
    max_column: int,
    header_row_offset: int | None,
) -> list[ColumnInspection]:
    profiles: list[ColumnInspection] = []
    for absolute_column in range(min_column, max_column + 1):
        relative_column = absolute_column - min_column
        header_value = (
            _value_at(rows, header_row_offset, relative_column)
            if header_row_offset is not None
            else None
        )
        name = _column_name(header_value, absolute_column)
        data_start = (header_row_offset + 1) if header_row_offset is not None else 0
        values = [
            _value_at(rows, row_index, relative_column)
            for row_index in range(data_start, min(len(rows), data_start + MAX_TYPE_SAMPLES))
        ]
        profiles.append(
            ColumnInspection(
                index=absolute_column,
                name=name,
                inferred_type=infer_column_type(values),
                nullable=any(_is_blank(value) for value in values),
                sample_values=_sample_values(values),
            )
        )
    return profiles


def infer_column_type(values: list[object | None]) -> InferredType:
    nonblank = [value for value in values if not _is_blank(value)]
    if not nonblank:
        return "empty"

    kinds = Counter(_value_kind(value) for value in nonblank)
    if set(kinds) <= {"integer", "number"}:
        return "number" if "number" in kinds else "integer"
    if len(kinds) == 1:
        only_kind = next(iter(kinds))
        if only_kind in {
            "boolean",
            "integer",
            "number",
            "date",
            "datetime",
            "text",
        }:
            return cast(InferredType, only_kind)

    kind, count = kinds.most_common(1)[0]
    if count / len(nonblank) >= 0.8:
        if kind in {
            "boolean",
            "integer",
            "number",
            "date",
            "datetime",
            "text",
        }:
            return cast(InferredType, kind)
    return "mixed"


def safe_scalar(value: object | None) -> JsonScalar:
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return value if math.isfinite(value) else None
    if isinstance(value, Decimal):
        converted = float(value)
        return converted if math.isfinite(converted) else None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    text = str(value)
    return text[:256]


def _value_kind(value: object) -> str:
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, int):
        return "integer"
    if isinstance(value, (float, Decimal)):
        return "number"
    if isinstance(value, datetime):
        return "datetime"
    if isinstance(value, date):
        return "date"
    if isinstance(value, str):
        stripped = value.strip()
        lowered = stripped.lower()
        if lowered in {"true", "false"}:
            return "boolean"
        number_candidate = stripped.replace(",", "")
        if INTEGER_PATTERN.fullmatch(number_candidate):
            return "integer"
        if NUMBER_PATTERN.fullmatch(number_candidate):
            return "number"
        if any(_matches_datetime(stripped, fmt) for fmt in DATETIME_FORMATS):
            return "datetime"
        if any(_matches_datetime(stripped, fmt) for fmt in DATE_FORMATS):
            return "date"
    return "text"


def _matches_datetime(value: str, date_format: str) -> bool:
    try:
        datetime.strptime(value, date_format)
    except ValueError:
        return False
    return True


def _sample_values(values: list[object | None]) -> list[JsonScalar]:
    samples: list[JsonScalar] = []
    seen: set[str] = set()
    for value in values:
        if _is_blank(value):
            continue
        safe_value = safe_scalar(value)
        marker = repr(safe_value)
        if marker in seen:
            continue
        seen.add(marker)
        samples.append(safe_value)
        if len(samples) == MAX_SAMPLE_VALUES:
            break
    return samples


def _column_name(value: object | None, column_index: int) -> str:
    if _is_blank(value):
        return f"Column {column_index}"
    return str(safe_scalar(value))[:120]


def _value_at(
    rows: list[list[object | None]],
    row_index: int | None,
    column_index: int,
) -> object | None:
    if row_index is None or row_index < 0 or row_index >= len(rows):
        return None
    row = rows[row_index]
    return row[column_index] if column_index < len(row) else None


def _is_blank(value: object | None) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())
