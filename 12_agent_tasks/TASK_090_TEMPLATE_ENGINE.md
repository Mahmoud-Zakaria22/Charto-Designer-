# TASK-090 — Template Import Foundation

**Owner:** Template backend agent / orchestrator
**Dependencies:** `TASK-000`, `TASK-025`
**Allowed paths:** `services/python-api/app/templates/**`;
template API/model registration and tests; ordered migration `20260726_0006`;
`docs/template-import/**`; this task; tracking-only `TASK-095`; canonical
status and append-only handoff; narrow root quality-gate wiring
**Status:** DONE

## Outcome

PPTX files become immutable, inspected, versioned, previewable application
template records without starting the catalog or editable canvas.

## Acceptance criteria

- administrator-only template upload/import;
- immutable original PPTX bytes and digest;
- slide count and presentation dimensions;
- theme and media extraction;
- preview thumbnails;
- inspectable editable slots and versioned layout JSON;
- publish and unpublish lifecycle;
- one real PPTX import integration gate;
- no catalog, canvas, export, chart, recommendation, or cleansing behavior.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
python -m ruff format --check services/python-api database/migrations
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
python -m pytest services/python-api/tests/test_template_import.py
python -m pytest services/python-api/tests/test_template_postgres_integration.py
python -m pytest services/python-api/tests
pnpm check
python scripts/validate_plan.py
git diff --check
```
