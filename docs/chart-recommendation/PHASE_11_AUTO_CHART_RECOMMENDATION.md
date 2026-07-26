# Phase 11 — Auto Chart Recommendation

## Outcome

Phase 11 consolidates the prototype's conflicting chart recommenders into one
deterministic Python service. It profiles an immutable normalized dataset
version and returns at most five ranked chart recommendations with stable
scores, readable reasons, and data-quality warnings.

The implementation is pure and local:

- no AI or network provider is used;
- no upload, workbook, CSV, or Excel parser is imported;
- no cleansing rule is rerun;
- no dataset version is mutated;
- no browser renderer or UI is imported;
- no recommendation is persisted.

## Input boundary

`NormalizedRecommendationDataset` accepts:

- an immutable `datasetVersionId`;
- the authoritative total row count;
- one to 256 normalized Phase 8 columns;
- at most 10,000 bounded normalized sample rows;
- an optional numeric `targetField`.

Every sampled row must contain exactly the declared normalized fields. Values
must match the Phase 8 inferred type, non-nullable columns cannot contain
`null`, the sample cannot exceed the authoritative row count, and unknown
properties are rejected. A filename, raw workbook value, engine option, or
cleaning instruction therefore cannot enter this contract.

Authorization remains the caller's responsibility. The recommendation module
must be called only after the trusted project boundary authorizes access to the
immutable dataset version and projects its normalized schema and bounded rows.
Phase 11 deliberately adds no endpoint or repository integration.

## Output contract

```json
{
  "datasetVersionId": "10000000-0000-4000-8000-000000000001",
  "rulesVersion": "1.0.0",
  "profile": {
    "rowCount": 6,
    "sampleSize": 6,
    "numericColumnCount": 1
  },
  "recommendations": [
    {
      "chartType": "line",
      "score": 0.98,
      "reason": "period is a temporal field with one continuous measure, so a line chart shows the trend clearly.",
      "warnings": []
    }
  ]
}
```

`chartType` is the approved Phase 9 `ChartType` enum. Phase 11 does not define
a second chart registry or embed Chart.js/Plotly configuration. Scores are
bounded to zero through one, rounded to four decimals, sorted descending, and
tie-broken by the stable chart identifier.

`rulesVersion` identifies deterministic recommendation behavior. A future
rule change that alters approved fixture output must update this version and
receive a new fixture approval.

## Deterministic feature profile

| Planned feature              | Profile evidence                                    |
| ---------------------------- | --------------------------------------------------- |
| Row count                    | authoritative `rowCount` plus bounded `sampleSize`  |
| Numeric column count         | `numericColumnCount` and ordered `numericColumns`   |
| Categorical cardinality      | per-field `categoryCardinality`                     |
| Date field detection         | ordered `temporalColumns` from normalized text      |
| Ordered categories           | temporal and known ordinal `orderedCategoryColumns` |
| Positive and negative values | `hasPositiveValues` / `hasNegativeValues`           |
| Target field                 | explicit or name-inferred numeric `targetFields`    |
| Percentage field             | name/range-validated `percentageFields`             |
| Distribution suitability     | sample/uniqueness-qualified `distributionFields`    |
| Correlation suitability      | paired observations and Pearson coefficient         |
| Part-to-whole suitability    | positive two-to-eight-category field pairs          |
| Multi-series suitability     | category plus at least two numeric measures         |

Temporal inference requires at least two nonblank values and recognizes ISO
dates, month names, quarters, and years. A name hint alone is insufficient.
Correlation requires at least eight paired observations and nonzero variance.
Distribution requires at least twelve values, eight distinct values, and a
minimum distinct-value ratio. These guards prevent convenient but unsuitable
charts from being emitted.

## Recommendation rules

| Detected structure                  | Primary recommendation       |
| ----------------------------------- | ---------------------------- |
| One measure over time               | `line`                       |
| Multiple measures over time         | `stackedArea`                |
| Explicit observed value and target  | `bulletKpi` or `varianceBar` |
| One to three observations           | `kpiTiles`                   |
| Positive and negative contributions | `waterfall`                  |
| Two paired numeric measures         | `scatter`                    |
| Two percentage measures by category | `stacked100`                 |
| Multiple measures by category       | `groupedBar`                 |
| Two to eight positive parts         | `doughnut`                   |
| Continuous numeric sample           | `histogram`                  |
| Eight or more categories            | `horizontalBar`              |
| Smaller categorical comparison      | `bar`                        |

Secondary candidates are added only when their own guards pass. Candidate
deduplication retains the highest score for each chart identifier.

Warnings identify bounded samples, material missingness, small samples, weak
correlation, percentage-denominator assumptions, marker-area assumptions, and
distribution interpretation limits. They never contain raw cell values.

## Renderer separation

Analytical suitability is independent of current browser adapter support. The
shared registry intentionally includes advanced types such as `histogram`,
`bulletKpi`, and `stackedArea`, while Phase 10 publishes a smaller Tier 1
adapter subset. Phase 12 must check renderer availability and present a
documented unavailable/fallback state; it must not rewrite Phase 11 scores or
silently substitute another chart.

## Phase 12 handoff

Phase 12 may consume this response to show ranked professional chart cards,
reasons, scores, and warnings. It must:

- use an already authorized normalized dataset version;
- preserve the returned order and explanation;
- make renderer availability explicit;
- create any chart through the approved shared specification;
- avoid copying recommendation rules into React.

Phase 12 must not modify recommendation rules, parse uploads, rerun cleansing,
persist saved charts, or start the manual builder.

## Validation

```powershell
python -m ruff format --check services/python-api/app/chart_recommendation services/python-api/tests/test_chart_recommendation.py
python -m ruff check services/python-api/app/chart_recommendation services/python-api/tests/test_chart_recommendation.py
python -m mypy services/python-api/app
python -m pytest services/python-api/tests/test_chart_recommendation.py -q
python -m pytest services/python-api/tests -q
pnpm check
python scripts/validate_plan.py
```
