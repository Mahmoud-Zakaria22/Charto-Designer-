# Chart Type Roadmap

## Migration progress — COMPLETE

All 65 audited prototype chart types now render through `@charto/chart-core`,
and `SUPPORTED_CHART_TYPES` in `packages/chart-core/src/types.ts` matches
`CHART_TYPES` in `@charto/contracts` exactly. A regression test asserts that
equality, so no chart type can be added to the shared contract without a
renderer.

| Wave                          | Count | Status | Types                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ----- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Wave 1 (`TIER_1_CHART_TYPES`) | 13    | DONE   | bar; horizontalBar; line; area; doughnut; pie; scatter; bubble; stackedBar; combo; radar; polarArea; treemap                                                                                                                                                                                                                                                                                                                                                             |
| Wave 2 (`TIER_2_CHART_TYPES`) | 19    | DONE   | groupedBar; varianceBar; percentChange; spaghetti; stackedArea; stackedHorizontal; stacked100; semiDonut; rosePie; nestedDonut; thinRing; waterfall; lollipop; butterfly; dumbbell; bell; bellArea; histogram; histogramBell                                                                                                                                                                                                                                             |
| Wave 3 (`TIER_3_CHART_TYPES`) | 33    | DONE   | Pro analytics (pareto; bulletKpi; marimekko; bumpChart; controlChart; correlation; quartileBox); KPI progress (progressRing; multiRing; gaugeSpeedometer; batteryKpi; thermoKpi; kpiTiles; npsGauge; genderPercent); Creative Lab (creativeArea; sankeyFlow; radialTreemap; heatMap; heatMapMatrix; proHeatMap; radialBurst; radialRace; spiralBar; waffle; orbitBubble; funnel; columnWave; columnCapsule; columnStackedCreative; advancedPie; matrixDots; slopeRibbon) |

Waves 1 and 2 use native Chart.js controllers. Wave 3 has no native
controller, so 30 of its types render through the bounded `chartoCanvas`
overlay on a transparent Chart.js scaffold, and `progressRing`, `multiRing` and
`gaugeSpeedometer` use a native doughnut plus a centred headline. Renderers live
in `packages/chart-core/src/adapters/canvas-analytics.ts`, `canvas-kpi.ts` and
`canvas-creative.ts`; every one receives a single immutable payload derived from
the authorized dataset version and never reads the DOM.

`creativeArea`, `sankeyFlow`, `radialTreemap`, `heatMapMatrix`, `proHeatMap`,
`genderPercent` and `columnCapsule` also publish their own hover hit boxes.

Remaining chart-engine work is no longer about coverage: the PowerPoint export
capability matrix still classifies the 52 non-Tier-1 types by the original
audit, so it needs to be re-examined against the new browser renderers.

## Tier 1 — preserve first

- bar;
- horizontal bar;
- line;
- area;
- pie/doughnut;
- scatter;
- bubble;
- stacked bar;
- combo;
- radar;
- polar;
- treemap.

## Tier 2 — business storytelling

- waterfall;
- Pareto;
- bullet KPI;
- funnel;
- histogram;
- box plot;
- heatmap;
- slope chart;
- bump chart;
- dumbbell;
- lollipop.

## Tier 3 — advanced

- Sankey;
- Marimekko;
- sunburst;
- chord/network;
- calendar heatmap;
- geographic charts;
- small multiples;
- control charts.

Each chart type must include:

- input schema;
- recommendation rules;
- chart help;
- accessibility summary;
- export support matrix;
- test fixtures.
