# Charto Designer Python API

This package is the Phase 1 FastAPI runtime foundation. It contains health,
configuration and PostgreSQL connectivity infrastructure only. Spreadsheet,
chart, insight and export behavior belongs to later approved phases.

Run locally after installing the package:

```bash
python -m uvicorn app.main:app --app-dir services/python-api --reload
```

Health endpoints:

- `GET /health/live`
- `GET /health/ready`
