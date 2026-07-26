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

## Preserved controls

- all 13 Phase 10 Tier 1 chart types;
- X, one or more Y, and optional series;
- title and subtitle;
- nine audited presets;
- chart-local five-color palette;
- labels, legend, and grid;
- standard, compact, currency, and percentage axis formats;
- 20–100 column-width range;
- 0–28 bar-radius range;
- five chart shadows;
- chart background;
- title, subtitle, type badge, axes, legend, labels, and grid visibility;
- PPT 16:9, PPT 4:3, square, and story canvas sizes;
- complete Tier 1 chart help.

Axis formatting, column width, and bar radius are translated only in the
private Chart.js adapter. Background, shadow, and chart size remain editor
presentation state.

## History and version handoff

The existing bounded 60-snapshot undo/redo system now clones presentation
state beside the shared specification and element visibility. Chart.js options
remain private and unserializable.

**Save version** creates an in-session version 1 envelope containing:

- shared `ChartSpecification`;
- immutable dataset-version identity;
- presentation state;
- element/data visibility;
- revision number and timestamp.

Durable chart/version persistence starts in Phase 14. The disabled export
action remains reserved for Phase 17.

## Phase boundary

No recommendation rule, raw upload parser, database migration, chart
persistence, dashboard, template, export, or insight behavior was added.

Phase 14 may persist the exact editor version envelope, reopen prior
specifications, and compose dashboards. It must continue to authorize every
project read/mutation and must not serialize raw Chart.js configuration.
