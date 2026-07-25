# Insight Engine Plan

## Three-tier design

### Tier 1 — deterministic Python

Always available.

- highest/lowest category;
- absolute and percentage change;
- trend direction;
- contribution/share;
- target variance;
- outlier detection;
- concentration;
- correlation warning;
- top drivers from decomposition rules.

### Tier 2 — remote API LLM

Optional.

- summarize deterministic facts;
- rewrite for executive tone;
- produce concise highlights;
- generate alternative wording;
- never invent data.

### Tier 3 — local LLM

Optional.

- user-configured local endpoint;
- provider health check;
- privacy-first mode;
- same provider contract as remote API.

## Provider interface

```python
class InsightProvider(Protocol):
    async def generate(self, request: InsightRequest) -> InsightResponse:
        ...
```

## Guardrails

- send aggregated facts rather than entire workbooks when possible;
- include chart specification and deterministic calculations;
- require structured JSON;
- validate returned numbers against source facts;
- show provider/model;
- allow edit, approve, regenerate, or disable;
- core chart creation works with no LLM.
