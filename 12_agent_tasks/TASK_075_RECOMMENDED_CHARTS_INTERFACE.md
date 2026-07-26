# TASK-075 — Recommended Charts Interface

**Owner:** Chart frontend agent / orchestrator
**Dependencies:** `TASK-030`, `TASK-055`, `TASK-057`, `TASK-060`, `TASK-070`
**Allowed paths:** visual-test-only `apps/web/app/recommended-charts/**`;
`apps/web/features/recommended-charts/**`; Phase 12 web/visual tests;
`docs/recommended-charts/**`; this task; canonical status and append-only
handoff
**Status:** DONE

## Outcome

The approved deterministic recommendation response becomes a professional,
project-scoped chart-selection interface.

## Acceptance criteria

- ranked recommendations preserve backend order, reasons, scores, and warnings;
- project Brand Pack defaults apply automatically to every supported preview;
- supported charts render through the approved shared specification and adapter;
- unsupported charts expose an explicit fallback without silent substitution;
- users can reject, select, customize, and create a save-ready chart draft;
- normalized data and chart design remain separate;
- project authorization, responsive behavior, and accessibility are tested;
- no Phase 13 manual editor or Phase 14 persistence/dashboard is implemented.

## Required validation

```powershell
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm check
python scripts/validate_plan.py
git diff --check
```
