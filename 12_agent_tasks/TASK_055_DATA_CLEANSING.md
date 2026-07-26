# TASK-055 — Data Cleansing and Dataset Versioning

**Owner:** Data backend agent  
**Dependencies:** `TASK-025`, `TASK-040`, `TASK-050`  
**Allowed paths:** Phase 8 Python data-pipeline, dataset persistence/API, ordered migration, backend fixtures/tests, migration-head assertions, Phase 8 documentation, canonical status/handoff  
**Status:** DONE

## Outcome

Reviewed upload selections can be analyzed by deterministic cleaning rules,
decided explicitly by an authorized user, and saved as immutable,
Parquet-backed dataset versions without modifying the original upload.

## Acceptance criteria

- all Phase 8 rules emit stable findings with severity, explanation, suggested
  action, location, and destructive-impact metadata;
- the same input produces the same ordered findings and identifiers;
- approve selected, approve all, and reject decisions are supported;
- destructive actions require explicit confirmation;
- normalized output is stored as Parquet in immutable version history;
- original upload bytes never change;
- authorized project members can reopen saved versions;
- cross-user and cross-project access is denied;
- dataset, cleaning-run, decision, and version audit events are persisted;
- golden cleaning fixtures pass;
- no chart or later-phase behavior is introduced.

## Required validation

```powershell
python -m pytest services/python-api/tests -q
python -m ruff format --check services/python-api database/migrations
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
pnpm check
python scripts/validate_plan.py
```
