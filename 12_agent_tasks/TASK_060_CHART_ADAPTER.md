# TASK-060 — Existing Chart Engine Migration

**Owner:** Chart frontend agent  
**Dependencies:** TASK-000, design system, chart contract  
**Allowed paths:** `packages/chart-core/**`, chart editor feature  
**Status:** NOT_STARTED

## Outcome

Existing Chart.js charts and controls are migrated from the inspiration file into typed modules.

## Acceptance criteria

- Tier 1 charts render;
- current palette/presets preserved;
- control changes are typed;
- undo/redo works;
- chart help works;
- element visibility works;
- saved chart spec is engine-independent;
- visual reference tests pass.
