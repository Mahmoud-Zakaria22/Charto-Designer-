# TASK-040 — Data Pipeline Backend

**Owner:** Data backend agent  
**Dependencies:** TASK-000, upload contracts  
**Allowed paths:** `services/python-api/app/data_pipeline/**`, tests  
**Status:** NOT_STARTED

## Outcome

Excel/CSV files are inspected, profiled, cleaned, normalized, and versioned.

## Acceptance criteria

- multiple sheets detected;
- Excel tables/ranges detected;
- safe samples returned;
- column types inferred;
- deterministic findings returned;
- original file remains immutable;
- normalized Parquet dataset saved;
- fixture tests pass.
