# Backend Plan

## Runtime responsibilities

### Next.js server/BFF

- session handling;
- protected route checks;
- user-facing aggregation;
- signed upload requests;
- lightweight mutations;
- webhooks where appropriate.

### FastAPI

- workbook inspection;
- data profiling;
- deterministic cleaning;
- normalized dataset production;
- chart recommendation;
- chart render preparation;
- insights provider calls;
- export orchestration.

## Backend modules

```text
core/
  config.py
  security.py
  logging.py
  errors.py

data_pipeline/
  file_validation.py
  workbook_inspector.py
  table_detector.py
  type_inference.py
  profiler.py
  cleaning_rules.py
  normalizer.py

chart_recommendation/
  feature_extraction.py
  rules.py
  scorer.py
  explanations.py

chart_rendering/
  chart_spec.py
  plotly_adapter.py
  theme.py
  export.py

insights/
  deterministic.py
  provider.py
  remote_llm.py
  local_llm.py

exports/
  jobs.py
  pptx.py
  images.py
```

## Error model

Every API error should return:

```json
{
  "code": "DATASET_INVALID_HEADER",
  "message": "A readable header row could not be identified.",
  "details": {},
  "requestId": "uuid"
}
```

## Observability

- structured logs;
- request IDs;
- job IDs;
- performance timings;
- safe error details;
- no raw spreadsheet data in logs.
