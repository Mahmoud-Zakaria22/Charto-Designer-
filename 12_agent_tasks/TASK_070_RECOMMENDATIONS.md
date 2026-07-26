# TASK-070 — Auto Chart Recommendations

**Owner:** Recommendation agent
**Dependencies:** `TASK-055`, `TASK-057`
**Allowed paths:** `services/python-api/app/chart_recommendation/**`;
`services/python-api/tests/test_chart_recommendation.py`;
`services/python-api/tests/fixtures/recommendations/**`;
`docs/chart-recommendation/**`; this task; canonical status and append-only
handoff
**Status:** DONE

## Outcome

The backend returns ranked professional chart recommendations with reasons.

## Acceptance criteria

- recommendations deterministic;
- unsuitable charts excluded;
- reasons and warnings returned;
- fixtures cover time series, categories, part-to-whole, correlation, distribution, KPI, and multi-series;
- no UI code changed.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
python -m ruff format --check services/python-api/app/chart_recommendation services/python-api/tests/test_chart_recommendation.py
python -m ruff check services/python-api/app/chart_recommendation services/python-api/tests/test_chart_recommendation.py
python -m mypy services/python-api/app
python -m pytest services/python-api/tests/test_chart_recommendation.py -q
python -m pytest services/python-api/tests -q
pnpm check
python scripts/validate_plan.py
```
