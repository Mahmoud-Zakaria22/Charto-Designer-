# Phase 8 Data Cleansing and Dataset Versioning

## Delivered boundary

Phase 8 adds deterministic, auditable cleansing and immutable normalized
dataset versions to the FastAPI data boundary. It consumes a reviewed Phase 7
sheet/range/header/mapping selection and the immutable Phase 6 upload.

It does not add React controls, chart specifications, recommendations, chart
rendering, dashboards, templates, exports, or any Phase 9+ behavior.

## API sequence

All endpoints require the trusted Next.js BFF headers established in Phase 6:

```text
X-Charto-User-Id: <verified managed-auth UUID>
X-Charto-Internal-Secret: <server-only secret>
```

The browser must never choose the user UUID or receive the internal secret.

### 1. Persist the reviewed source selection

`POST /v1/uploads/{upload_id}/datasets`

```json
{
  "sourceSheet": "Sales",
  "sourceRange": "A1:F500",
  "headerRow": 1,
  "mapping": {
    "categoryColumn": 1,
    "valueColumns": [2, 3],
    "seriesColumn": 4
  }
}
```

The service verifies that the upload is inspected, the selected sheet/range
exists in the persisted inspection contract, every mapped column is inside the
range, the project is active, and the caller is an owner or editor. The
selection becomes a project-owned `datasets` record and creates an audit event.

### 2. Create deterministic findings

`POST /v1/datasets/{dataset_id}/cleaning-runs`

The server extracts the selected range from the immutable original. XLSX
formulas remain formula text and are never executed. The exact extracted
headers, rows, row numbers, merged ranges, selection, and rules version produce
a canonical SHA-256 input identity.

The response contains:

- cleaning run ID;
- rules version;
- stable input SHA-256;
- ordered findings;
- stable UUIDv5 finding IDs;
- severity and location;
- original and suggested safe scalar values;
- explanation;
- suggested action;
- destructive and actionable flags.

Creating another run for unchanged input produces the same input hash, finding
order, IDs, explanations, and suggestions.

### 3. Decide findings and create a version

`POST /v1/cleaning-runs/{run_id}/approve`

Approve all actionable findings:

```json
{
  "approveAll": true,
  "confirmDestructive": true
}
```

Approve selected and reject the remainder:

```json
{
  "approvedFindingIds": ["finding-uuid"],
  "rejectedFindingIds": ["other-finding-uuid"],
  "confirmDestructive": false
}
```

Finding ID lists must be unique and disjoint. Every actionable finding must be
approved or rejected before a version is created. Review-only merged-cell
warnings are not transformations. If any approved action drops a row/column or
replaces an invalid/formula/error value with null, `confirmDestructive` must be
true.

Rejected findings do not transform source values. The original upload is never
updated.

### 4. Reopen version history

- `GET /v1/datasets/{dataset_id}/versions`
- `GET /v1/dataset-versions/{version_id}`

Owners, editors, and viewers with active project membership can list and reopen
versions. Writers are required for dataset and cleaning mutations. Missing and
cross-user resources return the same not-found response.

The detail response includes immutable metadata, normalized schema, Parquet
SHA-256, row count, and a bounded 25 × 25 safe preview.

## Deterministic rule catalog

| Rule                    | Behavior                                                              | Destructive action |
| ----------------------- | --------------------------------------------------------------------- | ------------------ |
| Empty row               | Finds rows whose cells are all blank                                  | Drop row           |
| Empty column            | Finds columns with no nonblank data values                            | Drop column        |
| Duplicate row           | Keeps the first exact canonical row and identifies later duplicates   | Drop row           |
| Duplicate header        | Suggests a stable numeric suffix                                      | No                 |
| Missing header          | Suggests `Column {absolute index}`                                    | No                 |
| Whitespace              | Suggests leading/trailing trim                                        | No                 |
| Numeric text            | Converts supported integer/decimal text and thousands separators      | No                 |
| Inconsistent percentage | Converts percent text to a numeric ratio when a column mixes formats  | No                 |
| Malformed date          | Finds invalid date-like values in date-bearing columns                | Replace with null  |
| Mixed date format       | Suggests ISO dates when a column contains multiple supported formats  | No                 |
| Invalid boolean         | Suggests canonical booleans for yes/no variants in boolean columns    | No                 |
| Currency symbol         | Removes supported currency symbols and separators                     | No                 |
| Formula or error cell   | Never executes; suggests null only after explicit destructive consent | Replace with null  |
| Merged-cell warning     | Explains ambiguous structure without applying a transformation        | Review only        |

Rule execution and finding output use the fixed `2026.1` rules version.

## Normalized Parquet contract

Approved transformations operate on an in-memory copy of the extracted table.
The immutable upload bytes and stored inspection contract remain unchanged.

Normalization:

- uses deterministic, unique storage column names;
- records both storage name and source name;
- writes typed boolean, integer, number, or text Arrow columns;
- preserves nullability;
- serializes through PyArrow to Zstandard-compressed Parquet;
- stores content and SHA-256 in `dataset_versions`;
- increments a dataset-local integer version under a database row lock;
- persists decisions and audit metadata without copying raw values into logs.

If a missing or duplicate header correction is rejected, Parquet still receives
an addressable storage name. The schema retains the original source name so
that storage projection remains explicit and explainable rather than silently
changing the source upload.

## Persistence and immutability

Migration `20260726_0004` creates:

| Table              | Purpose                                                         |
| ------------------ | --------------------------------------------------------------- |
| `datasets`         | Reviewed upload selection and semantic column mapping           |
| `cleaning_runs`    | Rules version, stable input hash, findings, and final decisions |
| `dataset_versions` | Immutable versioned Parquet content and normalized schema       |
| `audit_events`     | Project/user-scoped lifecycle and decision metadata             |

PostgreSQL installs `dataset_version_immutable`, which rejects every update to
a saved dataset version. Explicit project deletion may cascade-delete versions;
normal application behavior has no dataset-version mutation or delete endpoint.

The existing `data_upload_content_immutable` trigger continues to protect the
original source bytes.

## Limits and safety

- extraction is hard-limited to 100,000 selected rows and 256 columns;
- synchronous cleansing is limited to 250,000 selected cells;
- source selection must come from the persisted bounded inspection contract;
- formulas are never executed;
- no arbitrary Python or expressions are accepted;
- API inputs and outputs use Pydantic contracts;
- raw worksheet values are not logged or stored in audit metadata;
- Parquet previews are bounded and returned only after project authorization;
- production secrets remain server-only;
- deterministic cleansing requires no AI provider.

## Golden and integration evidence

`services/python-api/tests/fixtures/cleaning/all_rules.json` exercises every
Phase 8 rule. Its expected rules version, count, and per-rule counts are stored
in `all_rules_expected.json`.

The test suite verifies:

- repeated analysis equality and stable IDs;
- non-mutating action application;
- Parquet round-trip and reopen preview;
- mapping/decision contract rejection;
- formula preservation during extraction;
- trusted BFF authentication;
- cross-user denial;
- approve-all and reject-all paths;
- destructive confirmation;
- identical hashes across runs;
- two-version history;
- audit-event count;
- original upload byte/hash preservation;
- database-trigger version immutability;
- absence of a raw-data marker from logs.

## Validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
python -m pytest services/python-api/tests -q
python -m ruff format --check services/python-api database/migrations
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
pnpm check
python scripts/validate_plan.py
```

## Phase 9 handoff

Phase 9 may define an engine-independent chart specification only after this
Phase 8 dataset/version contract is approved. Chart code must consume a saved
normalized dataset version, its schema, and safe transformed series. It must
not parse raw uploads, rerun cleansing implicitly, mutate dataset versions, or
redefine deterministic cleaning rules.
