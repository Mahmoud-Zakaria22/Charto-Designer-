# TASK-060 — Existing Chart Engine Migration

**Owner:** Chart frontend agent
**Dependencies:** `TASK-010`, `TASK-057`
**Allowed paths:** `packages/chart-core/**`; `apps/web/features/chart-editor/**`;
the visual-review-only chart migration route and tests; Phase 10 documentation;
Chart.js dependency/quality wiring; canonical status and append-only handoff
**Status:** DONE

## Outcome

Existing Chart.js charts and controls are migrated from the inspiration file into typed modules.

## Acceptance criteria

- Tier 1 charts render;
- current palette/presets preserved;
- control changes are typed;
- undo/redo works;
- chart help works;
- element visibility works;
- saved chart spec is engine-independent;
- visual reference tests pass.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
pnpm install --frozen-lockfile
pnpm --filter @charto/chart-core lint
pnpm --filter @charto/chart-core typecheck
pnpm --filter @charto/chart-core test
pnpm --filter @charto/chart-core build
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
```
