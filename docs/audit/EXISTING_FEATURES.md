# Existing Features Audit

## Audit scope and source integrity

Phase 0 audits the current prototype without changing it. The findings in this folder are based on:

- `00_reference/inspiration.html` — 730,013 bytes, 19,572 lines, SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5`.
- `00_reference/customer_journey_map.png` — 1,561,520 bytes, SHA-256 `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
- Rendered evidence captured at 1600 × 1000 in `docs/audit/screenshots/`.

Both source files are protected, read-only references. No production code was created in Phase 0.

## Executive summary

The inspiration HTML is a working, browser-only prototype rather than a static mockup. It combines landing pages, brand controls, spreadsheet parsing, deterministic chart recommendations, a large Chart.js and custom-canvas chart library, an editor, local chart history, a dashboard compositor, annotations, insights, resources, and multiple export paths in one file.

The prototype depends on six CDN libraries:

- Chart.js 4.4.1;
- chartjs-plugin-datalabels 2.2.0;
- html2canvas 1.4.1;
- PptxGenJS 3.12.0;
- chartjs-chart-treemap 2.3.0;
- SheetJS/XLSX 0.18.5.

All state is in memory, downloaded files, or browser `localStorage`. There is no authentication, server, database, object storage, multi-user authorization, autosave service, upload security boundary, cleansing approval flow, or durable project workspace yet.

## Capability inventory

| Area | Current behavior | Maturity |
|---|---|---|
| Brand identity | Charto name, segmented-C logo concept, six-color chart palette, navy/teal/aqua/gold/coral visual language | Visual concept is strong; referenced logo asset is missing |
| Landing navigation | Brand Elements, Add Data, Resources, Workspace, Launch App | Working single-page navigation |
| Hero | “Design less. Impress more.” copy, animated circular chart showcase, metrics, CTA and feature cards | Working CSS/HTML presentation |
| Brand Elements | Paste HEX colors, edit swatches, reset, build a palette from one seed color, lock charts to brand colors, live animated color waves | Working browser state |
| Add Data | Excel/XLS/CSV upload, workbook sheet selection, paste table, analyze and recommend charts | Working client-side prototype |
| Resources | Recolorable icons and frames, palette presets, folder import, browser-saved favorite assets, transparent PNG copy/download | Working with browser/API limitations |
| Chart gallery | 62 visible gallery entries; 65 total type identifiers across 16 families | Working, with a mix of Chart.js and custom canvas |
| Templates | KPI Ring, Stacked Bars, Waterfall Bridge, Lollipop Ranking, Executive Donut, Combo Trend | Working preset loaders, not PPT template import |
| Manual editor | Title, subtitle, palette, presets, labels, shapes, shadows, axes, legend, grid, KPI footer, chart sizing and zoom | Working |
| Element controls | On-canvas eye controls for title, subtitle, badge, KPI footer, axes, legend, labels, grid and individual data rows | Working |
| Auto Design | Deterministic chart selection, generated title/subtitle, deterministic insights and toast explanation | Working; no AI provider is involved |
| Chart Help | Default guide plus 21 dedicated complex-chart guides, with “what,” “how to read,” “when,” “avoid,” and sample data | Working |
| Undo/redo | In-memory snapshots, toolbar buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Y and Cmd/Ctrl+Shift+Z | Working, capped at 60 snapshots |
| Data recommendations | Multiple deterministic recommendation functions for landing, editor and Data Manager | Working but inconsistent rules across surfaces |
| Saved charts | Save, search, open, rename, duplicate, delete, clear; full chart state and thumbnail stored locally | Working in one browser, capped at 36 |
| Dashboard builder | Composes up to 16 saved-chart thumbnails into auto/2/3/4-column dashboard; title editing; PNG/PPT export | Working transient compositor; dashboard itself is not saved |
| Single PNG | Three-times-scale transparent chart-card capture and download | Working when html2canvas is available |
| Clipboard PNG | Clipboard write when supported, otherwise downloads the PNG | Working with permissions/fallback |
| Single PPTX | Native editable PowerPoint charts for supported types; high-resolution image fallback for other types | Working with classification and messaging gaps |
| Saved charts PPTX | One image-based slide per saved chart; transparent or white-background choice | Working; all slides are flattened images |
| Dashboard PPTX | One dashboard image on one widescreen slide | Working; flattened image |
| Editable HTML | Exports saved chart state into a standalone editor-like HTML document with chart selection, editing, PNG and re-download | Working online; depends on CDN and supports a reduced type set |
| CSV and Excel output | Visible rows exported as quoted CSV or an HTML table with `.xls` extension | Working, but `.xls` is not a native workbook |
| Project file | Downloads/loads a JSON snapshot of chart data and settings | Working manual file persistence |
| Story controls | Threshold, callout, trend and band annotations; smart max/min/insight annotations | Working |
| Insights | Deterministic summaries from current values; copy and clear controls | Working; not LLM-backed |
| Chart Doctor | Presentation-readiness score, diagnosis, one-click executive/creative/fix polish, smart titles, recommendations, export preflight | Working heuristic tools |
| Command input | Natural-ish keyword commands for chart selection, presets, save, insights, resources, Excel export and quality | Working regex command dispatcher |

## Landing-page sections

The application shows one landing slide at a time:

1. **Hero (`landing-hero`)** — brand promise, CTA, animated chart showcase and three product benefits.
2. **Brand Elements (`tools-landing`)** — HEX palette lab and cursor-responsive color-wave canvas.
3. **Add Data (`landing-data`)** — workbook upload, sheet selector, paste area, recommendation cards and Data Manager launcher.
4. **Resources (`landing-resources`)** — icon, frame, palette, local-folder and favorite-asset libraries.
5. **Workspace (`designer-app`)** — the persistent chart studio below the landing slides.

The journey-map image adds future product concepts that are not implemented in the HTML: email/password login, Brand Setup with company logo upload, cleansing approval, template import, API/local-LLM settings, and a persistent My Co-Workspace.

## Other behavior that must not be lost

- Hidden data rows are excluded from charts and CSV/Excel exports.
- Invalid chart/data shapes display an in-canvas compatibility notice rather than rendering a misleading chart.
- Canvas presets preserve distinct output shapes: PPT 16:9 (1120 × 630), PPT 4:3 (960 × 720), square (900 × 900), and story (720 × 1280).
- Chart state includes hidden rows, hidden chart parts, annotations, canvas preset, palette lock and visual controls.
- Brand-seed color generation creates a six-color palette rather than applying one flat color.
- Saved chart export temporarily reopens each saved state, waits for render, captures it, then restores the previous editor state.
- Creative charts use a custom Chart.js after-draw canvas path and hover regions, not separate DOM mockups.
- Resource favorites are persisted separately from chart favorites.
- PNG capture hides the on-canvas element-control overlay.
- PowerPoint image placement preserves captured aspect ratio.
- Auto Design and deterministic insights work without an AI service.

## Migration inventory

| Existing concept | Preservation requirement | Later owner |
|---|---|---|
| Logo treatment and palette | Reconstruct from the customer-journey image and approved assets; do not use the broken prototype path | Phase 2 design system |
| Landing hero and circular chart showcase | Preserve the concept, hierarchy, chart motion and premium visual density | Phase 3 |
| Brand palette lab and brand lock | Convert to project Brand Pack plus chart-level overrides | Phases 2 and 5 |
| Browser file/paste flows | Move parsing, profiling and security-sensitive work behind the data boundary | Phases 6–8 |
| 65 chart types and 9 presets | Preserve inventory and prioritize through the chart roadmap; do not silently remove types | Phases 9–13 |
| Deterministic recommendations | Consolidate the current divergent rules into one tested recommendation service | Phase 11 |
| Manual editor and element eyes | Preserve editor affordances in typed chart state | Phases 10 and 13 |
| Chart Doctor, annotations and insights | Preserve as deterministic editor/story features before optional AI | Phases 13 and 18 |
| Saved charts and dashboard | Replace localStorage with authorized persistence and saved dashboard state | Phase 14 |
| Resources and PPT assets | Preserve transparent asset workflows; decide storage and licensing | Phases 5, 15–17 |
| Editable/native PPT behavior | Define capabilities from the shared chart spec; surface fallback before export | Phase 17 |
| Editable HTML | Preserve portability while eliminating mandatory external CDN dependence where practical | Phase 17 |
| Project JSON | Migrate to full project persistence and explicit import/export compatibility | Phase 20 |

## Known technical and product risks

1. **Missing logo asset.** The HTML references `Design elements and branding/ChatGPT Image May 8, 2026, 07_40_39 PM (1).png`, which is absent. Rendered screenshots show broken alt text.
2. **Monolithic coupling.** CSS, page markup, chart algorithms, state, local persistence, data parsing and exports are inseparable in one 730 KB file.
3. **CDN hard dependency.** A failed CDN load can prevent initialization; the exported editable HTML also requires Chart.js CDNs.
4. **No security boundary.** Files are parsed in the browser without size, signature, malware, macro or tenant controls.
5. **Local-only persistence.** Chart history and resource favorites are browser-specific, quota-limited and unauthenticated.
6. **Recommendation drift.** `chartRecommendations`, `recommendBestChart`, `getBestChartRecommendation` and `dmRecommend` use different rules and can disagree.
7. **Export truth gap.** Seven chart types silently fall back to PowerPoint images without the image-only warning. The UI also says “2-slide editable PowerPoint,” while the current single-chart function creates one slide.
8. **Partial reduced-motion support.** The interactive brand-wave canvas respects reduced motion, but most of the 67 CSS keyframe animations remain active.
9. **Accessibility gaps.** Many icon buttons rely on `title`, modal focus is not trapped, dynamically generated controls do not consistently expose accessible names, and chart meaning is primarily visual.
10. **Unescaped dynamic markup.** Some imported labels and filter values are written into `innerHTML`; production migration must treat uploaded content as untrusted.
11. **Large-data limits are informal.** Numeric inference samples 80 rows, filter values cap at 200, pivot series cap at 12, previews cap at 100, dashboards cap at 16 and local chart history caps at 36; these are UI bounds, not a scalable data pipeline.
12. **Dashboard is not a saved object.** It is reconstructed from current favorite thumbnails and loses layout/title state after closing or reloading.
13. **HTML creative fallback is approximate.** Advanced chart concepts become standard editable charts outside the main app, so visual fidelity is not preserved.
14. **Undefined animation references.** `paletteLineDraw`, `paletteSparkRun` and `paletteDotPulse` are used but have no matching `@keyframes`.

## Phase 0 preservation decision

The prototype and journey map remain immutable evidence. Phase 1 may scaffold the SaaS foundation only after the orchestrator reviews these audits. Phase 1 must not reinterpret this audit as permission to redesign or begin feature migration.
