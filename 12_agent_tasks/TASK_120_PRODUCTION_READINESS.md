# TASK-120 — Production Readiness

**Owner:** QA/orchestrator
**Dependencies:** `TASK-020` through `TASK-117`
**Allowed paths:** `services/python-api/app/core/security.py`; scoped upload
scanning and governance modules/routes/models; ordered migration
`20260726_0010`; security/performance/governance tests;
`apps/web/lib/security/**`; secure proxy/config and scoped lazy-loading;
critical browser tests; `.github/workflows/ci.yml`; validation scripts;
`docs/production-readiness/**`; this task; canonical status and append-only
handoff; orchestrator-owned quality wiring
**Status:** DONE

## Outcome

The product is safe and operable for public users.

## Acceptance criteria

- authorization test suite;
- upload security;
- rate limits;
- monitoring;
- backups and restore test;
- performance targets;
- accessibility;
- privacy/retention;
- launch checklist approved.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
python -m pytest services/python-api/tests
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_performance.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/validate_backup_restore.ps1
python scripts/validate_plan.py
git diff --check
```
