# Deterministic Insight Engine

Phase 18 generates insights from an immutable normalized dataset version without
an AI provider, network call, database mutation, or provider configuration.

## Inputs and reproducibility

`InsightRequest` accepts the exact dataset-version identity, normalized rows,
category/value fields, and optional target/correlation/driver fields. Values
that are missing, non-numeric, boolean, infinite, or `NaN` are excluded.
Every output carries the fields, row indices, labels, formula, and stable
numeric evidence used to calculate it. Its identifier is derived from the
canonical evidence JSON and insight type.

The engine uses fixed output order:

1. highest and lowest value;
2. absolute and percentage change;
3. trend and target variance;
4. contribution and concentration;
5. outlier, correlation warning, top category, and top driver.

The outlier rule uses Tukey IQR bounds. Correlation warnings and drivers use
Pearson correlation; warnings require `abs(r) >= 0.8`. Correlation text always
states that correlation is not causation. Percentage change is omitted for a
zero baseline, and correlation/driver results are omitted for insufficient or
constant data.

## Presentation boundary

`InsightPanel` permits users to edit only the display copy or hide/restore an
insight. The deterministic numeric result and evidence object remain unchanged.
The review UI clearly announces `AI disabled`; it has no provider dependency.
Durable per-user presentation preferences belong to Phase 20 workspace
persistence.

## Verification

```powershell
python -m pytest services/python-api/tests/test_deterministic_insights.py
pnpm --filter @charto/web test
pnpm check
```

Phase 19 is intentionally limited to the tracking-only `TASK-115` placeholder.
