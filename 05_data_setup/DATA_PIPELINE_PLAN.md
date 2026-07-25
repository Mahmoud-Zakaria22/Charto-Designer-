# Data Setup and Processing Plan

## Principle

Data preparation is a separate product area and a separate code boundary. It must not be mixed into the chart design UI.

## Supported input paths

### Copy and paste

- detect tab, comma, semicolon, or pipe delimiter;
- preview parsed table;
- identify likely header;
- infer column types;
- allow user correction.

### Excel/CSV upload

- validate extension, MIME type, signature, size, and workbook safety;
- store original file immutably;
- inspect workbook;
- detect visible sheets;
- detect Excel tables and named ranges;
- detect contiguous data regions;
- show sheet/table/range choices;
- show row/column preview.

### Downloadable data templates

Create templates for:

- category comparison;
- time series;
- multi-series;
- part-to-whole;
- distribution;
- correlation;
- KPI vs target;
- waterfall;
- Sankey/network;
- Pareto.

Each template includes:

- example rows;
- required columns;
- optional columns;
- accepted types;
- chart recommendations;
- common errors.

## Recommended Python libraries

### pandas

Use for compatibility, Excel/CSV ingestion, broad tabular operations, and user-facing analytical logic.

### Polars

Use for larger normalized datasets, fast typed transformations, and lazy execution.

### PyArrow

Use as the interchange layer and for Parquet storage.

### openpyxl

Use for workbook metadata, tables, merged cells, hidden sheets, styles, and formulas where required.

### python-calamine or equivalent optional adapter

Evaluate for fast multi-format Excel reading, but do not make it mandatory until benchmarked.

## Processing stages

1. upload validation;
2. workbook inspection;
3. source selection;
4. raw extraction;
5. header detection;
6. schema inference;
7. profiling;
8. cleaning findings;
9. user approval;
10. normalization;
11. Parquet persistence;
12. chart feature extraction.

## Immutable data rule

Never overwrite the original upload. Every cleaning result becomes a new dataset version.

## Performance rules

- preview uses a bounded sample;
- full processing happens server-side;
- large jobs become asynchronous;
- row and file limits are plan-dependent;
- memory use is bounded;
- formulas are not executed.
