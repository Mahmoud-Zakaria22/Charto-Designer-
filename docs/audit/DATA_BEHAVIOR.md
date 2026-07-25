# Existing Data Behavior

## Data boundaries in the prototype

The HTML has four overlapping data paths:

1. landing workbook upload;
2. landing paste analysis;
3. Quick Table/manual grid;
4. three-step Data Manager.

There is also an older Excel column-mapping implementation in the script for `excelSheetSelect`, label, value and series controls. The active UI favors the newer Data Manager, but the legacy functions demonstrate intended direct mapping behavior.

All parsing and transformation happens in the browser. Data is not uploaded to a server.

## Accepted inputs

### Files

File inputs advertise:

- `.xlsx`;
- `.xls`;
- `.csv`.

SheetJS reads the selected file as an ArrayBuffer with `cellDates: true`. Dates are converted through locale date strings. The workbook’s `SheetNames` list populates a selector and the chosen sheet is converted to a two-dimensional array using `sheet_to_json` with:

- `header: 1`;
- `raw: false`;
- `defval: ""`.

### Paste

Paste input accepts:

- tab-delimited Excel/Sheets tables;
- quoted CSV;
- comma-delimited rows;
- text separated by runs of spaces.

The parser:

- normalizes line endings;
- drops fully empty lines;
- prefers tabs when any line contains a tab;
- otherwise uses CSV when commas are present;
- handles doubled quotes in CSV fields;
- trims cells.

Formatted numbers remove percent, dollar, comma, non-breaking-space and whitespace characters. Parenthesized values become negative. Unparseable numeric cells become `0`.

## Landing upload and paste behavior

### Workbook

1. User selects an Excel/XLS/CSV file.
2. All sheet names are shown.
3. The first sheet is selected by default.
4. The first 18 rows are copied into the landing paste box as a preview.
5. Apply Sheet sends the entire selected sheet into the workspace paste parser.
6. Status shows detected row count and recommendation.

### Paste

1. User pastes a table.
2. Analyze Data copies it into the workspace.
3. `parsePaste` converts it to the chart row model.
4. A profile and recommendation are generated.
5. Up to five recommendation cards are displayed.
6. Choosing the best chart applies an Executive polish mode and opens the workspace.

## Quick Table

Quick Table reuses the main `pasteBox` and row model. It supports:

- paste and preview;
- direct cell editing;
- adding/removing rows;
- loading the current chart-family sample;
- applying parsed data;
- clearing all rows.

The table exposes an eye control per row so values can be hidden without being deleted.

## Legacy direct column mapping

The older Excel mapping logic:

- defaults the first column to label;
- defaults the second column to value;
- allows an optional series column;
- converts selected columns into `[label, value]` or `[label, value, series]`;
- drops rows without a label or finite first value;
- switches to Combo if a series is chosen while another incompatible mode is active.

This is useful evidence for the future explicit label/value/series mapping UI, even though the active Data Manager is more capable.

## Data Manager workflow

### Step 1 — Add data

- Upload Excel/CSV or paste a table.
- Show sheet selector only for multiple sheets.
- Require at least a header and one data row.
- Remove fully empty rows.
- Auto-advance to column selection after loading.

### Inference

- Header names come from row 1; blanks become `Column N`.
- Numeric inference samples up to 80 data rows.
- A column is numeric when at least 60% of nonblank sampled cells look numeric.
- The default label is the first nonnumeric column, or column 0.
- All other inferred numeric columns become selected values.
- Metadata records numeric status, distinct count and time-like status.
- Time-like status uses values and header terms such as date, month, year, day, week, quarter, time and period.

### Step 2 — Choose columns

- One label/category column;
- one or more value columns;
- optional second breakdown/series column;
- zero or more categorical filters;
- filter value search;
- selected-value chips;
- removal of filters.

Filter distinct values are capped at 200. A series pivot is capped at 12 distinct series.

### Step 3 — Build and analyze

Aggregations:

- Sum;
- Average;
- % Share;
- Count;
- Max;
- Min.

Rows are grouped by label after filters. The series column, when present, is pivoted into value columns. Percentage mode calculates each cell as a nonnegative share of its value-column total.

The preview:

- reports scanned and retained rows;
- shows grouped row count;
- displays at most 100 rows;
- offers a recommended chart plus alternate choices.

Build Chart replaces the current chart-row model with the grouped result, writes a tab-delimited representation back to the workspace, applies the selected chart, closes the modal and records undo history.

## Recommended pivots

The Data Manager can propose up to six pivots:

- first numeric measure over a date/time category;
- total by category;
- share by category;
- average by category;
- category × category two-way pivot;
- count of records by category.

Selecting a pivot changes label/value/series/aggregation settings, chooses its chart when available, and immediately builds the chart.

## Recommendation behavior

The prototype has multiple deterministic recommenders.

### Data Manager (`dmRecommend`)

- percent share with one series → donut;
- three or more series over time → stacked area;
- three or more non-time series → spaghetti lines;
- two series over time → combo;
- two non-time series → grouped bars;
- one series over time → line;
- up to six categories → donut;
- more than 14 categories → lollipop;
- otherwise → column.

### Auto Design (`recommendBestChart`)

- multiple values over time → stacked area;
- exactly two numeric measures and at least eight observations → correlation;
- other multiple-value data → grouped bars;
- signed single-value data → waterfall;
- time-like single-value data → line;
- concentrated positive categories → Pareto;
- three or fewer rows → KPI tiles;
- up to six rows → donut;
- otherwise → column.

It also writes a deterministic title based on trend, dominant category or chart purpose.

### Designer recommendation (`getBestChartRecommendation`)

- numeric first column with at least eight points → histogram + bell;
- at least three series → spaghetti;
- two series → grouped bars;
- more than 14 categories → lollipop;
- up to six positive categories → donut;
- otherwise → column.

### Recommendation-card list (`chartRecommendations`)

Adds candidates based on column count, negative values, row count and trend, then deduplicates and returns four.

These rule sets intentionally demonstrate different contexts, but production should consolidate them behind one tested recommendation contract so the same normalized dataset does not receive contradictory “best” answers.

## Data assistant and validation

The assistant reports:

- detected rows and columns;
- blank-cell count;
- nonnumeric values after the label column;
- a density warning for more than 12 categories;
- recommendation buttons.

Chart compatibility checks can reject unsuitable shapes and show a message on the canvas. This is lightweight validation, not data cleansing.

## Workbook and sheet behavior not present

The prototype does not inspect or preserve:

- hidden sheets;
- Excel tables;
- named ranges;
- merged cells;
- formulas versus calculated values;
- workbook relationships;
- macros;
- protected sheets;
- table/range selection;
- inferred header rows beyond row 1;
- original cell types and formatting.

These belong to the Phase 6 server-side workbook inspection system.

## Cleansing behavior not present

There is no:

- immutable original upload;
- deterministic findings list with severity;
- user approval/rejection of transformations;
- transformation audit;
- missing-value policy;
- date normalization policy;
- duplicate handling;
- outlier treatment;
- normalized dataset identifier;
- Parquet output;
- dataset version history.

Production must not mistake the prototype’s coercion of invalid numbers to zero for approved cleansing.

## Persistence and propagation

- Current rows are in memory.
- Project JSON can download and reload rows plus chart state.
- Saved chart Favorites embed their own row snapshots in localStorage.
- Hidden rows are excluded from rendering and CSV/Excel export.
- Data Manager results overwrite the current chart dataset.
- There is no shared project dataset, dataset ID or chart-to-dataset reference.

## Security, scale and correctness risks

- No MIME/signature validation, file-size limit, malware scanning or macro policy.
- No server-side authorization or tenant isolation.
- Uploaded strings are sometimes interpolated into dynamic HTML without escaping.
- Full worksheets are loaded into browser memory.
- Locale date conversion is ambiguous.
- Invalid numeric text becoming zero can silently change meaning.
- Percentage parsing drops `%` but does not preserve semantic type.
- Currency handling is dollar-centric.
- CSV delimiter detection is simplistic.
- Formula injection must be considered for future CSV/XLSX exports.
- The “handles large sheets” copy is not backed by streaming, workers or bounded ingestion.
- Data samples, previews and pivots use hard caps that are not surfaced as a formal contract.

## Migration requirements

- Preserve file, paste, workbook/sheet and explicit mapping affordances.
- Move trusted parsing/profiling to the Python data pipeline.
- Keep original uploads immutable.
- Return bounded, escaped previews.
- Use explicit normalized dataset versions.
- Require user approval for destructive cleansing.
- Keep chart styling out of Data Setup.
- Make recommendation input a normalized profile, not raw uploads.
- Retain deterministic operation when AI is disabled.
