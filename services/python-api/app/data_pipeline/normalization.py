from __future__ import annotations

import hashlib
import io
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Literal, cast

import pyarrow as pa
import pyarrow.parquet as parquet

from app.data_pipeline.contracts import JsonScalar
from app.data_pipeline.dataset_contracts import DatasetColumnSchema
from app.data_pipeline.extraction import ExtractedTable
from app.data_pipeline.profiling import safe_scalar

MAX_VERSION_PREVIEW_ROWS = 25
MAX_VERSION_PREVIEW_COLUMNS = 25


@dataclass(frozen=True)
class NormalizedDataset:
    parquet_content: bytes
    parquet_sha256: str
    schema: tuple[DatasetColumnSchema, ...]
    row_count: int
    preview: tuple[tuple[JsonScalar, ...], ...]


def normalize_to_parquet(table: ExtractedTable) -> NormalizedDataset:
    names = _storage_names(table)
    arrays: list[pa.Array] = []
    schemas: list[DatasetColumnSchema] = []
    normalized_columns: list[list[object | None]] = []

    for relative_column, name in enumerate(names):
        source_name = _source_name(table, relative_column)
        source_values = [
            row.values[relative_column] if relative_column < len(row.values) else None
            for row in table.rows
        ]
        inferred_type, values, arrow_type = _normalize_column(source_values)
        arrays.append(pa.array(values, type=arrow_type))
        normalized_columns.append(values)
        schemas.append(
            DatasetColumnSchema(
                name=name,
                source_name=source_name,
                inferred_type=inferred_type,
                nullable=any(value is None for value in values),
            )
        )

    arrow_table = pa.Table.from_arrays(arrays, names=names)
    target = io.BytesIO()
    parquet.write_table(
        arrow_table,
        target,
        compression="zstd",
        version="2.6",
        write_statistics=True,
    )
    content = target.getvalue()
    preview = tuple(
        tuple(
            safe_scalar(normalized_columns[column][row])
            for column in range(min(len(normalized_columns), MAX_VERSION_PREVIEW_COLUMNS))
        )
        for row in range(min(len(table.rows), MAX_VERSION_PREVIEW_ROWS))
    )
    return NormalizedDataset(
        parquet_content=content,
        parquet_sha256=hashlib.sha256(content).hexdigest(),
        schema=tuple(schemas),
        row_count=len(table.rows),
        preview=preview,
    )


def read_parquet_preview(content: bytes) -> list[list[JsonScalar]]:
    table = parquet.read_table(
        io.BytesIO(content),
        columns=None,
    ).slice(0, MAX_VERSION_PREVIEW_ROWS)
    columns = table.column_names[:MAX_VERSION_PREVIEW_COLUMNS]
    if len(columns) < len(table.column_names):
        table = table.select(columns)
    rows = table.to_pylist()
    return [[safe_scalar(row.get(column)) for column in columns] for row in rows]


def _storage_names(table: ExtractedTable) -> list[str]:
    names: list[str] = []
    counts: dict[str, int] = {}
    for relative_column in range(len(table.headers)):
        base = _source_name(table, relative_column)
        marker = base.casefold()
        count = counts.get(marker, 0) + 1
        counts[marker] = count
        names.append(base if count == 1 else f"{base}_{count}")
    return names


def _source_name(table: ExtractedTable, relative_column: int) -> str:
    value = table.headers[relative_column]
    if value is None or not str(value).strip():
        return f"Column {table.min_column + relative_column}"
    return str(value).strip()[:120]


def _normalize_column(
    values: list[object | None],
) -> tuple[
    Literal["boolean", "integer", "number", "text"],
    list[object | None],
    pa.DataType,
]:
    nonblank = [value for value in values if not _is_blank(value)]
    if nonblank and all(isinstance(value, bool) for value in nonblank):
        return (
            "boolean",
            [None if _is_blank(value) else bool(value) for value in values],
            pa.bool_(),
        )
    if nonblank and all(
        isinstance(value, int) and not isinstance(value, bool) for value in nonblank
    ):
        return (
            "integer",
            [None if _is_blank(value) else int(cast(int, value)) for value in values],
            pa.int64(),
        )
    if nonblank and all(
        isinstance(value, (int, float, Decimal)) and not isinstance(value, bool)
        for value in nonblank
    ):
        return (
            "number",
            [
                None if _is_blank(value) else float(cast(int | float | Decimal, value))
                for value in values
            ],
            pa.float64(),
        )
    return (
        "text",
        [None if _is_blank(value) else _text_value(value) for value in values],
        pa.string(),
    )


def _text_value(value: object) -> str:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value)


def _is_blank(value: object | None) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())
