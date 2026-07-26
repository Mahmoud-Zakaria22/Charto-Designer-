from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from app.data_pipeline.cleaning import (
    RULES_VERSION,
    analyze_table,
    apply_approved_findings,
)
from app.data_pipeline.extraction import ExtractedRow, ExtractedTable

FIXTURE_DIRECTORY = Path(__file__).parent / "fixtures" / "cleaning"


def test_golden_cleaning_fixture_is_deterministic_and_complete() -> None:
    table = _load_table()
    expected = json.loads(
        (FIXTURE_DIRECTORY / "all_rules_expected.json").read_text(encoding="utf-8")
    )

    first = analyze_table(table)
    second = analyze_table(table)

    assert first == second
    assert first.input_sha256 == second.input_sha256
    assert len(first.input_sha256) == 64
    assert RULES_VERSION == expected["rulesVersion"]
    assert len(first.findings) == expected["findingCount"]
    assert Counter(finding.rule for finding in first.findings) == expected["ruleCounts"]
    assert [finding.id for finding in first.findings] == [finding.id for finding in second.findings]
    assert all(finding.explanation for finding in first.findings)
    assert all(finding.suggested_action for finding in first.findings)
    assert any(finding.destructive for finding in first.findings)


def test_approved_findings_apply_without_mutating_extracted_source() -> None:
    table = _load_table()
    analysis = analyze_table(table)
    original_headers = table.headers
    original_rows = table.rows

    approved = {finding.id for finding in analysis.findings if finding.actionable}
    cleaned = apply_approved_findings(table, list(analysis.findings), approved)

    assert table.headers == original_headers
    assert table.rows == original_rows
    assert len(cleaned.headers) == 12
    assert cleaned.headers[:2] == ("Name", "Name_2")
    assert [row.row_number for row in cleaned.rows] == [2, 3]
    assert cleaned.rows[0].values[0] == "Alice"
    assert cleaned.rows[0].values[2] == 1200
    assert cleaned.rows[0].values[3] == 0.25
    assert cleaned.rows[0].values[6] is None


def _load_table() -> ExtractedTable:
    source = json.loads((FIXTURE_DIRECTORY / "all_rules.json").read_text(encoding="utf-8"))
    return ExtractedTable(
        sheet=source["sheet"],
        source_range=source["sourceRange"],
        min_column=source["minColumn"],
        headers=tuple(source["headers"]),
        header_row=source["headerRow"],
        rows=tuple(
            ExtractedRow(
                row_number=row["rowNumber"],
                values=tuple(row["values"]),
            )
            for row in source["rows"]
        ),
        merged_cells=tuple(source["mergedCells"]),
    )
