# TASK-070 — Auto Chart Recommendations

**Owner:** Recommendation agent  
**Dependencies:** normalized dataset contract  
**Allowed paths:** Python recommendation module and tests  
**Status:** NOT_STARTED

## Outcome

The backend returns ranked professional chart recommendations with reasons.

## Acceptance criteria

- recommendations deterministic;
- unsuitable charts excluded;
- reasons and warnings returned;
- fixtures cover time series, categories, part-to-whole, correlation, distribution, KPI, and multi-series;
- no UI code changed.
