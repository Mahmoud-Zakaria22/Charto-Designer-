# TASK-110 — Deterministic Insight Engine

**Owner:** Insights agent / orchestrator
**Dependencies:** `TASK-055`, `TASK-070`
**Allowed paths:** `services/python-api/app/insights/**`;
`services/python-api/tests/insight_fixtures/**`; deterministic insight tests;
`apps/web/features/insights/**`; `docs/insights/**`; this task; tracking-only
`TASK-115`; canonical status and append-only handoff; narrow quality wiring
**Status:** DONE

## Outcome

Charts receive reproducible numerical insights without requiring AI or a
provider configuration.

## Acceptance criteria

- highest and lowest value;
- absolute and percentage change;
- trend direction and target variance;
- contribution share and concentration;
- outlier and correlation warning;
- top category and top driver;
- exact evidence and calculation metadata;
- stable ordering and byte-stable structured output;
- user can edit display text or hide an insight without changing evidence;
- charts and insights work with AI disabled;
- no Phase 19 provider interface, configuration, networking, or prompts.

## Required validation

```powershell
python -m pytest services/python-api/tests/test_deterministic_insights.py
python -m ruff check services/python-api
python -m mypy services/python-api/app
pnpm --filter @charto/web test
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm check
python scripts/validate_plan.py
git diff --check
```
