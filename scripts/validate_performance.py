#!/usr/bin/env python3
"""Run stable release performance budgets without external services."""

from __future__ import annotations

import sys
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "services" / "python-api"))

from app.data_pipeline.inspection import (
    MAX_PREVIEW_COLUMNS,
    MAX_PREVIEW_ROWS,
)
from app.insights.contracts import InsightRequest
from app.insights.engine import generate_insights


def main() -> None:
    rows = [
        {
            "period": f"P{index}",
            "revenue": float((index % 100) + index / 10),
            "cost": float(index % 80),
        }
        for index in range(20_000)
    ]
    started = time.perf_counter()
    result = generate_insights(
        InsightRequest(
            category_field="period",
            dataset_version_id=uuid.UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
            driver_fields=["cost"],
            rows=rows,
            value_field="revenue",
        )
    )
    elapsed = time.perf_counter() - started
    if elapsed > 3:
        raise SystemExit(f"Insight budget exceeded: {elapsed:.3f}s > 3.000s")
    if not result.insights:
        raise SystemExit("Insight benchmark produced no result.")
    if MAX_PREVIEW_ROWS > 100 or MAX_PREVIEW_COLUMNS > 50:
        raise SystemExit("Preview bounds exceed the release budget.")
    print(
        "Performance budgets passed: "
        f"20,000-row insight={elapsed:.3f}s, "
        f"preview={MAX_PREVIEW_ROWS}x{MAX_PREVIEW_COLUMNS}."
    )


if __name__ == "__main__":
    main()
