# TASK-095 — Template Catalog and Slide Canvas

**Owner:** Template frontend agent / orchestrator
**Dependencies:** `TASK-010`, `TASK-080`, `TASK-090`
**Allowed paths:** `packages/template-core/**`;
`apps/web/features/presentations/**`; visual-test presentation route, tests and
snapshots; presentation models and ordered migration `20260726_0007`; narrow
template catalog metadata; `docs/presentation-canvas/**`; this task; canonical
status and append-only handoff; narrow package/quality wiring
**Status:** DONE

## Outcome

Users select imported templates and compose persistent presentations with saved
charts in an editable slide canvas.

## Acceptance criteria

- published template catalog, filters and preview;
- create presentation from an immutable template version;
- slide navigator and editable canvas;
- drag, resize, guides and snapping;
- layers, saved charts, icons, shapes, text and Brand Pack colors;
- bounded undo and redo;
- authorized autosave and exact reopen persistence;
- no export or insight implementation.

## Required validation

```powershell
docker compose up -d --wait
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
charto-check-database
pnpm --filter @charto/template-core lint
pnpm --filter @charto/template-core typecheck
pnpm --filter @charto/web test:presentations:integration
pnpm --filter @charto/web lint
pnpm --filter @charto/web typecheck
pnpm --filter @charto/web test
pnpm --filter @charto/web test:visual
pnpm check
python scripts/validate_plan.py
git diff --check
```
