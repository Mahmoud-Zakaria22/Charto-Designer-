# Charto Designer — Product Direction and Architecture

This document is the living reference for what Charto Designer is and how it's built. For current capability and what's actively being worked on, see `STATUS.md`; for project history, see `CHANGELOG.md`. This file no longer describes a phase-gated execution process — the initial build (all phases through production readiness) is complete; work now proceeds iteratively.

---

# 1. Product Direction

Charto Designer transforms spreadsheet data into professional, on-brand charts, dashboards, and PowerPoint presentations.

The production application builds on the original prototype rather than restarting the design.

## Concepts that must be preserved

- Charto Designer logo and identity.
- Existing landing-page hero concept and hero chart showcase.
- Navy, teal, aqua, gold, and coral brand palette.
- Existing chart styles and visual presets.
- Chart element controls, undo/redo, chart help and explanation, Auto Design.
- Saved chart history and dashboard builder.
- Excel/CSV import and copy-and-paste table input.
- PowerPoint, image, dashboard, and HTML export concepts, including editable PowerPoint charts where supported and high-resolution fallback for creative charts.

## Read-only reference files

```text
00_reference/
├── inspiration.html
└── customer_journey_map.png
```

These are references only. Never overwrite, refactor, rename, or delete them.

---

# 2. Recommended Technology Stack

| Area | Recommended technology | Responsibility |
|---|---|---|
| Web framework | Next.js App Router | Application pages, routing, layouts, server components |
| Frontend language | TypeScript | Typed UI, editor state, shared contracts |
| UI framework | React | Interactive application interface |
| Styling | CSS Modules with design tokens | Preserve and extend Charto visual identity |
| Client editor state | Zustand | Chart editor, canvas, panel and undo/redo state |
| Server state | TanStack Query | Projects, datasets, charts, templates and jobs |
| Forms | React Hook Form + Zod | Validated forms and settings |
| Drag and drop | dnd-kit | Presentation canvas and sortable elements |
| Browser chart engine | Chart.js | Primary interactive chart editor |
| Python API | FastAPI | Data processing, chart recommendations, insights and exports |
| Python validation | Pydantic | API request and response contracts |
| Spreadsheet compatibility | pandas | General CSV and Excel operations |
| High-performance data processing | Polars | Large typed transformations |
| Data interchange | PyArrow and Parquet | Efficient normalized dataset storage |
| Excel workbook inspection | openpyxl | Tables, sheets, merged cells, hidden sheets and workbook metadata |
| Advanced Python charts | Plotly | Advanced interactive and server-generated charts |
| Static chart export | Kaleido | PNG, SVG and PDF rendering from Plotly |
| Specialized static charts | Matplotlib | Only when Plotly is not suitable |
| Database | PostgreSQL | Users, projects, chart versions, templates and jobs |
| Python ORM | SQLAlchemy 2 | Database models |
| Database migrations | Alembic | Controlled schema migrations |
| File storage | S3-compatible object storage | Not yet adopted — uploads/logos/templates/exports currently use bounded PostgreSQL storage; see `STATUS.md` |
| Background jobs | Redis with Celery or RQ | Heavy workbook and export operations |
| Frontend tests | Vitest and React Testing Library | Components and UI logic |
| End-to-end tests | Playwright | Full customer journeys |
| Backend tests | pytest | Data processing, APIs and exports |
| Monorepo | pnpm workspaces and Turborepo | Coordinated frontend, backend and packages |

---

# 3. Main Architecture

```text
User Browser
    |
    v
Next.js Web Application
    |
    |-- Landing and authentication
    |-- My Co-Workspace
    |-- Brand Setup
    |-- Data Setup interface
    |-- Auto Charts
    |-- Manual Chart Editor
    |-- Templates and Presentation Canvas
    |-- Export and Insight settings
    |
    +---------------- PostgreSQL
    |
    +---------------- Object Storage (not yet adopted)
    |
    v
FastAPI Python Service
    |
    |-- Workbook inspection
    |-- Data profiling
    |-- Deterministic cleansing
    |-- Dataset normalization
    |-- Chart recommendation
    |-- Deterministic insights
    |-- Plotly rendering
    |-- API and local LLM integration
    |-- Export orchestration
    |
    v
Background Worker
    |
    |-- Large workbook processing
    |-- Multi-slide PowerPoint export
    |-- Bulk chart rendering
    |-- Long-running insight requests
```

---

# 4. Critical Separation of Responsibilities

These boundaries are deliberate and load-bearing — most re-coupling incidents in project history trace back to violating one of these.

## 4.1 Data Setup

The Data Setup feature owns: file upload, pasted data, workbook review, sheet selection, table/range detection, column mapping, data profiling, cleansing findings, cleansing approval, normalized dataset versions.

It must not contain: chart colors, chart styles, templates, animation, presentation layout controls.

## 4.2 Chart Design

The Chart Design feature owns: chart type, axis mapping, visual preset, palette, legend, labels, grids, chart element visibility, title and subtitle, chart preview, saved chart versions.

It receives a normalized dataset. It must not parse Excel files directly.

## 4.3 Template Design

The Template Design feature owns: presentation templates, slide canvas, text, icons, shapes, saved charts, design elements, PowerPoint export.

It must not contain workbook parsing or cleansing logic.

---

# 5. How We Work Now

The initial build used a strict multi-agent phase-gate process (see `CHANGELOG.md` for that history). That process existed to coordinate multiple autonomous agents with no shared memory. It's no longer the working pattern — development is now iterative, with `STATUS.md` and `CHANGELOG.md` as the lightweight source of truth instead of generated task registries and per-phase sign-off ceremony.

Ground rules that still apply:

- Keep Data Setup, Chart Design, and Template Design boundaries intact (Section 4).
- Never edit `00_reference/**`.
- Update `STATUS.md` and/or `CHANGELOG.md` when something material ships.
- See `AGENTS.md` for the short operating checklist.
