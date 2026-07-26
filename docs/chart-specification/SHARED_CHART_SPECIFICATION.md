# Shared Chart Specification

## Phase 9 boundary

Phase 9 establishes the declarative contract shared by the Next.js/TypeScript
and FastAPI/Python runtimes. It does not render a chart, recommend a chart,
persist chart records, create editor state, or expose a new endpoint.

The canonical TypeScript validator lives in `@charto/contracts`. The Pydantic
mirror lives in `app.chart_rendering.chart_specification`. Both runtimes run
the same JSON fixtures from
`packages/contracts/fixtures/chart-specification.json`.

## Version 1

```json
{
  "version": 1,
  "chartType": "bar",
  "datasetVersionId": "550e8400-e29b-41d4-a716-446655440000",
  "encoding": {
    "x": { "field": "month", "type": "category" },
    "y": [{ "field": "revenue", "type": "number" }],
    "series": null
  },
  "style": {
    "preset": "executive",
    "palette": ["#014b63", "#087f86", "#2ed0bf", "#ffcb1e", "#cc2f67"],
    "showLegend": false,
    "showLabels": true,
    "showGrid": false,
    "lockBrandColors": true
  },
  "content": {
    "title": "Revenue by Month",
    "subtitle": "",
    "insight": ""
  }
}
```

`version` is the chart-specification schema version. It is not a saved-chart
revision number. Runtime validators reject unknown versions so an explicit
migration can be introduced before a future schema is consumed.

`datasetVersionId` is required and replaces the early planning example's
mutable `datasetId`. It identifies an immutable, approved, normalized Phase 8
Parquet version. Raw uploads, workbook selections, cleaning rules, and cleaning
decisions are not chart-specification inputs.

## Contract fields

### Chart type

`chartType` is one of the 65 stable identifiers audited in Phase 0. Keeping
those product identifiers in the shared contract prevents a browser or Python
adapter from renaming saved work. Inclusion in the contract is not a claim
that an adapter already renders the type. Each later adapter must publish its
own supported subset and fallback behavior.

### Encoding

- `x` is one field encoded as `category`, `number`, or `temporal`.
- `y` contains one to sixteen distinct field encodings.
- `series` is either another distinct field encoding or `null`.

Every field name must match the normalized dataset-version storage name.
`validateChartDatasetBindings` and
`validate_chart_dataset_bindings` report ordered `UNKNOWN_FIELD` and
`INCOMPATIBLE_FIELD_TYPE` issues against the Phase 8 schema. Numeric encodings
accept normalized `integer` and `number` fields. Temporal encodings currently
accept Phase 8's safe text representation. Category encodings accept any
normalized scalar type.

The contract does not include chart-ready values. Authorized adapters must
resolve the referenced version and project only the encoded fields through a
bounded safe-data boundary.

### Style and Brand Pack inheritance

Style properties are chart-level overrides:

- preset;
- palette;
- brand-color lock;
- legend, labels, and grid visibility.

An empty style object means “inherit the current Brand Pack defaults when this
chart is created.” `resolveChartStyle` clones the Brand Pack defaults, applies
only explicit chart overrides, and clones the palette. Phase 5's
`resolveChartBrandDefaults` now delegates to that shared resolver, so neither
the saved Brand Pack nor its palette array is mutated.

The preset registry contains all nine audited prototype presets plus the
approved Phase 5 `bold` and `minimal` Brand Pack values. Phase 10 owns visual
adapter behavior for those identifiers.

### Content

Content includes a required title and bounded subtitle/insight strings. It is
plain declarative text. Executable expressions and renderer callbacks are not
part of the schema.

## Strictness and safety

Both validators reject:

- unknown top-level or nested properties;
- unknown chart types and presets;
- schema versions other than `1`;
- missing or malformed dataset-version UUIDs;
- empty measure encodings;
- duplicate field bindings;
- malformed palette colors;
- control characters in field names or content.

Consequently raw Chart.js `options`, Plotly figures, Python code, callbacks,
plugins, data arrays, raw workbook values, and cleaning instructions cannot be
stored inside version 1.

## Shared contract fixtures

The shared JSON fixture contains:

- structurally valid specifications and dataset schemas;
- structurally invalid specifications;
- structurally valid specifications with dataset-binding errors.

The TypeScript and Python tests consume this same file. This provides a
cross-runtime compatibility gate for every contract change. A future schema
version must add migration fixtures and preserve version 1 parsing before it
is approved.

## Phase 10 and Phase 11 handoff

Phase 10 may implement a Chart.js adapter only after this contract is approved.
It must consume `ChartSpecification`, declare its supported chart identifiers,
and translate declarative fields into Chart.js configuration internally. Raw
Chart.js options must never leak back into the saved specification.

Phase 11 may return ranked recommendation candidates using these chart type and
encoding identifiers. It must consume authorized normalized dataset-version
schema/data and must not redefine the chart specification.

Neither phase may parse raw uploads, rerun cleansing implicitly, or mutate a
dataset version.

## Validation

```powershell
pnpm --filter @charto/contracts test
pnpm --filter @charto/chart-core test
python -m pytest services/python-api/tests/test_chart_specification.py -q
python -m mypy services/python-api/app
pnpm check
python scripts/validate_plan.py
```
