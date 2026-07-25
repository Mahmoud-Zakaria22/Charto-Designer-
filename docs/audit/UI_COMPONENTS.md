# Existing UI Components and Controls

## Navigation and page shell

The fixed 76 px top bar contains:

- Charto Designer logo button returning to the hero;
- Brand Elements;
- Add Data;
- Resources;
- Workspace;
- Launch App.

Navigation between landing sections is stateful: only one `.landing-slide` is displayed, the matching nav link becomes active, and the page scrolls smoothly to the top. The Workspace and Launch App links jump to the chart studio.

There is no pricing, account menu, login form or authentication behavior in the HTML. Login appears only in the customer-journey image.

## Landing components

### Hero

- Brand badge;
- headline “Design less. Impress more.”;
- presentation-ready value proposition;
- Start creativity CTA;
- Animated charts, Brand-ready visuals and Built for presentations benefit cards;
- circular chart showcase with metrics for Ready, Colors and PPT Export;
- “Powered by Analytics team” label.

### Brand Elements

- Multiline HEX input;
- Apply Palette and Reset;
- six editable color swatches;
- Add data and Start design actions;
- live palette count/primary metrics;
- cursor-responsive animated wave canvas;
- one-color seed control in the workspace that generates a harmonious six-color palette;
- brand-color lock that prevents presets from replacing project colors.

### Add Data

- Excel/XLS/CSV file input;
- workbook sheet selector;
- Apply Sheet;
- paste textarea;
- Analyze Data;
- Open Workspace;
- recommendation cards;
- Open Data Manager;
- links back to Brand Elements and forward to Resources.

### Resources

- Primary and accent color pickers;
- stroke size and PNG size;
- tabs for transparent icons, local icon folder, local comment-shape folder, PNG frames, color palettes and favorites;
- folder import using `webkitdirectory`;
- local favorite-asset upload, download, delete and clear;
- PNG sizes of 512, 1024 and 2048 px;
- workspace PPT assets: Comment Card, Quote Block, Pointer Callout, Ribbon Note and Insight Badge;
- asset fill, text color, shadow, title and body controls;
- Copy PNG and Export PNG.

## Studio layout

The studio is a three-zone editor plus a narrow navigation rail:

1. **Left rail/panel** — Gallery, Templates, Favorites and Resources.
2. **Center stage** — toolbar, scaled canvas and live chart card.
3. **Right inspector** — Style, Polish and Story.

At desktop widths, the studio is sticky below the top bar and fills the remaining viewport. At widths below 960 px it becomes a wrapped, document-flow layout.

## Left rail and panels

### Chart Gallery

- Search;
- intent-grouped chart cards;
- active-chart outline;
- chart selection;
- per-card Save.

### Templates

- KPI Ring;
- Stacked Bars;
- Waterfall Bridge;
- Lollipop Ranking;
- Executive Donut;
- Combo Trend.

These are chart setup shortcuts, not imported presentation templates.

### Favorites

- Save Current;
- Clear;
- Download PPT;
- Download HTML;
- Build Dashboard;
- search saved charts;
- thumbnail cards with Open, Rename, Copy and Delete.

### Resources

The workspace resource panel exposes five configurable PPT note/badge shapes and transparent PNG copy/download.

## Center toolbar

- Undo;
- Redo;
- master Data panel toggle;
- zoom: 95%, 82%, 70%, 55%;
- keyword command input;
- stage label;
- Auto-design;
- Explain chart;
- Elements Control;
- Save;
- Download menu.

The Download menu contains transparent PNG, clipboard PNG, PPTX, Excel and CSV.

## Chart canvas

The exported chart card contains:

- editable title and subtitle;
- type badge;
- live chart canvas;
- compatibility notice;
- SVG annotation layer;
- KPI footer with Total/Average, Highest Value and Data Points;
- optional element-control overlay.

Canvas presets:

| Preset | Logical size | Use |
|---|---:|---|
| PPT 16:9 | 1120 × 630 | Widescreen slides |
| PPT 4:3 | 960 × 720 | Standard slides |
| Square | 900 × 900 | Square output |
| Story | 720 × 1280 | Portrait/social story |

## Chart controls

The following controls form the prototype's complete manual chart-control surface.

### Design presets

Nine presets are defined:

| Preset | Theme |
|---|---|
| Glass Aqua | Glass |
| Executive | White |
| Editorial | White |
| Fintech | Dark |
| Pastel Modern | Glass |
| Dark Glow | Dark |
| Print Minimal | White |
| Bold Pop | Glass |
| Creative Lab | Dark |

When brand lock is active, choosing a preset changes the visual treatment without replacing the current brand palette.

### Palette

- Lock charts to brand colors;
- brand seed color;
- Build palette;
- six color inputs;
- Paste HEX;
- Reset.

### Labels and shape

- Label position: Outside, Inside, Center;
- Label shape: None, Pill badge, Box badge, Outline, Circle;
- Bar radius;
- Column width range, 20–140;
- Column shape: Rounded, Square, Pill, Bubble cap, Curly soft, Beveled, Tapered, Diamond cap, Glass shine;
- Label shadow: None, Soft, Glow;
- Chart shadow: Soft, None, Medium, Strong, Glow, Floating, Cinematic, Neon;
- Color fill: Solid or Gradient.

### Visibility

- Data labels;
- Legend;
- Grid lines;
- X axis;
- Y axis;
- KPI footer.

### Design quality

A generated quality list flags presentation issues based on the current chart, data density and settings.

## Chart element controls

Elements Control overlays eye buttons on:

- title;
- subtitle;
- type badge;
- KPI footer;
- X axis;
- Y axis;
- legend;
- data labels;
- grid lines;
- individual chart data items.

Core elements toggle their corresponding controls or a hidden-parts set. Individual items toggle their source-row visibility. Hidden items remain available as stacked eye controls so the user can restore them. Element-control UI is hidden during image capture.

## Data UI

### Master Data panel

- title and subtitle;
- Data Manager;
- Quick Table;
- data-assistant validation/recommendations;
- Load Sample;
- Clear.

### Quick Table

- paste area;
- parsed preview;
- spreadsheet-like editable grid;
- Apply Table;
- Load Sample;
- Clear;
- Add Row;
- Remove Row;
- Done.

### Data Manager

Three-step modal:

1. Upload Excel/CSV or paste a table, then choose a sheet.
2. Choose label, one or more value columns, optional series and filters.
3. Choose Sum, Average, Share, Count, Max or Min; inspect recommended pivots, recommendation reason and a 100-row preview; then build the chart.

## Auto Design

Auto Design is deterministic and local:

1. profiles visible rows;
2. chooses one chart type from column count, label pattern, signed values, row count and concentration;
3. changes chart type without replacing data;
4. generates an insight-style title and an “Auto-designed from your data” subtitle;
5. generates deterministic insights;
6. explains the choice in a toast;
7. pushes an undo snapshot.

It is labeled as AI-assisted in comments but does not call a model or API.

## Chart Help

The explainer modal contains:

- chart family/type kicker;
- name;
- What it is;
- How to read it;
- When to use it;
- When to avoid it;
- paste-ready data format;
- Load this sample.

The Explain Chart button receives a complex-chart highlight when a dedicated guide exists. Escape closes the help, Quick Table, Data Manager and Dashboard modals.

## Undo and redo

Snapshots include chart type, mode, preset, palette, brand lock, rows, hidden rows, hidden parts, annotations, canvas preset, title/subtitle, label and shape controls, zoom and all visibility controls.

- Maximum history: 60 snapshots.
- New changes truncate the redo branch.
- Buttons enable/disable based on position.
- Shortcuts: Ctrl/Cmd+Z, Ctrl/Cmd+Y and Ctrl/Cmd+Shift+Z.
- Shortcuts are ignored while an input, textarea or select has focus.
- History is session-memory only and is not the same as saved Favorites.

## Polish and story tools

### Polish

- Chart Doctor score and diagnosis;
- Clean Executive;
- Bold Creative;
- Fix My Chart;
- Insight Title;
- Executive Title;
- Best Chart;
- Presentation Layout;
- Dense Data Cleanup;
- Add Story Callout;
- Export Preflight;
- polish notes.

### Story

- Threshold Line;
- Callout Label;
- Trend Arrow;
- Range Band;
- Highlight Max;
- Highlight Min;
- Key Insight;
- Trend Delta;
- deterministic insight generation and copy;
- active annotation list and Clear All.

## Command input

The regex dispatcher recognizes commands for common and creative chart types, resources, Excel export, PNG copy, dark/creative presets, save, insight, max and quality. It is a convenience layer, not a natural-language model.

## Responsive and accessibility observations

Responsive breakpoints exist at 1150, 960, 820, 780, 720 and 620 px. The exported HTML adds a 980 px breakpoint and print styles.

Preserve:

- desktop information density;
- mobile single-column landing and Data Manager flows;
- sticky/fixed spatial model where practical;
- clear active states and visible chart feedback.

Improve later:

- complete keyboard traversal and focus management;
- modal focus trap and return-focus behavior;
- semantic labels for generated icon controls;
- chart text alternatives/data table access;
- global reduced-motion handling;
- contrast validation for user-entered palettes;
- non-`webkitdirectory` folder fallback;
- status messages announced to assistive technology.
