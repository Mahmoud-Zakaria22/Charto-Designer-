# Phase 5 Brand Authorization

## Enforcement boundary

Every Brand Pack query is scoped through the authenticated user's
`workspace_memberships` row. Project and asset identifiers supplied by the
browser are never treated as authorization.

- Owners and editors can create Brand Pack versions.
- Viewers can inspect the current project Brand Pack.
- Users without membership receive the same not-found result as a missing
  project or logo.
- Only active projects can open the editor or accept a new version.
- A logo query requires both the authorized project ID and the asset ID, and
  the asset must belong to that project.

All database values are parameterized. Fonts, presets, placement values, HEX
colors, boolean defaults, project IDs, file size, extension, MIME type, and
file signatures are validated before persistence.

## Cross-user gate

The live PostgreSQL integration suite proves that an outsider cannot:

- open another user's Brand Pack editor data;
- save a version to another user's project;
- retrieve another user's original logo bytes.

It also verifies project-specific palettes, immutable logo reuse across
versions, correct version ordering, and reopening through a new repository
instance.
