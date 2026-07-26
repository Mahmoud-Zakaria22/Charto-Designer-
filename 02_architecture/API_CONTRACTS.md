# API Contracts

## Contract principles

- JSON responses use stable versioned schemas.
- Files upload separately from metadata.
- Long-running actions return a job ID.
- Every resource includes workspace/project ownership.
- Both frontend and backend validate inputs.

## Core endpoints

### Projects

- `POST /v1/projects`
- `GET /v1/projects`
- `GET /v1/projects/{project_id}`
- `PATCH /v1/projects/{project_id}`
- `DELETE /v1/projects/{project_id}`

### Brand Packs

- `POST /v1/projects/{project_id}/brand-packs`
- `GET /v1/projects/{project_id}/brand-packs`
- `PATCH /v1/brand-packs/{brand_pack_id}`

### Data intake

- `POST /v1/projects/{project_id}/uploads`
- `POST /v1/uploads/{upload_id}/inspect`
- `GET /v1/uploads/{upload_id}/workbook`
- `POST /v1/uploads/{upload_id}/profile`
- `POST /v1/uploads/{upload_id}/normalize`
- `POST /v1/datasets/{dataset_id}/cleaning-runs`
- `POST /v1/cleaning-runs/{run_id}/approve`

### Charts

- `POST /v1/datasets/{dataset_id}/recommendations`
- `POST /v1/projects/{project_id}/charts`
- `PATCH /v1/charts/{chart_id}`
- `POST /v1/charts/{chart_id}/versions`
- `POST /v1/charts/{chart_id}/render`

### Insights

- `POST /v1/charts/{chart_id}/insights`
- `GET /v1/insight-jobs/{job_id}`

### Templates/presentations

- `GET /v1/templates`
- `POST /v1/projects/{project_id}/presentations`
- `PATCH /v1/presentations/{document_id}`
- `POST /v1/presentations/{document_id}/exports`

## Shared chart specification

```json
{
  "version": 1,
  "chartType": "bar",
  "datasetVersionId": "uuid",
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
    "showGrid": false
  },
  "content": {
    "title": "Revenue by Month",
    "subtitle": "",
    "insight": ""
  }
}
```

`datasetVersionId` binds the chart to an immutable, normalized Phase 8 dataset
version. A chart specification never points at a raw upload or implicitly runs
cleansing.

The chart specification is independent from Chart.js or Plotly. Adapters
translate it into engine-specific options. The canonical schema, runtime
validators, fixtures, and versioning rules are documented in
`docs/chart-specification/SHARED_CHART_SPECIFICATION.md`.
