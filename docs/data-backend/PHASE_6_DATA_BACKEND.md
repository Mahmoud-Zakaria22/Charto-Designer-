# Phase 6 Data Backend Foundation

## Delivered boundary

Phase 6 adds safe, server-side inspection for project-owned `.xlsx`, `.xls`, and
`.csv` files. It does not add the Phase 7 data-selection UI or the Phase 8
cleansing, normalization, Parquet, and dataset-versioning workflow.

The FastAPI runtime owns:

- trusted BFF authorization;
- short-lived signed upload grants;
- immutable original bytes;
- file and archive validation;
- bounded workbook inspection;
- safe preview and deterministic type profiling.

The browser does not send raw files through project metadata endpoints and does
not perform workbook parsing.

## API sequence

### 1. Request a signed upload grant

`POST /v1/projects/{project_id}/uploads`

The trusted Next.js BFF must forward the authenticated user UUID in
`X-Charto-User-Id` and include `X-Charto-Internal-Secret`. The Python API checks
that the user is an owner or editor of the active project.

```json
{
  "filename": "quarterly.xlsx",
  "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "sizeBytes": 8421,
  "sha256": "64-lowercase-hex-characters"
}
```

The response contains an upload ID and an HMAC-signed, expiring `PUT` URL. The
grant is bound to the upload ID, expected byte count, and SHA-256 digest.

### 2. Store the original once

`PUT /v1/uploads/{upload_id}/content?token=...`

The API streams the request into a bounded buffer, verifies the token, declared
metadata, actual digest, and file structure, then stores the original. A replay
returns `409 UPLOAD_ALREADY_FINALIZED`.

### 3. Inspect or retrieve the workbook contract

- `POST /v1/uploads/{upload_id}/inspect`
- `GET /v1/uploads/{upload_id}/workbook`

Both endpoints require the trusted BFF headers and project editor/owner access.
Inspection is idempotent: the first request persists the JSON result; later
requests return the stored contract.

The response includes:

- visible, hidden, and very-hidden sheets;
- XLSX table names and ranges;
- named ranges where the reader exposes a two-dimensional destination;
- contiguous regions and probable headers;
- merged-cell ranges;
- bounded preview rows and columns;
- deterministic column type and safe sample values;
- explicit limits and truncation warnings.

## Security controls

- Only `.xlsx`, `.xls`, and `.csv` are accepted.
- Extension and MIME combinations are allow-listed.
- XLSX ZIP and legacy XLS compound-file signatures are verified.
- `.xlsm` and disguised VBA/macro payloads are rejected.
- encrypted ZIP entries, path traversal, excessive entry counts, expanded
  archive size, and unsafe compression ratios are rejected.
- UTF-8 and Windows-1252 CSV text are accepted; binary null bytes are rejected.
- formulas are read as values/expressions but are never executed.
- file names are reduced to their final safe component.
- file size is limited to 20 MiB by default and cannot exceed 50 MiB by
  configuration.
- sheets, scanned rows, scanned columns, regions, merged ranges, previews,
  samples, and cell strings all have hard bounds.
- workbook contents are not written to application logs.
- production startup rejects local placeholder secrets.

Unsafe input returns a stable error code and generic message without echoing
workbook bytes or cell contents.

## Persistence and immutability

Migration `20260726_0003` creates `data_uploads`. The source bytes, digest, safe
file name, detected type, lifecycle status, and inspection contract are kept
with project ownership.

The service writes source bytes only while an upload is `pending`. PostgreSQL
also installs `data_upload_content_immutable`, a trigger that rejects any later
change to a non-null original. Project deletion may still cascade-delete the
resource as part of an explicit deletion workflow.

PostgreSQL is the bounded durable source store for this phase. An S3-compatible
adapter can replace the storage implementation later without changing the
workbook contract or authorization boundary; Phase 6 does not add another
container or infrastructure dependency.

## Inspection limits

| Limit                      |          Value |
| -------------------------- | -------------: |
| Workbook size              | 20 MiB default |
| Sheets returned            |             50 |
| Rows scanned per sheet     |          2,000 |
| Columns scanned per sheet  |            128 |
| Preview rows per region    |             25 |
| Preview columns per region |             25 |
| Cell characters returned   |            256 |
| Regions per sheet          |             50 |
| Merged ranges per sheet    |            100 |
| Named ranges               |            100 |

Legacy `.xls` files expose sheets, visibility, merged cells, regions, previews,
headers, and types. The selected legacy reader does not expose Excel table
metadata, so the response includes
`LEGACY_EXCEL_TABLE_METADATA_UNAVAILABLE`. XLSX table metadata is fully covered
by fixtures.

## Configuration

```dotenv
DATA_API_INTERNAL_SECRET=replace-with-a-server-only-secret
UPLOAD_SIGNING_SECRET=replace-with-a-different-server-only-secret
UPLOAD_GRANT_TTL_SECONDS=300
UPLOAD_MAX_BYTES=20971520
```

Neither secret may be exposed through `NEXT_PUBLIC_*` variables.

## Phase 6 validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
charto-check-database
python -m pytest services/python-api/tests -q
python -m ruff format --check services/python-api database/migrations
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
```

The PostgreSQL fixture exercises the complete grant, authorized upload,
single-use storage, inspection, cached retrieval, non-logging, and database
immutability path.
