# TASK-080 — Saved Charts and Dashboard

**Owner:** Workspace/chart agent / orchestrator
**Dependencies:** `TASK-025`, `TASK-077`
**Allowed paths:** `apps/web/features/saved-charts/**`;
`apps/web/features/dashboard/**`; visual-test-only saved/dashboard route and
tests; chart/dashboard models and ordered migration `20260726_0005`;
`docs/saved-charts-dashboard/**`; this task; canonical status and append-only
handoff
**Status:** DONE

## Outcome

The prototype's chart history and dashboard builder become persistent project features.

## Acceptance criteria

- save chart version;
- rename/duplicate/archive;
- dashboard grid;
- layout choice;
- reopen exact chart;
- export all saved charts;
- project authorization.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
pnpm --filter @charto/web test:charts:integration
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
git diff --check
```
