# TASK-117 — Full Workspace Persistence

**Owner:** Workspace agent / orchestrator
**Dependencies:** `TASK-080`, `TASK-095`, `TASK-100`, `TASK-115`
**Allowed paths:** `services/python-api/app/workspace_persistence/**`;
narrow workspace-state API/model registration; ordered migration
`20260726_0009`; workspace-persistence backend/web tests;
`apps/web/features/workspace-persistence/**`; project resume integration;
`docs/workspace/**`; this task; canonical status and append-only handoff;
narrow quality wiring
**Status:** DONE

## Outcome

The exact application location and feature-version references autosave,
checkpoint, duplicate, and resume after re-authentication.

## Acceptance criteria

- typed state includes Brand Pack, uploads, datasets, cleansing, charts,
  dashboards, presentations, insights, exports, route, panel, zoom, and
  selected element;
- autosave uses optimistic revisions and is idempotent;
- explicit checkpoints append immutable snapshots;
- resume returns the last exact location and selection state;
- project duplication copies the complete state envelope;
- activity history records save/checkpoint/duplicate/resume;
- failed autosave is visible and retryable in the UI;
- authorization fails closed across workspaces;
- no Phase 21 security/performance expansion.

## Required validation

```powershell
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
python -m pytest services/python-api/tests/test_workspace_persistence.py
pnpm --filter @charto/web test
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm check
python scripts/validate_plan.py
git diff --check
```
