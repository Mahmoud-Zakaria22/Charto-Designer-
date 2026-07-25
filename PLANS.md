# Charto Designer — Phased AI Execution Plan

## 1. Purpose

This document controls the implementation of **Charto Designer** as a production SaaS application.

The AI must **not implement the entire application in one execution**. Work must be completed phase by phase. At the end of every phase, the assigned agent must:

1. complete only the approved scope;
2. run the required validation;
3. update the progress table;
4. write a handoff;
5. create a Git checkpoint;
6. stop and wait for approval before starting the next phase.

---

# 2. Product Direction

Charto Designer transforms spreadsheet data into professional, on-brand charts, dashboards, and PowerPoint presentations.

The production application must build on the current prototype rather than restart the design.

## Existing concepts that must be preserved

- Charto Designer logo and identity.
- Existing landing-page hero concept.
- Hero chart showcase.
- Navy, teal, aqua, gold, and coral brand palette.
- Existing chart styles and visual presets.
- Chart element controls.
- Undo and redo.
- Chart help and explanation.
- Auto-design concept.
- Saved chart history.
- Dashboard builder.
- Excel and CSV import.
- Copy-and-paste table input.
- PowerPoint, image, dashboard, and HTML export concepts.
- Editable PowerPoint charts where supported.
- High-resolution fallback for creative charts.

## Read-only reference files

The project folder must contain:

```text
00_reference/
├── inspiration.html
└── customer_journey_map.png
```

These files are references only.

Agents must not overwrite, refactor, rename, or delete them.

---

# 3. Recommended Technology Stack

| Area | Recommended technology | Responsibility |
|---|---|---|
| Web framework | Next.js App Router | Application pages, routing, layouts, server components |
| Frontend language | TypeScript | Typed UI, editor state, shared contracts |
| UI framework | React | Interactive application interface |
| Styling | CSS Modules or Tailwind with design tokens | Preserve and extend Charto visual identity |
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
| File storage | S3-compatible object storage | Uploads, logos, templates, previews and exports |
| Background jobs | Redis with Celery or RQ | Heavy workbook and export operations |
| Frontend tests | Vitest and React Testing Library | Components and UI logic |
| End-to-end tests | Playwright | Full customer journeys |
| Backend tests | pytest | Data processing, APIs and exports |
| Monorepo | pnpm workspaces and Turborepo | Coordinated frontend, backend and packages |

---

# 4. Main Architecture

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
    +---------------- Object Storage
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

# 5. Critical Separation of Responsibilities

## 5.1 Data Setup

The Data Setup feature owns:

- file upload;
- pasted data;
- workbook review;
- sheet selection;
- table and range detection;
- column mapping;
- data profiling;
- cleansing findings;
- cleansing approval;
- normalized dataset versions.

It must not contain:

- chart colors;
- chart styles;
- templates;
- animation;
- presentation layout controls.

## 5.2 Chart Design

The Chart Design feature owns:

- chart type;
- axis mapping;
- visual preset;
- palette;
- legend;
- labels;
- grids;
- chart element visibility;
- title and subtitle;
- chart preview;
- saved chart versions.

It receives a normalized dataset. It must not parse Excel files directly.

## 5.3 Template Design

The Template Design feature owns:

- presentation templates;
- slide canvas;
- text;
- icons;
- shapes;
- saved charts;
- design elements;
- PowerPoint export.

It must not contain workbook parsing or cleansing logic.

---

# 6. Agent Rules

## 6.1 Orchestrator

The orchestrator is responsible for:

- task assignment;
- dependency review;
- shared contracts;
- integration order;
- root configuration;
- status tracking;
- final approval.

The orchestrator should not implement every feature itself.

## 6.2 Agent isolation

Every active agent must have:

- one phase or task;
- exact allowed folders;
- exact forbidden folders;
- acceptance criteria;
- validation commands;
- a separate Git branch or worktree.

## 6.3 Protected shared files

Only the orchestrator may edit:

- root dependency files;
- package lockfiles;
- shared API contracts;
- shared chart specification;
- database migration ordering;
- CI configuration;
- master plan structure;
- production environment configuration.

## 6.4 Stop rule

After finishing a phase, the AI must stop.

It must not automatically begin the next phase.

---

# 7. Phase Execution Table

| Phase | Name | Main owner | Dependencies | Primary folders | Main outcome | Status |
|---:|---|---|---|---|---|---|
| 0 | Reference Audit and Preservation | Orchestrator | None | `00_reference`, `docs/audit` | Complete inventory of the current HTML and protected visual behavior | NOT_STARTED |
| 1 | Repository and SaaS Foundation | Foundation Agent | Phase 0 | Root, `apps`, `services`, `packages`, `database` | Working monorepo, web app, Python API, database and CI | NOT_STARTED |
| 2 | Charto Design System | Design System Agent | Phase 1 | `packages/design-system` | Reusable Charto components and tokens | NOT_STARTED |
| 3 | Landing, Login and Authentication | Frontend/Auth Agent | Phases 1–2 | Public and auth routes | Preserved hero plus secure authentication | NOT_STARTED |
| 4 | Projects and My Co-Workspace | Workspace Agent | Phase 3 | Workspace and project features | Persistent projects and resume experience | NOT_STARTED |
| 5 | Brand Pack Setup | Brand Agent | Phases 2 and 4 | Brand feature and brand APIs | Logo, palette, typography and chart defaults | NOT_STARTED |
| 6 | Data Backend Foundation | Data Backend Agent | Phases 1 and 4 | Python data pipeline | Safe upload, workbook inspection and profiles | NOT_STARTED |
| 7 | Data Setup Interface | Data Frontend Agent | Phases 2 and 6 | Data intake feature | Dedicated upload, review, mapping and cleansing UI | NOT_STARTED |
| 8 | Data Cleansing and Dataset Versioning | Data Backend Agent | Phases 6–7 | Python data pipeline and dataset persistence | Approved deterministic cleansing and normalized datasets | NOT_STARTED |
| 9 | Shared Chart Specification | Orchestrator and Chart Architect | Phases 5 and 8 | `packages/contracts`, `packages/chart-core` | Engine-independent typed chart contract | NOT_STARTED |
| 10 | Existing Chart.js Migration | Chart Frontend Agent | Phases 2 and 9 | Chart core and editor | Current chart behavior migrated into typed modules | NOT_STARTED |
| 11 | Auto Chart Recommendation | Recommendation Agent | Phases 8–9 | Python recommendation service | Ranked chart suggestions with reasons | NOT_STARTED |
| 12 | Recommended Charts Interface | Chart Frontend Agent | Phases 10–11 | Recommended chart feature | Professional chart cards with highlights | NOT_STARTED |
| 13 | Manual Chart Builder | Chart Frontend Agent | Phases 10 and 12 | Manual chart editor | Full manual customization and live preview | NOT_STARTED |
| 14 | Saved Charts and Dashboard | Dashboard Agent | Phases 4 and 13 | Saved charts and dashboard features | Persistent chart history and dashboard builder | NOT_STARTED |
| 15 | Template Import Foundation | Template Backend Agent | Phases 1 and 4 | Template service and storage | PPTX templates imported, versioned and previewed | NOT_STARTED |
| 16 | Template Catalog and Slide Canvas | Template Frontend Agent | Phases 2, 14 and 15 | Template and presentation features | Editable presentation workspace | NOT_STARTED |
| 17 | Export Engine | Export Agent | Phases 10, 14 and 16 | Export service and worker | PNG, SVG, PDF, PPTX and HTML exports | NOT_STARTED |
| 18 | Deterministic Insight Engine | Insight Agent | Phases 8 and 11 | Python insight module | Reliable insights without AI dependency | NOT_STARTED |
| 19 | API and Local LLM Providers | AI Integration Agent | Phase 18 | Insight providers and settings | Optional remote and local LLM insights | NOT_STARTED |
| 20 | Full Workspace Persistence | Workspace Agent | Phases 14, 16, 17 and 19 | Workspace persistence | Complete autosave and project recovery | NOT_STARTED |
| 21 | Security, Performance and Quality | QA and Security Agent | Phases 3–20 | Tests, security and performance | Production-quality application | NOT_STARTED |
| 22 | Staging and Production Deployment | DevOps Agent | Phase 21 | Deployment and infrastructure | Public SaaS deployment | NOT_STARTED |

---

# 8. Detailed Phase Instructions

## Phase 0 — Reference Audit and Preservation

### Objective

Understand the existing application before writing production code.

### Tasks

- Inspect `00_reference/inspiration.html`.
- Record every existing chart type.
- Record all chart controls.
- Record landing-page sections.
- Identify logo and asset paths.
- Record existing export options.
- Record data import functions.
- Record dashboard and chart-history behavior.
- Capture screenshots of important states.
- Create a migration inventory.
- Mark reference files as read-only.

### Deliverables

```text
docs/audit/
├── EXISTING_FEATURES.md
├── CHART_TYPES.md
├── UI_COMPONENTS.md
├── EXPORT_BEHAVIOR.md
├── DATA_BEHAVIOR.md
└── VISUAL_REFERENCE.md
```

### Acceptance criteria

- No production feature code is written.
- Existing functionality has been documented.
- Important visual states have references.
- Known technical risks are listed.

### Phase gate

The orchestrator must approve the audit before Phase 1 starts.

---

## Phase 1 — Repository and SaaS Foundation

### Objective

Create a production-ready project skeleton.

### Tasks

- Create pnpm monorepo.
- Add Next.js TypeScript web application.
- Add FastAPI service.
- Add shared packages.
- Add PostgreSQL development service.
- Add environment validation.
- Add formatting and linting.
- Add frontend and backend test commands.
- Add Docker Compose for local services.
- Add CI.
- Add health endpoints.
- Add status update scripts.

### Target structure

```text
apps/web
services/python-api
packages/design-system
packages/contracts
packages/chart-core
packages/template-core
packages/editor-state
database/migrations
storage/templates
tests
```

### Acceptance criteria

- Web application runs.
- FastAPI health route responds.
- PostgreSQL connection works.
- Build, lint, type-check and tests pass.
- No product feature is implemented yet.

### Phase gate

Create a Git tag:

```text
checkpoint/foundation-complete
```

Stop before Phase 2.

---

## Phase 2 — Charto Design System

### Objective

Convert the existing visual language into reusable production components.

### Tasks

- Extract exact Charto colors.
- Define typography.
- Define spacing.
- Define radius and shadow scales.
- Define motion rules.
- Create responsive breakpoints.
- Build reusable buttons.
- Build inputs and selectors.
- Build cards.
- Build modals.
- Build tabs.
- Build sidebars.
- Build toolbar controls.
- Build empty, loading and error states.
- Add reduced-motion support.
- Add a component showcase.

### Required palette

```text
Deep Navy: #014b63
Teal:      #087f86
Aqua:      #2ed0bf
Gold:      #ffcb1e
Coral:     #cc2f67
Ink:       #102033
Muted:     #6b7890
```

### Acceptance criteria

- Components match the Charto visual identity.
- Components are responsive.
- Keyboard focus is visible.
- Reduced motion is supported.
- No data-processing code is changed.

### Phase gate

Visual approval is required before landing-page migration.

---

## Phase 3 — Landing, Login and Authentication

### Objective

Preserve the current hero concept and add secure login.

### Tasks

- Recreate the top navigation.
- Reuse the existing Charto logo.
- Recreate the hero layout.
- Recreate the hero chart showcase.
- Preserve the premium animation concept.
- Add primary and secondary CTA buttons.
- Add login page.
- Add password reset.
- Add loading and error states.
- Add protected routes.
- Redirect authenticated users to My Co-Workspace.

### Acceptance criteria

- The hero is clearly based on the current Charto design.
- It is not replaced with a generic SaaS template.
- Authentication works.
- Unauthorized users cannot open protected routes.
- Mobile layout works.
- Reduced-motion mode works.

### Phase gate

Authentication and visual regression tests must pass.

---

## Phase 4 — Projects and My Co-Workspace

### Objective

Give users a persistent place to save and reopen work.

### Tasks

- Create workspace database model.
- Create project database model.
- Add recent projects.
- Add project folders.
- Add create, rename, duplicate and archive.
- Add search and filters.
- Add project authorization.
- Add last-opened timestamp.
- Add project resume route.

### Acceptance criteria

- Users can access only their projects.
- Projects persist after logout.
- Recent projects are ordered correctly.
- Archived projects can be restored.
- Project route resumes successfully.

### Phase gate

Cross-user access tests must pass.

---

## Phase 5 — Brand Pack Setup

### Objective

Allow every project to apply its company identity automatically.

### Tasks

- Upload transparent PNG or SVG logo.
- Validate file type and size.
- Store the original logo.
- Create palette controls.
- Create typography controls.
- Create chart-default controls.
- Create brand preview.
- Apply Brand Pack to new charts.
- Allow chart-level overrides.
- Save Brand Pack versions.

### Acceptance criteria

- Logo transparency is preserved.
- Palette persists.
- Chart previews inherit the palette.
- Manual chart color changes remain possible.
- Brand settings are project-specific.

### Phase gate

A saved Brand Pack must be reusable after reopening the project.

---

## Phase 6 — Data Backend Foundation

### Objective

Create the safe server-side workbook inspection system.

### Tasks

- Add signed file upload.
- Validate extension.
- Validate MIME type.
- Validate file signature.
- Reject macro-enabled files initially.
- Store original files immutably.
- Inspect workbook sheets.
- Detect visible and hidden sheets.
- Detect Excel tables.
- Detect named ranges.
- Detect contiguous data regions.
- Detect merged cells.
- Return bounded previews.
- Infer probable header rows.
- Infer column types.

### Python tools

- pandas;
- openpyxl;
- Polars;
- PyArrow.

### Acceptance criteria

- XLSX, XLS and CSV test files are handled.
- Multiple sheets are returned correctly.
- Excel tables are detected.
- Large previews are bounded.
- Raw data is not logged.
- Unsafe files fail safely.

### Phase gate

Backend fixtures and security tests must pass.

---

## Phase 7 — Data Setup Interface

### Objective

Build the dedicated Data Setup customer journey.

### Required source cards

1. Copy and Paste.
2. Upload Excel or CSV.
3. Download Data Template.

### Screens

- source selection;
- upload state;
- Review Excel;
- workbook review;
- sheet selection;
- table or range selection;
- column preview;
- column mapping;
- profile summary;
- cleansing review.

### Acceptance criteria

- Data Setup has no design controls.
- User can move back without losing selections.
- Multiple sheets and columns are handled.
- Data template downloads work.
- Upload and error states are clear.

### Phase gate

End-to-end test must reach a reviewed dataset without creating a chart.

---

## Phase 8 — Data Cleansing and Dataset Versioning

### Objective

Create deterministic and auditable cleaning.

### Initial rules

- empty rows;
- empty columns;
- duplicate rows;
- duplicate headers;
- missing headers;
- whitespace;
- numeric text;
- inconsistent percentages;
- malformed dates;
- mixed date formats;
- invalid booleans;
- currency symbols;
- formula and error cells;
- merged-cell warnings.

### Tasks

- Create findings.
- Add severity.
- Add explanation.
- Add suggested action.
- Allow approve selected.
- Allow approve all.
- Allow reject.
- Create normalized dataset.
- Save normalized data as Parquet.
- Create immutable version history.
- Save audit events.

### Acceptance criteria

- Original upload never changes.
- Same input produces same findings.
- Every transformation is explainable.
- User approval is required for destructive changes.
- Dataset version can be reopened.

### Phase gate

Golden cleaning fixtures must pass.

---

## Phase 9 — Shared Chart Specification

### Objective

Create an engine-independent contract before chart agents work in parallel.

### Core contract

```json
{
  "version": 1,
  "chartType": "bar",
  "datasetId": "uuid",
  "encoding": {
    "x": {
      "field": "month",
      "type": "category"
    },
    "y": [
      {
        "field": "revenue",
        "type": "number"
      }
    ],
    "series": null
  },
  "style": {
    "preset": "executive",
    "palette": [
      "#014b63",
      "#087f86",
      "#2ed0bf",
      "#ffcb1e",
      "#cc2f67"
    ],
    "showLegend": false,
    "showLabels": true,
    "showGrid": false
  },
  "content": {
    "title": "Revenue by Month",
    "subtitle": "",
    "insight": ""
  }
}
```

### Acceptance criteria

- Frontend and Python validate the same schema.
- The schema does not contain raw Chart.js configuration.
- The schema does not contain raw Python code.
- Versioning is included.
- Contract tests pass.

### Phase gate

The orchestrator must approve the contract before Phases 10 and 11.

---

## Phase 10 — Existing Chart.js Migration

### Objective

Migrate the working prototype chart system into reusable typed modules.

### Tasks

- Build Chart.js adapter.
- Port Tier 1 chart types.
- Port executive and creative presets.
- Port color settings.
- Port label settings.
- Port legend and grid settings.
- Port chart-element visibility.
- Port auto-design controls.
- Port chart help.
- Port undo and redo.
- Port chart state serialization.
- Add visual regression tests.

### Tier 1 chart types

- bar;
- horizontal bar;
- line;
- area;
- doughnut;
- pie;
- scatter;
- bubble;
- stacked bar;
- combo;
- radar;
- polar;
- treemap.

### Acceptance criteria

- Charts visually match approved reference states.
- Chart state is stored through the shared specification.
- Existing controls still work.
- No Excel parsing exists in the chart package.

### Phase gate

Chart comparison screenshots require approval.

---

## Phase 11 — Auto Chart Recommendation

### Objective

Generate ranked chart recommendations from normalized data.

### Data features

- row count;
- numeric column count;
- categorical cardinality;
- date field detection;
- ordered categories;
- positive and negative values;
- target field;
- percentage field;
- distribution suitability;
- correlation suitability;
- part-to-whole suitability.

### Recommendation output

```json
{
  "chartType": "line",
  "score": 0.94,
  "reason": "A date field and one continuous measure were detected.",
  "warnings": []
}
```

### Acceptance criteria

- Results are deterministic.
- Unsuitable charts are excluded.
- Recommendation reasons are readable.
- Top recommendations are ranked.
- Tests cover major dataset patterns.

### Phase gate

Recommendation fixtures must be approved before frontend integration.

---

## Phase 12 — Recommended Charts Interface

### Objective

Display professional automatic chart suggestions.

### Tasks

- Create recommendation grid.
- Display chart preview.
- Display recommendation reason.
- Display deterministic highlights.
- Display chart warnings.
- Add Use This Chart.
- Add Open in Manual Editor.
- Add Save Chart.
- Apply Brand Pack automatically.

### Acceptance criteria

- Recommended charts use the project Brand Pack.
- Each chart shows why it was recommended.
- User can reject or customize.
- Data and design remain separate.

### Phase gate

A user must move from normalized data to a saved recommended chart.

---

## Phase 13 — Manual Chart Builder

### Objective

Provide full professional chart customization.

### Layout

```text
Left panel: chart and style controls
Center: live chart preview
Right panel: data mapping and insights
Top toolbar: undo, redo, save, export and help
```

### Controls

- chart type;
- X-axis;
- Y-axis;
- series;
- title;
- subtitle;
- preset;
- palette;
- labels;
- legend;
- grids;
- axis formatting;
- column width;
- radius;
- shadow;
- background;
- element visibility;
- chart size.

### Acceptance criteria

- Existing prototype controls are preserved or improved.
- Changes update live preview.
- Undo and redo work.
- Save creates a chart version.
- Invalid mappings are prevented.

### Phase gate

Manual chart editing end-to-end test must pass.

---

## Phase 14 — Saved Charts and Dashboard

### Objective

Persist chart history and build dashboards.

### Tasks

- Save chart.
- Save chart versions.
- Rename.
- Duplicate.
- Archive.
- Restore.
- Add to dashboard.
- Select dashboard layout.
- Resize or reorder dashboard cards.
- Save dashboard.
- Reopen dashboard.
- Export all dashboard charts.

### Acceptance criteria

- Saved charts survive logout.
- Previous chart versions can be reopened.
- Dashboard state persists.
- Project authorization is enforced.

### Phase gate

Dashboard persistence and export smoke tests must pass.

---

## Phase 15 — Template Import Foundation

### Objective

Turn PPTX files into application templates.

### Tasks

- Admin template upload.
- Store original PPTX.
- Extract slide count.
- Read slide dimensions.
- Extract theme information.
- Extract media.
- Render preview thumbnails.
- Define editable slots.
- Save layout JSON.
- Version templates.
- Publish or unpublish template.

### Acceptance criteria

- Original PPTX remains unchanged.
- Template previews are generated.
- Template versions are stored.
- Slide slots can be inspected.

### Phase gate

At least one real PPTX template must be imported successfully.

---

## Phase 16 — Template Catalog and Slide Canvas

### Objective

Allow users to build presentations using templates and saved charts.

### Tasks

- Template catalog.
- Template filters.
- Template preview.
- Create presentation from template.
- Slide navigator.
- Editable canvas.
- Drag and resize.
- Guides and snapping.
- Layers.
- Saved-chart panel.
- Icon and shape panel.
- Brand-color panel.
- Text controls.
- Undo and redo.
- Autosave.

### Acceptance criteria

- User can select a template.
- User can insert a saved chart.
- User can move and resize the chart.
- User can add text and design elements.
- Document persists after reopening.

### Phase gate

Presentation reopen and autosave tests must pass.

---

## Phase 17 — Export Engine

### Objective

Create reliable export formats.

### Supported output

- PNG;
- SVG;
- PDF;
- editable PPTX where supported;
- high-resolution PPTX image fallback;
- interactive HTML;
- dashboard export.

### Rules

- Preserve aspect ratio.
- Preserve brand colors.
- Preserve transparent-background choice.
- Keep supported PowerPoint charts editable.
- Show a warning when a chart becomes an image.
- Store export history.
- Make long exports asynchronous.

### Acceptance criteria

- Export matches the preview.
- Supported PPT charts remain editable.
- Complex charts use documented fallback.
- Failed jobs display useful errors.
- Retry works.

### Phase gate

Golden export files require approval.

---

## Phase 18 — Deterministic Insight Engine

### Objective

Generate useful insights without requiring AI.

### Initial insight types

- highest value;
- lowest value;
- absolute change;
- percentage change;
- trend direction;
- target variance;
- contribution share;
- concentration;
- outlier;
- correlation warning;
- top category;
- top driver.

### Acceptance criteria

- Insight numbers match the dataset.
- Insight output is reproducible.
- User can edit or hide insights.
- Charts work when AI is disabled.

### Phase gate

Numerical validation tests must pass.

---

## Phase 19 — API and Local LLM Providers

### Objective

Add optional natural-language insight enhancement.

### Provider types

- remote API provider;
- local LLM endpoint;
- disabled mode.

### Tasks

- provider interface;
- encrypted provider configuration;
- model health check;
- structured prompts;
- structured JSON output;
- number validation;
- retry and timeout;
- provider fallback;
- privacy warning;
- regenerate;
- approve and edit.

### Acceptance criteria

- LLM is optional.
- Provider failure does not block charts.
- Generated numerical claims are checked.
- Provider and model are recorded.
- Sensitive raw data is minimized.

### Phase gate

Fallback and invalid-output tests must pass.

---

## Phase 20 — Full Workspace Persistence

### Objective

Save the exact application state.

### Saveable state

- Brand Pack;
- uploads;
- normalized datasets;
- cleansing approvals;
- chart versions;
- dashboards;
- presentations;
- insights;
- exports;
- selected route;
- selected panel;
- zoom;
- selected element.

### Acceptance criteria

- Autosave works.
- Explicit checkpoint works.
- Resume opens the previous location.
- Project duplication works.
- Activity history exists.
- Failed autosave is visible.

### Phase gate

Full resume journey must pass after logout and login.

---

## Phase 21 — Security, Performance and Quality

### Objective

Prepare the product for public users.

### Security tasks

- server-side authorization;
- rate limiting;
- file limits;
- upload scanning;
- signed file URLs;
- CSRF protection where required;
- secure headers;
- audit logs;
- data deletion;
- retention settings;
- LLM consent.

### Performance tasks

- lazy-load editor modules;
- virtualize large previews;
- use Parquet;
- use bounded samples;
- queue large jobs;
- cache previews;
- optimize chart rerenders.

### Quality tasks

- accessibility;
- responsive testing;
- browser testing;
- visual regression;
- data fixtures;
- export fixtures;
- end-to-end tests.

### Acceptance criteria

- Security review passes.
- Performance targets pass.
- Accessibility checks pass.
- Backup restore test passes.
- Critical end-to-end journeys pass.

### Phase gate

Release-readiness review must be signed off.

---

## Phase 22 — Staging and Production Deployment

### Objective

Deploy the SaaS safely.

### Environments

- local;
- pull-request preview;
- staging;
- production.

### Tasks

- deploy web application;
- deploy Python API;
- deploy PostgreSQL;
- deploy object storage;
- deploy worker;
- configure secrets;
- configure monitoring;
- configure error tracking;
- configure backups;
- configure domains and TLS;
- run staging migration;
- run smoke tests;
- release production.

### Acceptance criteria

- Staging passes full test suite.
- Production migration succeeds.
- Monitoring receives test events.
- Backup exists.
- Rollback procedure is documented.
- First production checkpoint is recorded.

---

# 9. Parallel Agent Execution Groups

## Group A — After Phase 1

These tasks may run in parallel because their folders do not overlap:

| Agent | Phase | Allowed area |
|---|---:|---|
| Design System Agent | 2 | `packages/design-system` |
| Data Backend Agent | 6 | `services/python-api/app/data_pipeline` |
| Workspace Database Agent | 4 backend foundation | workspace/project database modules |
| QA Fixture Agent | Test fixtures | `packages/test-fixtures`, backend fixtures |

## Group B — After contracts are approved

| Agent | Phase | Allowed area |
|---|---:|---|
| Landing/Auth Agent | 3 | public and auth routes |
| Brand Agent | 5 | brand feature |
| Data Frontend Agent | 7 | data-intake feature |
| Chart Frontend Agent | 10 | chart-core and chart editor |
| Recommendation Agent | 11 | Python recommendation module |

## Group C — After saved chart contracts are stable

| Agent | Phase | Allowed area |
|---|---:|---|
| Dashboard Agent | 14 | saved charts and dashboard |
| Template Backend Agent | 15 | template import service |
| Insight Agent | 18 | deterministic insights |
| Export Agent | 17 preparation | export service foundation |

## Group D — Final feature integration

| Agent | Phase | Allowed area |
|---|---:|---|
| Template Frontend Agent | 16 | template catalog and canvas |
| AI Integration Agent | 19 | LLM providers |
| Workspace Agent | 20 | persistence and resume |
| QA Agent | 21 | tests and release reports |

---

# 10. Status Update Format

The repository should contain:

```text
plans/
├── MASTER_PLAN.md
├── PLAN_STATUS.md
├── HANDOFF_LOG.md
└── tasks.json
```

## Allowed task states

```text
NOT_STARTED
IN_PROGRESS
BLOCKED
IN_REVIEW
DONE
```

## Status table template

| Phase | Task | Agent | Status | Started | Updated | Commit | Notes |
|---:|---|---|---|---|---|---|---|
| 0 | Reference audit | Orchestrator | NOT_STARTED | — | — | — | — |

## Update command

```bash
python scripts/update_plan.py \
  --task PHASE-00 \
  --status IN_PROGRESS \
  --notes "Reference audit started"
```

At completion:

```bash
python scripts/update_plan.py \
  --task PHASE-00 \
  --status IN_REVIEW \
  --notes "Feature, visual and export inventory completed"
```

Only the orchestrator changes a phase to `DONE` after review.

---

# 11. Required Agent Handoff

Every agent must append this format:

```text
Date:
Phase:
Task:
Agent:
Branch or worktree:
Allowed paths:
Changed files:
Completed behavior:
Validation commands:
Validation results:
Screenshots or output evidence:
Contract changes requested:
Known risks:
Known unfinished work:
Recommended next action:
Git commit:
```

---

# 12. Phase Start Prompt

Use this prompt for every phase:

```text
You are working on Charto Designer.

Read:
- AGENTS.md
- plans/MASTER_PLAN.md
- plans/PLAN_STATUS.md
- the assigned phase section
- the relevant contracts
- the latest HANDOFF_LOG entry

Execute only Phase [NUMBER]: [PHASE NAME].

Before editing:
1. confirm dependencies are DONE;
2. restate the objective;
3. state exact allowed paths;
4. state forbidden paths;
5. list acceptance criteria;
6. list validation commands.

Do not edit the read-only inspiration HTML or customer journey image.
Do not begin any later phase.

When the phase is complete:
1. run validation;
2. update the phase to IN_REVIEW;
3. append a handoff;
4. create a Git checkpoint;
5. stop and wait for orchestrator approval.
```

---

# 13. Resume Prompt

```text
Resume the Charto Designer project from the repository state.

Before editing:
1. read AGENTS.md;
2. read plans/PLAN_STATUS.md;
3. read the latest HANDOFF_LOG entries;
4. inspect Git status;
5. inspect recent commits;
6. inspect active branches and worktrees;
7. identify the first phase that is not DONE;
8. verify its dependencies;
9. state the next exact action.

Continue only from documented repository state.
Do not rely on chat memory.
Do not start more than one unapproved phase.
```

---

# 14. Completion Rule

The application is not considered complete because code exists.

It is complete only when:

- all approved phases are marked `DONE`;
- all acceptance criteria pass;
- the original visual identity is preserved;
- Data Setup remains separate from chart and template design;
- projects can be resumed;
- exports are reliable;
- authorization is enforced;
- data transformations are auditable;
- AI is optional;
- production monitoring and backups are operational.
