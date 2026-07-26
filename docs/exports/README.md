# Export Engine

Phase 17 renders immutable chart-version, presentation-version, and dashboard
sources through queued export jobs. Job creation returns `pending`; a worker
claims the job through the process boundary, then records either an immutable
asset or a useful failure. Failed jobs can be reset to `pending` and retried.

## Formats and guarantees

- SVG is a deterministic vector document with explicit aspect ratio, palette,
  labels, title, subtitle, and optional transparent background.
- PNG is a deterministic RGBA raster; transparent exports preserve alpha.
- PDF is a self-contained PDF artifact sized for 16:9 output.
- PPTX uses native editable Office chart parts plus an embedded workbook for
  supported chart types. Advanced types without a native equivalent are
  embedded as a high-resolution 2400×1350 PNG and return a visible warning.
- HTML is self-contained: chart SVG, styles, the exact source contract, and
  interaction marker are embedded without external scripts or network assets.
- Dashboard exports preserve item order and exact chart-version identity.

All downloads include a SHA-256 ETag. Completed assets are immutable at the
database layer. History records source identity, options, status, attempts,
errors, warnings, timestamps, filename, media type, and digest.

## API

- `POST /v1/exports` queues a job.
- `GET /v1/exports?project_id=...` returns project history.
- `GET /v1/exports/{job_id}` returns status and warnings.
- `POST /v1/exports/{job_id}/process` is the worker claim/process boundary.
- `POST /v1/exports/{job_id}/retry` resets a failed job.
- `GET /v1/exports/{job_id}/download` returns the completed immutable asset.

Every route requires the trusted application identity. Creation requires an
owner/editor; project members can inspect history and download. Cross-workspace
access fails closed.
