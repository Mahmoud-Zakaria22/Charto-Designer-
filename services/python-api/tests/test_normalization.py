from __future__ import annotations

import io

import pyarrow.parquet as parquet

from app.data_pipeline.extraction import ExtractedRow, ExtractedTable
from app.data_pipeline.normalization import normalize_to_parquet, read_parquet_preview


def test_normalized_dataset_is_parquet_and_reopens_with_safe_preview() -> None:
    source = ExtractedTable(
        sheet="CSV",
        source_range="A1:D3",
        min_column=1,
        headers=("Category", "Value", "Value", None),
        header_row=1,
        rows=(
            ExtractedRow(2, ("North", 120, 0.5, True)),
            ExtractedRow(3, ("South", 90, None, False)),
        ),
        merged_cells=(),
    )

    normalized = normalize_to_parquet(source)
    reopened = parquet.read_table(io.BytesIO(normalized.parquet_content))

    assert normalized.row_count == 2
    assert len(normalized.parquet_sha256) == 64
    assert reopened.column_names == ["Category", "Value", "Value_2", "Column 4"]
    assert [column.inferred_type for column in normalized.schema] == [
        "text",
        "integer",
        "number",
        "boolean",
    ]
    assert read_parquet_preview(normalized.parquet_content) == [
        ["North", 120, 0.5, True],
        ["South", 90, None, False],
    ]
