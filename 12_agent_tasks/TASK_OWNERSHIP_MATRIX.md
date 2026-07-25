# Task Ownership Matrix

| Agent | Owns | Must not edit |
|---|---|---|
| Orchestrator | root, contracts, plan, integration | active feature internals |
| Design-system agent | `packages/design-system`, visual docs | data/backend logic |
| Landing agent | public routes and hero components | data pipeline |
| Auth/workspace agent | auth UI and workspace feature | chart engine |
| Brand agent | brand feature UI | raw workbook processing |
| Data frontend agent | data intake/review UI | Python algorithms |
| Data backend agent | Python data pipeline | React/design |
| Chart frontend agent | chart editor and Chart.js adapter | workbook parser |
| Recommendation agent | Python recommendation rules | editor UI |
| Template agent | template catalog/canvas | cleansing |
| Export agent | export service | unrelated UI |
| Insights agent | provider interface and insight UI | core cleaning |
| QA agent | tests and reports | scope expansion |

## Parallel execution rules

### Safe parallel group A

- design-system;
- data backend;
- database foundation;
- test fixtures.

### Safe parallel group B

After contracts are approved:

- landing/auth UI;
- brand UI;
- data frontend;
- chart adapter;
- recommendation engine.

### Safe parallel group C

After saved chart contract is stable:

- dashboard;
- template catalog;
- export service;
- workspace persistence;
- insights provider.

## Shared conflicts to avoid

Only orchestrator changes:

- lockfiles;
- root package files;
- generated API client;
- shared chart specification;
- database migration sequence;
- CI workflows.
