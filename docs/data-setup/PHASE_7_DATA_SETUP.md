# Phase 7 Data Setup Interface

## Delivered boundary

Phase 7 adds the dedicated, project-scoped Data Setup customer journey at:

```text
/projects/{projectId}/data
```

It consumes the approved Phase 6 upload and workbook-inspection contracts. It
does not authoritatively parse spreadsheet files in React, apply cleansing
rules, create normalized datasets, recommend charts, or expose chart/design
controls. The paste screen may split copied rows and delimiters for a bounded
display-only grid; it never mutates the uploaded text or replaces the server
inspector.

## Customer journey

### 1. Choose a source

The first screen preserves the three required source choices:

1. **Copy and Paste** — accepts table text from Excel, Google Sheets, or a CSV
   source. A spreadsheet-style presentation provides workbook chrome, column
   letters, row numbers, header emphasis, live dimensions, and a bounded
   display-only grid so copied cells are immediately readable. The original
   text remains the source of truth: the browser UTF-8 encodes it without
   coercion or delimiter conversion and sends it unchanged through the Phase 6
   CSV inspector.
2. **Upload Excel or CSV** — accepts `.xlsx`, `.xls`, and `.csv` files up to
   20 MiB.
3. **Download Data Template** — exposes ten downloadable CSV templates matching
   the approved data families.

### 2. Secure upload and inspection

The browser:

1. reads the selected bytes;
2. calculates SHA-256 through Web Crypto;
3. requests a project-authorized signed grant from the same-origin Next.js BFF;
4. uploads the original through the token-scoped BFF endpoint;
5. requests the project-authorized Phase 6 inspection.

The UI surfaces hashing, grant, immutable storage, inspection, success, and
safe failure states. It never receives the server-only internal secret.

### 3. Review Excel

The review screen shows:

- every returned sheet and its visible, hidden, or very-hidden state;
- Excel table count;
- detected contiguous ranges;
- supported named ranges;
- merged-cell count;
- table, named-range, and detected-range choices;
- bounded server preview;
- explicit preview truncation.

Switching sheets updates the available table/range choices without loading or
parsing the workbook in the browser.

### 4. Column mapping

The user chooses:

- one category/label column;
- one or more value columns;
- one optional series/breakdown column.

Default selections use only the server-returned inferred types. Mapping state
is keyed by sheet and source range, so moving backward and forward retains the
user's choices.

### 5. Profile summary

The profile screen reports the selected range's:

- bounded row and column counts;
- probable header row;
- mapped value count;
- inferred types;
- nullability;
- safe sample values.

React renders every value as escaped text.

### 6. Cleansing review

Phase 7 presents an explicit review checkpoint and requires confirmation that
the source, mapping, and profile were reviewed. It states:

- the immutable original is preserved;
- no transformations were applied;
- structural inspection warnings remain visible;
- deterministic findings, approval persistence, normalization, Parquet, and
  dataset versions belong to Phase 8.

Completion ends at **Dataset reviewed** and explicitly confirms that no chart
was created.

> **Post-phase integration (2026-07-28):** this section records the original
> Phase 7 acceptance boundary. The authenticated project workflow now continues
> with **Create chart-ready dataset**, which records keep-source cleaning
> decisions, creates an immutable normalized version, and links to Recommended
> Charts. See
> `docs/recommended-charts/PROJECT_WORKFLOW_INTEGRATION.md`.

## BFF security boundary

The browser calls same-origin endpoints:

| Endpoint                                             | Purpose                                                                                      |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `POST /api/projects/{projectId}/data/uploads`        | Authenticate, check mutation origin, forward verified user UUID, request signed grant        |
| `PUT /api/data/uploads/{uploadId}/content?token=...` | Forward bounded original bytes using the short-lived signed token                            |
| `POST /api/data/uploads/{uploadId}/inspect`          | Authenticate, check mutation origin, forward verified user UUID, return validated inspection |

Authenticated calls forward `X-Charto-User-Id` from verified managed-auth
claims and `X-Charto-Internal-Secret` from server-only configuration. The
browser cannot choose the user UUID or read the secret. The Python service
remains responsible for membership authorization.

Mutation routes reject missing or cross-origin `Origin` values. Proxy
parameters use UUID schemas, signed tokens are length bounded, bodies are
bounded to 20 MiB, backend response shapes are validated with Zod, and
unexpected failures become generic safe responses.

Required server configuration remains:

```dotenv
PYTHON_API_URL=http://localhost:8000
DATA_API_INTERNAL_SECRET=replace-with-a-server-only-secret
```

`DATA_API_INTERNAL_SECRET` must never use a `NEXT_PUBLIC_` prefix.

## Data templates

Phase 7 provides CSV examples for:

- category comparison;
- time series;
- multi-series;
- part-to-whole;
- distribution;
- correlation;
- KPI vs target;
- waterfall;
- Sankey/network;
- Pareto.

Files live under `apps/web/public/data-templates`. They contain field headers
and example rows only, so users can replace examples without removing workbook
instructions embedded in the data.

## State and accessibility

- Back/forward navigation stays inside one controlled journey and retains file,
  paste, sheet, range, and mapping selections.
- Every field has an accessible label.
- Paste, workbook, and profile previews use semantic tables and captions.
- The pasted-data grid remains horizontally scrollable inside its own frame on
  narrow screens, without causing page-level overflow.
- Errors use `role="alert"` and completed inspection uses `role="status"`.
- Keyboard focus uses the approved aqua focus treatment.
- Responsive layouts collapse source cards, review panels, mappings, templates,
  stats, and navigation at tablet/phone widths.
- Reduced-motion mode removes source-card movement.

## Validation

```powershell
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web build
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
```

The feature journey test drives upload, Review Excel, workbook selection,
column mapping, profile, cleansing review, and confirmation through to
**Dataset reviewed**, and asserts that no chart action exists. Additional tests
cover back-navigation retention, unchanged pasted bytes, template availability,
contract bounds, secure browser sequencing, BFF identity/secret forwarding,
same-origin checks, signed upload proxying, and safe inspection responses.

## Phase 8 handoff

Phase 8 should persist a source selection and mapping as a pending dataset,
produce deterministic cleansing findings, require explicit approval, and write
a new normalized dataset version without changing `data_uploads.content`.
Phase 8 must consume the mapping and inspection semantics documented here; it
must not add chart creation to Data Setup.
