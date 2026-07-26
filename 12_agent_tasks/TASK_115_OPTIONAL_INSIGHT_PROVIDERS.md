# TASK-115 — Optional Insight Providers

**Owner:** Insights/AI agent
**Dependencies:** `TASK-110`
**Allowed paths:** `services/python-api/app/insights/**`;
`services/python-api/app/api/routes/insights.py`; narrow API/config registration;
`services/python-api/tests/test_insight_provider*.py`;
`apps/web/features/insights/**`; gated insight review route;
`docs/insights/**`; this task; canonical status and append-only handoff;
orchestrator-owned dependency wiring
**Status:** DONE

## Outcome

Optional remote API and local LLM enhancement share a fail-safe interface while
deterministic insights remain authoritative and available offline.

## Acceptance criteria

- disabled, remote API, and local endpoint modes;
- encrypted provider credentials and server-only configuration;
- bounded health checks, timeouts, and retries;
- structured prompt and JSON output contracts;
- numerical claims must match deterministic evidence exactly;
- remote-to-local or deterministic fallback never blocks charts;
- provider, model, attempt status, and prompt digest are recorded;
- raw upload rows are excluded from provider prompts;
- explicit privacy consent, warning, regenerate, edit, and approve controls;
- no Phase 20 persistence or Phase 21 production-readiness expansion.

## Required validation

```powershell
python -m pytest services/python-api/tests/test_insight_provider_api.py services/python-api/tests/test_insight_providers.py services/python-api/tests/test_insight_provider_vault.py
python -m ruff check services/python-api
python -m mypy services/python-api/app
pnpm --filter @charto/web test
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm check
python scripts/validate_plan.py
git diff --check
```
