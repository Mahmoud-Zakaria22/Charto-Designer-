# TASK-077 — Manual Chart Builder

**Owner:** Chart frontend agent
**Dependencies:** `TASK-060`, `TASK-075`
**Allowed paths:** `apps/web/features/manual-chart-editor/**`;
visual-test-only `apps/web/app/manual-chart-editor/**`; scoped editor extensions
and tests in `packages/chart-core/**`; Phase 13 web/visual tests;
`docs/manual-chart-editor/**`; this task; canonical status and append-only
handoff
**Status:** DONE

## Outcome

Provide the production manual chart-building workflow described in Phase 13 of
`PLANS.md`.

## Acceptance criteria

- three-panel professional editor and top toolbar;
- all planned controls update a live preview;
- invalid mappings fail closed;
- undo and redo include presentation controls;
- save creates a versioned in-session editor document for Phase 14;
- responsive and accessible browser regression passes;
- no persistent chart/dashboard behavior is started.

## Required validation

```powershell
pnpm --filter @charto/chart-core lint
pnpm --filter @charto/chart-core typecheck
pnpm --filter @charto/chart-core test
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
git diff --check
```
