# System Architecture

## Architecture style

Start as a modular monolith with two deployable runtimes:

1. **Next.js web runtime** for UI, authentication integration, server-rendered pages, and lightweight backend-for-frontend operations.
2. **FastAPI Python runtime** for files, data profiling, cleansing, chart recommendation, insights, and export jobs.

A separate worker is introduced only when processing becomes too slow for request/response execution.

## High-level flow

```text
Browser
  |
  v
Next.js App Router
  |-- Public landing
  |-- Authentication UI
  |-- Workspace UI
  |-- Brand editor
  |-- Data review UI
  |-- Chart editor
  |-- Template editor
  |
  +---- PostgreSQL
  +---- S3-compatible object storage
  |
  v
FastAPI Data/Chart API
  |-- Workbook inspection
  |-- Normalization
  |-- Cleaning rules
  |-- Chart recommendation
  |-- Plotly export
  |-- Insight provider abstraction
  |
  +---- Redis/job queue (later)
  +---- Export worker (later)
```

## Why Next.js + TypeScript

- The existing product is HTML/JavaScript-heavy.
- The editor requires rich interaction.
- TypeScript provides contracts for chart specs, layouts, and saved state.
- The App Router supports layouts, nested routes, loading/error boundaries, and server/client component separation.

## Why FastAPI + Python

- Spreadsheet and analytical workflows are stronger in Python.
- Pydantic provides explicit input/output contracts.
- pandas, Polars, PyArrow, and openpyxl cover Excel/CSV, typed tabular processing, and performance.
- Plotly provides interactive HTML-compatible figure specifications and server-side static export.

## Critical boundary

The frontend must never send arbitrary Python code. It sends validated declarative objects:

- dataset reference;
- selected fields;
- cleaning actions;
- chart specification;
- export specification;
- insight request.

## Background processing

Use normal requests for small files and previews. Add a queue for:

- large workbook parsing;
- multi-slide PPTX export;
- bulk chart rendering;
- AI requests with long latency;
- scheduled report generation.
