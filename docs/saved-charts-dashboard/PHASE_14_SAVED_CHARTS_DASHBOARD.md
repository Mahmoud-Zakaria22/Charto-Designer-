# Phase 14 — Saved Charts and Dashboard

## Approved boundary

Phase 14 persists the exact shared chart specification and editor envelope
produced by Phase 13. It does not serialize raw Chart.js options, parse uploads,
alter normalized datasets, or implement export rendering.

## Saved-chart lifecycle

- A chart belongs to one authorized project and points to one current immutable
  chart version.
- Every save appends a numbered version bound to an existing immutable
  `dataset_versions.id`.
- A database trigger rejects replacement of any chart-version row.
- Reopening returns the exact shared specification and editor state for every
  version, with the current version identified explicitly.
- Rename changes only the chart aggregate. Duplicate creates a new chart whose
  first version copies the source's current immutable state.
- Archive and restore change lifecycle status without deleting version history.

All reads require project membership. Creation, version saves, rename,
duplicate, archive, restore, and dashboard mutations additionally require an
owner or editor membership.

## Dashboard persistence

A dashboard belongs to one project and stores:

- a title and one of the approved `auto`, `two`, `three`, or `four` layouts;
- ordered items;
- the exact chart-version identifier for each item;
- bounded width and height values.

Saving a dashboard rejects versions from another project and archived charts.
Reopening retains order and dimensions. The export-manifest boundary resolves
the exact specification for every dashboard item in its saved order; binary
PNG, PPTX, and HTML rendering remains Phase 17.

## Review interface

The gated `/saved-charts-dashboard` review route demonstrates the complete
interaction model:

- reopen, rename, duplicate, archive, and restore;
- layout selection;
- chart reorder and resize;
- save/reopen-ready dashboard state;
- export-all manifest readiness.

It uses fixed reviewed data for deterministic browser evidence. Production
persistence is exercised independently against PostgreSQL by the repository
integration suite.

## Database design

Migration `20260726_0005` adds `charts`, immutable `chart_versions`,
`dashboards`, and `dashboard_items`. Foreign keys preserve project, dataset
version, user, and chart-version provenance. The optional current-version
relationship uses an explicitly deferred model constraint to avoid metadata
ordering ambiguity.

## Phase 15 contract

Phase 15 may add only the template-import foundation described in `PLANS.md`.
It must not change chart history, dashboard layout behavior, the shared chart
specification, or the renderer boundary established here.
