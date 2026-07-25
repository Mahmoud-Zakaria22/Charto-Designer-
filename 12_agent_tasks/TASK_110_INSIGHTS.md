# TASK-110 — Insights Providers

**Owner:** Insights agent  
**Dependencies:** chart facts contract  
**Allowed paths:** insights backend/frontend feature  
**Status:** NOT_STARTED

## Outcome

Deterministic insights, optional API LLM, and optional local LLM share one interface.

## Acceptance criteria

- deterministic mode works offline;
- remote/local providers optional;
- output is structured and validated;
- numerical claims checked;
- provider failure does not block charts;
- audit metadata saved.
