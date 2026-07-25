# Inspiration File Inventory

The source file is a large working prototype, not merely a mockup.

## Existing dependencies observed

- Chart.js;
- chartjs-plugin-datalabels;
- html2canvas;
- PptxGenJS;
- chartjs-chart-treemap;
- SheetJS/XLSX.

## Existing capabilities to preserve or migrate

- Charto logo image and top navigation;
- landing hero;
- brand elements section;
- Excel/CSV upload;
- pasted table analysis;
- sheet selection;
- data-to-workspace synchronization;
- extensive chart library/help content;
- auto-design;
- chart presets;
- chart element visibility;
- undo/redo;
- command input;
- saved chart history;
- dashboard builder;
- PNG/PPTX/HTML exports;
- editable native PPT charts where possible;
- high-resolution image fallback for complex charts.

## Migration warning

The inspiration file combines CSS, markup, state, data parsing, chart rendering, export, and persistence in one place. Production implementation must preserve behavior while splitting these responsibilities.
