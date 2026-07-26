# Charto Designer Python API

This package contains the FastAPI runtime foundation plus the approved Phase 6
data backend: project-authorized signed spreadsheet intake, immutable originals,
and bounded XLSX/XLS/CSV workbook inspection. Cleansing, normalization, chart,
insight, and export behavior remains reserved for later phases.

Run locally after installing the package:

```bash
python -m uvicorn app.main:app --app-dir services/python-api --reload
```

Health endpoints:

- `GET /health/live`
- `GET /health/ready`

Phase 6 data endpoints:

- `POST /v1/projects/{project_id}/uploads`
- `PUT /v1/uploads/{upload_id}/content?token=...`
- `POST /v1/uploads/{upload_id}/inspect`
- `GET /v1/uploads/{upload_id}/workbook`

See `docs/data-backend/PHASE_6_DATA_BACKEND.md` for the authorization boundary,
contracts, limits, configuration, and validation procedure.
