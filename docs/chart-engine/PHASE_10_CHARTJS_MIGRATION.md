# Phase 10 — Existing Chart.js Migration

## Outcome

Phase 10 moves the audited prototype's working Tier 1 Chart.js behavior into
typed reusable modules. The renderer consumes the approved version 1
`ChartSpecification` and an authorized, chart-ready projection of one immutable
dataset version. It never receives an upload, workbook, cleaning instruction,
or mutable dataset.

`@charto/chart-core` owns the engine adapter and editor state. The only public
renderer operation is `mountChartJs(canvas, snapshot, data)`, which returns
`destroy` and `resize` lifecycle methods. Raw `ChartConfiguration`, plugin
callbacks, and Chart.js options remain in the private adapter module and cannot
be serialized into the shared specification.

## Supported Tier 1 subset

| Shared chart identifier | Chart.js translation                   |
| ----------------------- | -------------------------------------- |
| `bar`                   | vertical bar                           |
| `horizontalBar`         | bar with a horizontal index axis       |
| `line`                  | tensioned line with point markers      |
| `area`                  | filled tensioned line                  |
| `doughnut`              | doughnut with the audited 64% cutout   |
| `pie`                   | pie                                    |
| `scatter`               | numeric x/y points                     |
| `bubble`                | numeric x/y points with bounded radius |
| `stackedBar`            | stacked bar datasets                   |
| `combo`                 | bar plus line datasets                 |
| `radar`                 | radar                                  |
| `polarArea`             | polar area                             |
| `treemap`               | treemap extension with safe labels     |

The shared registry contains all 65 audited product identifiers. Subsequent
approved chart-engine follow-ups added a renderer and chart-help entry for
every identifier while preserving the original Tier 1 names and contracts.

## Data boundary

`ChartDataTable` contains:

- the immutable `datasetVersionId`;
- projected normalized rows;
- no upload metadata or workbook bytes.

The adapter rejects a table whose version identifier differs from the
specification. It reads only the declared x, y, and optional series fields.
When a series is declared, repeated x categories are grouped into aligned
datasets in source order instead of being drawn as repeated, crossing
categories. Missing, nonnumeric, hidden, or non-finite values become safe gaps.
The saved specification remains unchanged while a private render configuration
is created.

## Responsive geometry follow-up

The private adapter keeps relationship, radial, and trend charts readable
inside recommendation cards, the three-zone editor, and the saved-chart
showcase:

- line and area charts use monotone interpolation to avoid cubic overshoot,
  reduce point and stroke density for crowded series, and suppress overlapping
  data labels when several series are visible;
- area charts use a soft three-stop translucent gradient so overlapping
  regional shapes remain distinguishable;
- radar charts reserve balanced radial padding, scale point-label typography,
  use circular grids, and remove unsuitable value labels;
- bubble charts normalize the selected size measure to a bounded 7–22 pixel
  radius instead of saturating every large business value at the maximum;
- bubble/scatter axes receive measured 10% bounds and plot padding so edge
  points are not clipped;
- the editor canvas has a readable minimum layout height at intermediate
  widths and releases the fixed aspect ratio on small screens.

## Presets and visual language

The adapter preserves the nine audited prototype presets and their exact color
sequences:

- Glass Aqua: `#014B63`, `#087F86`, `#2ED0BF`, `#CC2F67`, `#FF8707`,
  `#FFCB1E`;
- Executive: `#0A2540`, `#1D4E89`, `#2C7BE5`, `#B8860B`, `#D4A017`,
  `#607080`;
- Editorial: `#1A1A1A`, `#CC2F67`, `#E8956B`, `#2B5D8F`, `#6BA368`,
  `#F5C842`;
- Fintech: `#2ED0BF`, `#087F86`, `#0FF5D8`, `#CC2F67`, `#FF4D6A`,
  `#FFCB1E`;
- Pastel Modern: `#F4A4B4`, `#A4C4F4`, `#A4EDD4`, `#D4A4F4`,
  `#F4D4A4`, `#F4F4A4`;
- Dark Glow: `#2ED0BF`, `#CC2F67`, `#FFCB1E`, `#A78BFA`, `#60A5FA`,
  `#34D399`;
- Print Minimal: `#1A1A1A`, `#444444`, `#777777`, `#AAAAAA`,
  `#CC2F67`, `#FFCB1E`;
- Bold Pop: `#CC2F67`, `#FF8707`, `#FFCB1E`, `#014B63`, `#2ED0BF`,
  `#7C3AED`;
- Creative Lab: `#2ED0BF`, `#FFCB1E`, `#CC2F67`, `#A78BFA`, `#FF8707`,
  `#60A5FA`.

The Phase 5 `bold` and `minimal` aliases resolve to the corresponding audited
visual families. Brand Pack defaults are not replaced or mutated when a
chart-local preset is applied.

## Typed editor behavior

The editor snapshot combines one shared specification with transient element
and data-item visibility. Typed operations support:

- switching among all 13 adapter types;
- applying a preset or chart-local style;
- toggling labels, legend, grid, title, subtitle, type badge, axes, and
  individual data items;
- undo and redo, including `Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, and `Cmd+Shift+Z`;
- a bounded history of 60 snapshots with redo truncation after a new edit;
- strict specification-only serialization and deserialization.

Editor visibility is intentionally transient in Phase 10 where the shared
version 1 contract has no equivalent field. Serialization therefore contains
only `ChartSpecification`; it never leaks engine configuration or editor
history.

## Auto Design and chart help

Phase 10 Auto Design is a deterministic editor transformation:

- a temporal x encoding selects `line`;
- multiple measures select `combo`;
- a direct category comparison selects `bar`.

It applies a suitable audited preset and content without inspecting raw data,
ranking alternatives, or redefining recommendation rules. Ranked data-driven
recommendations remain exclusively Phase 11.

Every Tier 1 type has a help entry containing purpose, suitable use, caution,
and sample field shape. Help content is local deterministic product guidance;
no network or AI provider is required.

## Browser review surface

`/chart-migration` is available only when `CHARTO_VISUAL_TEST=1`. It proves the
adapter and control behavior with safe fixed normalized rows. It is not a
production route, saved-chart screen, recommendation UI, or the Phase 13
manual builder.

The surface uses the approved Phase 2 design system, includes accessible canvas
labels and form controls, stacks to one column on mobile, and disables Chart.js
animation when the user requests reduced motion.

## Dependency boundary

- Chart.js `4.5.1`;
- chartjs-plugin-datalabels `2.2.0`;
- chartjs-chart-treemap `4.2.0`.

Consumers depend on `@charto/chart-core`, not on raw plugin options. Upgrading
an engine dependency requires adapter tests and regenerated visual baselines;
it does not require changing a saved specification.

## Later-phase handoff

Phase 11 may produce ranked candidates containing shared chart identifiers and
encodings. It must not import the private adapter, parse raw uploads, mutate a
dataset version, or change the engine-independent specification.

Phase 12 may persist the serialized shared specification and chart revision
metadata. Phase 13 may compose the public adapter into the manual builder.
Neither phase may store raw Chart.js configuration.

## Validation

```powershell
pnpm --filter @charto/chart-core lint
pnpm --filter @charto/chart-core typecheck
pnpm --filter @charto/chart-core test
pnpm --filter @charto/chart-core build
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web build
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
```
