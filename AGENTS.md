# AGENTS.md — Repository Operating Rules

## Mission

Build Charto Designer as a public SaaS without losing the visual quality or working concepts already present in the inspiration HTML.

## Mandatory workflow for every agent

1. Read this file.
2. Read `13_status/PLAN_STATUS.md`.
3. Read the task file assigned to you.
4. Inspect `00_reference/inspiration.html` only for relevant behavior and visual language.
5. State your allowed paths before editing.
6. Do not edit another active agent's paths.
7. Implement the smallest complete task.
8. Run the required validation.
9. Update the task status through `scripts/update_plan.py`.
10. Write a handoff in `13_status/HANDOFF_LOG.md`.

## Protected reference files

These files are read-only:

- `00_reference/inspiration.html`
- `00_reference/customer_journey_map.png`

Never refactor or overwrite them. New production code belongs in the future application folders described in `02_architecture/REPOSITORY_STRUCTURE.md`.

## Shared-file ownership

Only the orchestrator may normally edit:

- root dependency files;
- lockfiles;
- root TypeScript/Python configuration;
- CI configuration;
- shared contracts;
- database migration ordering;
- `13_status/PLAN_STATUS.md` structure;
- architecture decision records.

Feature agents may request a shared-file change in their handoff.

## Agent boundaries

- Frontend agents must not implement spreadsheet parsing or cleansing algorithms.
- Data agents must not create UI styling or edit React components.
- Chart agents must consume normalized datasets and chart specifications, not raw uploads.
- Template/export agents must not redefine chart recommendation rules.
- AI agents must not become required for deterministic cleansing or basic chart generation.
- QA agents must not silently expand product scope.

## Definition of done

A task is done only when:

- acceptance criteria are met;
- relevant tests pass;
- changed files are within allowed paths;
- no secrets are included;
- documentation is updated;
- status is updated;
- a handoff is written.
