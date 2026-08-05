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
- Native PowerPoint charts receive the exact shared-specification Brand Pack
  palette instead of relying on the Office default theme.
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

## Manual chart editor integration

The authenticated project manual editor exposes the production export boundary
directly:

- **PNG** downloads at 1600×900 and offers an explicit transparent-background
  option;
- **PowerPoint** downloads the native editable chart plus workbook for the 13
  Office-compatible chart families;
- the other audited chart families retain the documented high-resolution image
  fallback and surface its compatibility warning;
- export always persists the current chart state as an immutable version
  first;
- element visibility saved in `editor_state_json` is loaded with the export
  source so supported outputs do not reintroduce a hidden title, subtitle,
  X-axis label, data label, or legend.

The browser talks only to same-origin project routes. Those routes validate the
signed-in identity and project ID, then call the existing Python export API
with the trusted application identity. Export failures do not discard the
editor state.
