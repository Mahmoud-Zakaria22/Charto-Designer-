# TASK-100 — Export Engine

**Owner:** Export agent / orchestrator
**Dependencies:** `TASK-060`, `TASK-080`, `TASK-095`
**Allowed paths:** `services/python-api/app/exports/**`; narrow export API and
model registration; ordered migration `20260726_0008`; export tests and golden
fixtures; `docs/exports/**`; this task; canonical status and append-only
handoff; narrow root quality wiring and prior migration-head assertions
**Status:** DONE

## Outcome

Reliable PNG, SVG, PDF, PPTX, HTML, and dashboard exports.

## Acceptance criteria

- native editable PPT when supported;
- documented fallback for complex charts;
- transparent/background choices;
- aspect ratio preserved;
- errors and retries visible;
- export history saved.

## Required validation

```powershell
docker compose ps
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
python -m pytest services/python-api/tests/test_exports.py
python -m pytest services/python-api/tests/test_export_api.py
python -m pytest services/python-api/tests/test_export_postgres_integration.py
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
pnpm check
python scripts/validate_plan.py
git diff --check
```
