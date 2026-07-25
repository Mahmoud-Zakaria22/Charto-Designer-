# Existing Export Behavior

## Export surface matrix

| Source | Output | Current implementation | Editability/fidelity |
|---|---|---|---|
| Current chart | PNG download | `html2canvas` captures the complete export card at scale 3 with transparent background | Pixel image; title, chart and KPI footer included |
| Current chart | Copy PNG | Writes transparent PNG blob through Clipboard API; downloads instead if unsupported/failing | Pixel image |
| Current chart | PPTX | One 16:9 slide through PptxGenJS | Native chart for 16 types; image fallback otherwise |
| Current data | CSV | Quoted headers and visible rows, `chart_data.csv` | Editable tabular text |
| Current data | Excel | Escaped HTML table served as `application/vnd.ms-excel` with `.xls` extension | Excel-readable, not a native XLS/XLSX workbook |
| Current project | JSON | Downloads chart data, colors, hidden state, annotations, canvas and visual settings | Reloadable by the prototype |
| Saved favorites | PPTX | Captures every saved chart at scale 2 and creates one widescreen slide per chart | All charts flattened to images |
| Saved favorites | HTML | Embeds saved states into an editor-like HTML file | Editable subset; requires external Chart.js CDNs |
| Dashboard | PNG | Captures dashboard board with white background at scale 2 | Flattened dashboard image |
| Dashboard | PPTX | Places the dashboard capture on one 16:9 slide | Flattened image |
| PPT asset | PNG/copy | Captures one configured note/badge at scale 3 with transparent background | Pixel asset |
| Landing resource | PNG/copy | Renders SVG icons/frames into requested 512/1024/2048 px transparent PNG | Pixel asset |

## PNG behavior

`captureChartCanvas` captures `#exportArea`, not only the raw Chart.js canvas. The result includes:

- title;
- subtitle;
- type badge;
- chart;
- annotations;
- KPI footer.

The capture:

- defaults to scale 3;
- makes document, body, export area, card and chart canvas transparent;
- removes card shadow;
- hides the chart-element eye overlay;
- uses CORS-aware rendering.

The filename is a lowercased, underscored version of the title. Clipboard copy uses `ClipboardItem` when available and falls back to download.

## Single-chart PPTX behavior

The current implementation creates **one** 16:9 slide.

### Native editable path

For supported types, it:

- creates a white slide;
- adds title and optional subtitle as editable slide text;
- creates a native PowerPoint chart object;
- uses current palette and label/legend/axis visibility;
- adds the note “Editable chart — right-click → Edit Data to change the numbers.”

Supported editable types:

`bar`, `horizontalBar`, `line`, `area`, `pie`, `doughnut`, `thinRing`, `radar`, `scatter`, `bubble`, `combo`, `pareto`, `bulletKpi`, `stackedBar`, `stackedHorizontal`, `stacked100`.

The native PowerPoint version preserves data editability, not perfect visual parity. Custom bar shapes, CSS card treatments, shadows, annotations, KPI footer and some browser-specific styling are not represented in the native chart object.

### Advanced-chart image fallback

When no native PowerPoint configuration exists, it:

- captures the chart card at scale 3 as transparent PNG;
- fits it inside a 9.4 × 4.95 inch slide box;
- preserves image aspect ratio;
- adds a visible slide warning that the chart is a high-resolution image and must be edited in Charto Designer.

### Warning defect

The editor warning is controlled by `PNG_ONLY_TYPES`, but actual fallback is controlled by whether `buildNativeChart` returns a configuration. Seven types therefore become images without the warning:

- grouped comparison;
- variance;
- percent change;
- spaghetti lines;
- stacked area;
- histogram;
- histogram + bell.

The production capability matrix must derive both export behavior and UI messaging from one source.

### Copy mismatch

The sidebar describes “2-slide editable PowerPoint,” and the toolbar says “Designed slide plus editable backup.” The current function creates one slide, choosing either the native chart or the image fallback. This text/behavior mismatch must not be carried forward.

## Saved-chart PPTX behavior

The Favorites exporter:

1. asks for a transparent or background mode;
2. rehydrates each saved state;
3. waits for chart animation/render, with a 1.2-second timeout fallback;
4. captures at scale 2;
5. restores the editor state;
6. creates one `LAYOUT_WIDE` slide per capture;
7. centers each image while preserving aspect ratio;
8. adds slide notes containing saved chart name and type;
9. reports partial capture failures.

Despite single-chart native support, **all saved-chart slides are images**.

## Dashboard export

The dashboard is a generated board of saved-chart thumbnails.

- PNG: white-background board capture at scale 2.
- PPTX: the same capture placed on a single white 16:9 slide.
- The selected auto/2/3/4-column layout and title affect the rendered board.
- The dashboard itself is not persisted as an editable document.
- Dashboard charts are thumbnail images and are not native PowerPoint chart objects.

## Editable HTML behavior

The Favorites HTML export embeds all saved chart state into `window.CHARTO_SAVED_CHARTS` and generates a three-column application:

- saved chart selector;
- chart preview;
- editor for title, subtitle, chart type, data and six colors.

It supports PNG, clipboard PNG and downloading an updated editable HTML file. It includes responsive and print styles.

The exported editor lists 15 chart choices:

`bar`, `groupedBar`, `varianceBar`, `percentChange`, `horizontalBar`, `line`, `area`, `stackedArea`, `pie`, `doughnut`, `polarArea`, `stackedBar`, `stackedHorizontal`, `stacked100`, `heatMapMatrix`.

Advanced types are approximated by standard editable renderers outside the main app. This is a portability fallback and may not visually match the saved chart.

The file is not fully offline/standalone because it loads Chart.js and chartjs-plugin-datalabels from jsDelivr.

## CSV and Excel behavior

- Only visible, non-hidden rows are exported.
- CSV quotes every cell and doubles embedded quotes.
- The Excel path HTML-escapes values and writes an HTML table with an `.xls` name.
- The output does not preserve workbook sheets, original cell types, formulas, formatting, tables, ranges or source-file metadata.

## Project JSON behavior

Project export includes:

- mode and chart type;
- palette;
- rows;
- hidden rows and chart parts;
- canvas preset;
- annotations;
- title/subtitle;
- theme;
- column width/shape;
- bar radius;
- label shape/shadow;
- chart shadow and color fill.

Project load performs basic JSON parsing and restores these fields. It does not validate a versioned schema, authenticate ownership or preserve every inspector setting.

## Failure and user-feedback behavior

- PPT and dashboard errors use alerts and restore disabled buttons.
- Clipboard failure falls back to PNG download.
- Saved-chart exports can complete partially and list failed chart names.
- Export preflight checks title, labels, colors, sizing and known export risk.
- There is no background job, retry queue, export history, progress API or server-side recovery.

## Migration requirements

- Define export capabilities in the shared chart specification.
- Preserve transparent-background choice and aspect ratio.
- Keep supported PowerPoint charts editable.
- Warn before every fidelity/editability downgrade.
- Test native PPT data editability and visual fallback separately.
- Replace fake `.xls` output with a real workbook format or label it accurately.
- Decide whether HTML exports must work offline and bundle required runtime assets accordingly.
- Persist export jobs/history and move heavy multi-chart exports to workers.
- Include annotations, KPI footer and card styling intentionally rather than accidentally dropping them from native PPT.
- Add golden fixtures for every export class, including portrait and square canvases.
