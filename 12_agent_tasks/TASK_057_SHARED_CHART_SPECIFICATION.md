# TASK-057 — Shared Chart Specification

**Owner:** Orchestrator and chart architect
**Dependencies:** `TASK-030`, `TASK-055`
**Allowed paths:** shared chart contracts and fixtures under `packages/contracts`;
engine-independent chart semantics under `packages/chart-core`; the Python
chart-specification mirror under `services/python-api/app/chart_rendering`;
contract tests; Phase 9 documentation; the narrow Phase 5 Brand Pack type
bridge; dependency/quality wiring; canonical status and append-only handoff
**Status:** DONE

## Outcome

Browser and Python chart agents share one strictly validated, versioned,
engine-independent specification that references an immutable normalized
dataset version.

## Acceptance criteria

- the contract includes an explicit schema version;
- chart type, encoding, style, and content are typed declaratively;
- every chart references `datasetVersionId`, not a raw upload or mutable
  workbook selection;
- encoded fields are checked against the normalized dataset-version schema;
- TypeScript/Zod and Python/Pydantic accept and reject the same shared
  fixtures;
- Brand Pack defaults and chart-level overrides resolve without mutating the
  saved defaults;
- the schema contains no raw Chart.js configuration, executable Python, or
  implicit cleansing behavior;
- contract tests and the full repository quality gate pass;
- no Phase 10 adapter or later feature is introduced.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
pnpm install --frozen-lockfile
pnpm --filter @charto/contracts test
pnpm --filter @charto/chart-core test
python -m pytest services/python-api/tests/test_chart_specification.py -q
python -m pytest services/python-api/tests -q
python -m ruff format --check services/python-api database/migrations
python -m ruff check services/python-api database/migrations
python -m mypy services/python-api/app
pnpm check
python scripts/validate_plan.py
```
