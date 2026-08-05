# Phase 13 — Manual Chart Builder

## Outcome

Phase 13 turns the approved Phase 10 renderer and Phase 12 selection handoff
into a professional three-zone manual editor:

- left: chart, content, preset, palette, and visibility controls;
- center: live chart canvas and size presets;
- right: normalized field mapping, presentation controls, and elements;
- top: undo, redo, help, save-version, and deferred export actions.

The visual-review route `/manual-chart-editor` exists only when
`CHARTO_VISUAL_TEST=1`. It proves the reusable editor against a fixed
normalized dataset and does not weaken project authentication.

The fixture route remains protected. Supported recommendations now open the
same editor with authorized project data at
`/projects/{projectId}/charts/editor`; see
`docs/recommended-charts/PROJECT_WORKFLOW_INTEGRATION.md`.

## Data and mapping boundary

The editor receives one immutable `datasetVersionId`, bounded chart-ready rows,
and declared normalized fields. It never reads uploads or performs cleansing.

Every mapping change validates:

- X exists;
- at least one Y field remains;
- Y fields are normalized numeric fields;
- optional series is categorical;
- one field cannot fill multiple encoding roles.

Invalid mappings are announced and not committed to history or preview.

## Chart design controls

- all 65 audited chart types exposed by the shared chart engine;
- X, one or more Y, and optional series;
- title and subtitle;
- nine audited presets;
- exact Brand Pack palette with visible HEX values;
- Brand Pack color locking: a locked pack remains authoritative when presets
  change, while unlocked charts can use chart-local colors;
- labels, legend, and grid;
- standard, compact, currency, and percentage axis formats;
- 20–100 column-width range;
- 0–28 bar-radius range;
- solid or gradient color treatment;
- rounded, square, or capsule columns;
- inside, outside, or centered value-label positions;
- plain or badge labels with optional shadow;
- five chart shadows;
- chart background;
- title, subtitle, type badge, axes, legend, labels, and grid visibility;
- PPT 16:9, PPT 4:3, square, and story canvas sizes;
- chart-specific help for every registered renderer.

Locked Brand Packs open with solid color treatment so an exact saved value
such as `#454565` reaches the chart without gradient blending. Presets still
change layout, density, labels, and other presentation choices, but cannot
replace the locked Brand Pack palette.

When one chart needs a different treatment, **Unlock alternative colors**
creates an explicit chart-local override:

- the current audited preset palette becomes editable;
- subsequent preset changes use their alternative palettes;
- the saved project Brand Pack is not changed;
- undo/redo and immutable chart versions retain the per-chart choice;
- **Restore Brand Pack colors** reapplies the exact project palette and lock.

Axis formatting, column geometry, color treatment, labels, and shadows are
translated only in the private Chart.js adapter. Background and chart size
remain editor presentation state. Chart.js configuration is never persisted.

## History, persistence, and export

The existing bounded 60-snapshot undo/redo system now clones presentation
state beside the shared specification and element visibility. Chart.js options
remain private and unserializable.

**Save version** writes an immutable chart version through the authorized
project boundary containing:

- shared `ChartSpecification`;
- immutable dataset-version identity;
- presentation state;
- element/data visibility;
- revision number and timestamp.

**Export** first persists the current immutable version and then invokes the
existing Phase 17 export engine:

- PNG produces a 1600×900 RGBA image and can preserve a transparent
  background;
- PowerPoint produces a `.pptx` with an embedded workbook and native editable
  chart when Office supports the chart family;
- advanced chart families use the documented high-resolution image fallback
  and return a compatibility notice;
- Brand Pack colors are written into native PowerPoint chart points;
- hidden title, subtitle, X-axis labels, data labels, and legend remain hidden
  where the target format supports those elements.

The editor downloads the immutable export asset returned by the API and reports
the saved chart/version identity. API failures remain visible without clearing
the current editor state.

## Boundaries

The editor still does not parse raw uploads, cleanse data, rank
recommendations, redefine the shared chart specification, or bypass project
authorization. It consumes normalized immutable dataset versions and the
existing Brand Pack, saved-chart, and export services.

The prepared client example and presentation walkthrough are documented in
`docs/workspace/CLIENT_DEMO_PROJECT.md`.
