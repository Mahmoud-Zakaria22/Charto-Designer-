# Phase 4 Workspace Persistence

## Scope

Phase 4 replaces the prototype's browser-only project concept with authorized
PostgreSQL records. It deliberately stops before Brand Pack, upload, dataset,
chart, dashboard, presentation, and export persistence.

## Data model

| Table                   | Purpose                                                             |
| ----------------------- | ------------------------------------------------------------------- |
| `app_users`             | Application identity keyed by the verified managed-auth user UUID.  |
| `workspaces`            | One personal My Co-Workspace per owner in Phase 4.                  |
| `workspace_memberships` | Explicit owner/editor/viewer authorization boundary.                |
| `project_folders`       | Workspace-owned project organization.                               |
| `projects`              | Persistent project metadata, lifecycle state, and last-opened time. |

The Alembic revision
`database/migrations/versions/20260726_0001_projects_workspace.py` is the
ordered source of truth. SQLAlchemy models expose the same schema to future
Python modules; the Next.js backend-for-frontend uses parameterized Postgres.js
queries for the current lightweight workspace operations.

## Lifecycle

- The first authorized workspace request upserts the application identity,
  provisions one personal workspace, and records its owner membership.
- Creating a project optionally associates it with a folder from the same
  workspace.
- Renaming updates project metadata.
- Duplication creates a new project metadata record; later resource phases will
  define how their owned child records are copied.
- Archive is a recoverable state transition, not deletion.
- Restore returns the project to active work.
- Opening `/projects/[projectId]` updates `last_opened_at`.
- Recent ordering is `last_opened_at DESC NULLS LAST`, then updated time and
  name for deterministic ties.

## Search and filters

My Co-Workspace supports bounded case-insensitive name/description search,
active/archived/all status filters, folder filtering, and recent/updated/name
sorting. Filter values are validated with Zod before reaching the repository;
sort expressions are selected from fixed SQL fragments rather than user input.

## Configuration

The web runtime reads the server-only `DATABASE_URL` already used by the
foundation. The local Python URL form
`postgresql+psycopg://...` is normalized to `postgresql://...` for Postgres.js.
No database URL is exposed through a `NEXT_PUBLIC_` variable. Production fails
closed if the value is absent.

## Commands

```text
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
corepack pnpm --filter @charto/web test:workspace:integration
```
