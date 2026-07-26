# Phase 11 Recommendation Fixture Approval

## Approval scope

`services/python-api/tests/fixtures/recommendations/major_patterns.json` is the
approved Phase 11 deterministic recommendation gate. Each case contains only
an immutable normalized dataset-version identifier, normalized schema, bounded
normalized rows, and an optional target field.

## Approved patterns

| Fixture                       | Approved top result | Explicitly excluded examples            |
| ----------------------------- | ------------------- | --------------------------------------- |
| Time series                   | `line`              | doughnut, scatter, histogram, waterfall |
| Many categories               | `horizontalBar`     | doughnut, line, scatter, waterfall      |
| Part to whole                 | `doughnut`          | line, scatter, waterfall                |
| Correlation                   | `scatter`           | doughnut, line, pie, waterfall          |
| Distribution                  | `histogram`         | doughnut, line, pie, scatter            |
| KPI with target               | `bulletKpi`         | doughnut, histogram, line, scatter      |
| Multi-series categories       | `groupedBar`        | doughnut, line, pie, waterfall          |
| Percentage composition        | `stacked100`        | doughnut, line, pie, waterfall          |
| Positive and negative drivers | `waterfall`         | doughnut, line, pie, scatter            |
| Insufficient text-only data   | no recommendation   | bar, doughnut, histogram, line, scatter |

## Required invariant checks

The fixture test verifies:

- repeated calls serialize to identical ordered JSON;
- the approved top chart is first;
- explicitly unsuitable charts are absent;
- scores are bounded and descending;
- identifiers are unique and members of the Phase 9 enum;
- every recommendation has a readable reason;
- all planned data-profile features are exercised;
- bounded-sample and missing-data warnings are deterministic;
- raw-style fields, unknown columns, type mismatches, invalid targets, and
  inconsistent row counts are rejected;
- an empty normalized dataset produces no chart.

## Approval

APPROVED for Phase 11 on 2026-07-26 by the Phase 11 orchestrator.

Any change to the approved top results, exclusion assertions, scoring order, or
reasoning rules requires a rules-version update, a deliberate fixture change,
and renewed approval before frontend integration.
