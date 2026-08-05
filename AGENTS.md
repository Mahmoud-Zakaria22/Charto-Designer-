# AGENTS.md — Repository Operating Rules

## Mission

Build Charto Designer as a public SaaS without losing the visual quality or working concepts already present in the inspiration HTML.

## Before editing

1. Read `STATUS.md` for current capability and known risks.
2. Skim recent `CHANGELOG.md` entries for context on what changed and why.
3. Check `git status` and recent commits before assuming the working tree is clean.

## Protected reference files

These files are read-only. Never refactor, rename, or overwrite them:

- `00_reference/inspiration.html`
- `00_reference/customer_journey_map.png`

## Feature boundaries

These separations are load-bearing — violating them tends to reintroduce coupling that was deliberately removed:

- Frontend agents must not implement spreadsheet parsing or cleansing algorithms.
- Data agents must not create UI styling or edit React components.
- Chart agents must consume normalized datasets and chart specifications, not raw uploads.
- Template/export agents must not redefine chart recommendation rules.
- AI features must remain optional — deterministic cleansing and chart generation must never require them.

## Definition of done

- Acceptance criteria are met and relevant tests pass.
- No secrets are included.
- `STATUS.md` and/or `CHANGELOG.md` are updated when the change is material.
