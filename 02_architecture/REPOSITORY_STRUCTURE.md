# Target Repository Structure

```text
charto-designer/
├─ apps/
│  └─ web/
│     ├─ app/
│     │  ├─ (public)/
│     │  ├─ (auth)/
│     │  ├─ workspace/
│     │  ├─ projects/[projectId]/
│     │  └─ api/
│     ├─ components/
│     ├─ features/
│     │  ├─ auth/
│     │  ├─ brand/
│     │  ├─ data-intake/
│     │  ├─ charts/
│     │  ├─ templates/
│     │  ├─ insights/
│     │  └─ workspace/
│     └─ public/
├─ services/
│  └─ python-api/
│     ├─ app/
│     │  ├─ api/
│     │  ├─ core/
│     │  ├─ data_pipeline/
│     │  ├─ chart_recommendation/
│     │  ├─ chart_rendering/
│     │  ├─ insights/
│     │  ├─ exports/
│     │  └─ models/
│     └─ tests/
├─ packages/
│  ├─ design-system/
│  ├─ contracts/
│  ├─ chart-core/
│  ├─ template-core/
│  ├─ editor-state/
│  └─ test-fixtures/
├─ database/
│  ├─ migrations/
│  └─ seeds/
├─ storage/
│  └─ templates/
├─ docs/
├─ plans/
├─ scripts/
├─ AGENTS.md
└─ PLANS.md
```

## Ownership rule

A task file must specify exact allowed paths. Two active agents must not own the same feature folder.

## Feature folder pattern

```text
features/data-intake/
├─ components/
├─ hooks/
├─ services/
├─ schemas/
├─ state/
├─ tests/
└─ index.ts
```

Data algorithms do not belong here. They belong in the Python service.
