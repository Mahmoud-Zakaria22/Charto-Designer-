# Existing Chart Types

## Summary

The prototype defines **65 unique chart type identifiers in 16 chart families**. The left gallery exposes 62 entries; `polarArea`, `columnCapsule`, and `columnStackedCreative` exist in the type system but are not present as visible gallery cards.

Browser rendering uses:

- native Chart.js configurations;
- Chart.js configurations with custom plugins;
- the Chart.js treemap plugin;
- custom canvas drawings invoked through a Chart.js `afterDraw` plugin.

The inventory below records the prototype, not the Phase 1 implementation order.

## Complete inventory

| Family | Type identifier — visible name | Browser behavior | Current PowerPoint behavior |
|---|---|---|---|
| Pie / Donut | `doughnut` — Donut; `pie` — Pie; `polarArea` — Polar Area; `semiDonut` — Semi Donut Gauge; `rosePie` — Rose Pie; `nestedDonut` — Nested Donut; `thinRing` — Thin Executive Ring | Chart.js pie/doughnut/polar variants and custom gauge text | Editable: pie, doughnut, thinRing. Image: polarArea, semiDonut, rosePie, nestedDonut |
| Column / Line | `bar` — Column; `groupedBar` — Grouped Comparison; `varianceBar` — Variance; `percentChange` — % Change; `horizontalBar` — Horizontal Bar; `line` — Line; `spaghetti` — Spaghetti Lines; `area` — Area; `stackedArea` — Stacked Area | Chart.js bar/line variants; derived variance and percent-change data | Editable: bar, horizontalBar, line, area. Image: groupedBar, varianceBar, percentChange, spaghetti, stackedArea |
| Combo | `combo` — Column + Line | Mixed Chart.js bar and line with dual axes | Editable mixed native PPT chart |
| Scatter / Bubble | `scatter` — Scatter; `bubble` — Bubble | Chart.js linear x/y data and bubble radius | Editable native PPT |
| Correlation / Quartile | `correlation` — Correlation Scatter; `quartileBox` — Quartile Box Plot | Custom canvas analytical renderers | Image fallback |
| Pro Analytics | `pareto` — Pareto (80/20); `bulletKpi` — Bullet KPI; `marimekko` — Marimekko; `bumpChart` — Bump Ranking; `controlChart` — Control Chart | Custom canvas renderers | Editable approximations: pareto and bulletKpi. Image: marimekko, bumpChart, controlChart |
| Bell Curve | `bell` — Bell Curve; `bellArea` — Bell Curve Area; `histogram` — Histogram; `histogramBell` — Histogram + Bell | Chart.js line/bar distributions and derived bell data | Image fallback |
| KPI Progress | `progressRing` — Progress Ring; `multiRing` — Multi Rings; `gaugeSpeedometer` — Speedometer Gauge; `batteryKpi` — Battery KPI; `thermoKpi` — Thermometer KPI; `kpiTiles` — KPI Tiles | Doughnut/bar shells with custom drawing plugins | Image fallback |
| Stacked Bars | `stackedBar` — Stacked Column; `stackedHorizontal` — Stacked Horizontal; `stacked100` — 100% Stacked | Chart.js stacked bars | Editable native PPT |
| Waterfall | `waterfall` — Waterfall | Floating Chart.js bar ranges and running total | Image fallback |
| Lollipop | `lollipop` — Lollipop | Chart.js bar scaffold plus custom lollipop plugin | Image fallback |
| Radar | `radar` — Radar | Chart.js radar | Editable native PPT |
| Butterfly | `butterfly` — Butterfly / Tornado | Mirrored Chart.js horizontal bars | Image fallback |
| Dumbbell | `dumbbell` — Dumbbell / Range | Two point datasets with a custom connector plugin | Image fallback |
| Treemap | `treemap` — Treemap | `chartjs-chart-treemap` plugin | Image fallback |
| Creative Lab | `creativeArea` — Creative Area; `sankeyFlow` — Sankey Flow; `radialTreemap` — Radial Treemap; `heatMapMatrix` — Heat Map Matrix; `proHeatMap` — Professional Heat Map; `radialBurst` — Radial Burst; `spiralBar` — Spiral Bars; `waffle` — Waffle Grid; `orbitBubble` — Orbit Bubbles; `funnel` — Funnel Chart; `columnWave` — Wave Columns; `columnCapsule` — Capsule Columns; `columnStackedCreative` — Creative Columns; `genderPercent` — Male vs Female %; `npsGauge` — NPS Gauge; `heatMap` — Heat Map; `advancedPie` — Advanced Pie; `radialRace` — Radial Race; `matrixDots` — Matrix Dots; `slopeRibbon` — Slope Ribbon | Custom canvas drawings through the creative-chart plugin | Image fallback |

## Gallery organization

The visible gallery groups charts by user intent:

- Compare;
- Track over time;
- Part to whole;
- KPI and progress;
- Distribution and relationship;
- Analysis;
- Pro analytics;
- Radar;
- Specialized comparisons;
- Creative Lab.

Every gallery card includes a small generated visual and a **Save** action. Search filters cards by name. Selecting a card changes the active mode/type without replacing the current data.

## Data-shape expectations

| Shape | Expected columns |
|---|---|
| Basic category comparison | Label + one numeric value |
| Grouped, variance, percent change | Label + two numeric values |
| Spaghetti and stacked area | Label/time + two or more numeric series |
| Combo | Label + column value + line value |
| Scatter/correlation | Label + X + Y |
| Bubble | Label + X + Y + size |
| Quartile box | Group + two or more observations |
| Bullet KPI | KPI + actual + target |
| Marimekko/bump | Label + multiple numeric series |
| Progress/gauge/KPI | KPI + percentage/value |
| Butterfly/dumbbell | Label + left/start + right/end |
| Waterfall | Step + signed impact |
| Treemap, funnel and most creative types | Label/stage + value |

`chartDataCompatibility` guards known incompatible shapes and shows an in-canvas notice. The guard is helpful but is not a substitute for schema validation.

## Samples and help coverage

- The mode registry provides one sample per family.
- `CHART_SAMPLES` provides 66 sample keys, including aliases, covering the 65 type identifiers.
- The help modal has one default guide plus 21 dedicated guides for complex charts.
- Dedicated guides exist for correlation, quartile box, waterfall, heat-map matrix, Sankey, funnel, radar, butterfly, dumbbell, treemap, stacked area, combo, bell, speedometer, NPS, slope ribbon, Pareto, bullet KPI, Marimekko, bump and control charts.
- Each guide explains what the chart is, how to read it, when to use it, when to avoid it and a paste-ready data shape.

## Current PowerPoint capability classification

### Native editable chart objects

The single-chart PPTX path creates native PowerPoint chart objects for these 16 types:

- `bar`;
- `horizontalBar`;
- `line`;
- `area`;
- `pie`;
- `doughnut`;
- `thinRing`;
- `radar`;
- `scatter`;
- `bubble`;
- `combo`;
- `pareto`;
- `bulletKpi`;
- `stackedBar`;
- `stackedHorizontal`;
- `stacked100`.

Pareto is exported as editable ranked bars plus a cumulative-value line. Bullet KPI is exported as editable clustered horizontal Actual/Target bars. These are editable equivalents, not pixel-identical replicas of the browser render.

### Image fallback with a visible warning

The UI warning is shown for 42 image-only types:

`advancedPie`, `batteryKpi`, `bell`, `bellArea`, `bumpChart`, `butterfly`, `columnCapsule`, `columnStackedCreative`, `columnWave`, `controlChart`, `correlation`, `creativeArea`, `dumbbell`, `funnel`, `gaugeSpeedometer`, `genderPercent`, `heatMap`, `heatMapMatrix`, `kpiTiles`, `lollipop`, `marimekko`, `matrixDots`, `multiRing`, `nestedDonut`, `npsGauge`, `orbitBubble`, `polarArea`, `proHeatMap`, `progressRing`, `quartileBox`, `radialBurst`, `radialRace`, `radialTreemap`, `rosePie`, `sankeyFlow`, `semiDonut`, `slopeRibbon`, `spiralBar`, `thermoKpi`, `treemap`, `waffle`, `waterfall`.

### Silent image fallback defect

These seven types have no native builder and therefore use the image branch, but they are absent from `PNG_ONLY_TYPES`, so the editor does not show the image-only warning:

- `groupedBar`;
- `varianceBar`;
- `percentChange`;
- `spaghetti`;
- `stackedArea`;
- `histogram`;
- `histogramBell`.

This classification defect must be resolved in the future export capability contract.

## Preservation requirements

- Keep stable, engine-independent type identifiers or provide explicit migrations.
- Do not treat the 13 Phase 10 “Tier 1” types as permission to delete the remaining prototype inventory.
- Preserve data-shape guidance and compatibility errors.
- Preserve both executive/common charts and creative/analytical differentiators.
- Define one authoritative capability matrix for browser rendering, PNG, editable PPT, image PPT, SVG/PDF and HTML.
- Warn before export whenever the selected output loses editability or fidelity.
- Add visual regression fixtures for representative native, plugin and custom-canvas types.
