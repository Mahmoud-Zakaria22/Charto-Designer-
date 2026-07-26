# Phase 15 Validation

Run from the repository root with the project virtual environment available:

```powershell
docker compose up -d --wait
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini upgrade head
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini current
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini check
.\.venv\Scripts\charto-check-database.exe
.\.venv\Scripts\python.exe -m ruff format --check services/python-api database/migrations
.\.venv\Scripts\python.exe -m ruff check services/python-api database/migrations
.\.venv\Scripts\python.exe -m mypy services/python-api/app
.\.venv\Scripts\python.exe -m pytest services/python-api/tests/test_template_import.py
.\.venv\Scripts\python.exe -m pytest services/python-api/tests/test_template_postgres_integration.py
.\.venv\Scripts\python.exe -m pytest services/python-api/tests
corepack pnpm check
.\.venv\Scripts\python.exe scripts/validate_plan.py
git diff --check
```

Expected database head: `20260726_0006`.
