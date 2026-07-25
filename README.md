# Charto Designer — Execution Plan

This folder is the source of truth for converting the existing single-file HTML prototype into a production-ready SaaS application.

## Non-negotiable direction

- Do **not** redesign the product from zero.
- Preserve the existing Charto Designer logo treatment, hero experience, palette, chart showcase, chart controls, chart history, dashboard builder, and export concepts.
- Treat `00_reference/inspiration.html` as a **read-only visual and functional reference**.
- Treat `00_reference/customer_journey_map.png` as the agreed user-flow reference.
- Separate data ingestion and cleansing from visual design and chart rendering.
- Begin with a modular monolith and explicit package boundaries.
- Use one primary browser chart engine during the first implementation milestone.
- Record every completed task, validation result, decision, and next action in the plan/status files.

## Recommended production stack

| Layer | Recommendation |
|---|---|
| Web application | Next.js App Router + React + TypeScript |
| Styling | CSS Modules or Tailwind tokens, with shared Charto design tokens |
| Client state | Zustand for editor state; TanStack Query for server state |
| Python API | FastAPI + Pydantic |
| Data processing | pandas + Polars + PyArrow + openpyxl |
| Browser charts | Chart.js initially, migrated from the prototype into a typed adapter |
| Python chart/export service | Plotly + Kaleido; Matplotlib only for specialized static charts |
| Database | PostgreSQL |
| ORM/migrations | SQLAlchemy 2 + Alembic |
| Object storage | S3-compatible storage |
| Background jobs | Redis + Celery/RQ only when exports become heavy |
| Authentication | Managed auth or Auth.js-compatible provider |
| Validation | Zod on frontend, Pydantic on backend |
| Tests | Vitest, React Testing Library, Playwright, pytest |
| Monorepo tooling | pnpm workspaces + Turborepo |

## Why this stack

The product needs a strong HTML/React editor, but spreadsheet parsing, cleansing, profiling, recommendation rules, and advanced chart rendering benefit from Python. The boundary is deliberate:

- **Frontend owns interaction and presentation.**
- **Python owns data understanding and server-side chart/export preparation.**
- **Shared contracts prevent the two layers from drifting.**

## Start here

1. Read `AGENTS.md`.
2. Read `01_product/PRODUCT_REQUIREMENTS.md`.
3. Read `02_architecture/SYSTEM_ARCHITECTURE.md`.
4. Read `12_agent_tasks/TASK_OWNERSHIP_MATRIX.md`.
5. Open `13_status/PLAN_STATUS.md`.
6. Ask the orchestrator agent to execute `14_prompts/01_ORCHESTRATOR_START.md`.

## Production foundation

Phase 1 establishes the repository skeleton only: a pnpm/Turborepo workspace,
an empty Next.js web application, a FastAPI service, PostgreSQL development
infrastructure, shared package boundaries, and CI quality gates.

See `docs/foundation/LOCAL_DEVELOPMENT.md` for setup and validation commands.
No product interface or business feature is implemented in this phase.
