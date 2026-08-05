# Charto Designer — Status

_Hand-maintained. Update this when something material ships or changes — there is no generation script._

Last updated: 2026-08-05

## Shipped

Auth (Supabase, with a credentialed local-dev bypass — see `docs/auth/LOCAL_DEVELOPMENT_ACCESS.md`), My Co-Workspace (projects/folders/search/archive), Brand Pack (logo/palette/typography/chart defaults), data intake (upload + paste) with deterministic cleansing and immutable versioned datasets, a shared TypeScript/Python chart specification, the Chart.js engine (all 65 audited chart types render), deterministic + ranked auto chart recommendations, a manual chart editor, saved charts with version history and a dashboard builder, PPTX template import (admin-only backend — see "Next up"), a presentation canvas (freeform drag/resize, currently fixture-driven rather than wired to real data), PNG/transparent-PNG/PowerPoint export (native-editable for the 13 Office-compatible chart families, high-resolution image fallback for the rest), deterministic insights plus optional AI-provider enhancement (off by default), full workspace autosave/checkpoint/resume, and production hardening (rate limiting, CSP, secure headers, retention/deletion controls, backup/restore validated).

A one-click "client demo" project seeds a full sample dataset, Brand Pack, eight saved charts, and a dashboard for demos.

## In progress / not yet committed

A large amount of follow-up work exists only in the current uncommitted working tree (check `git status`) — it has not been checkpointed into Git:

- In-app guided product tour (`apps/web/app/tour`, `apps/web/features/tour`)
- Data Setup → Charts workflow wiring, so completing data cleansing actually flows into recommendations instead of dead-ending
- Chart engine visual language overhaul and full chart-type coverage (grew from 13 to all 65 audited types, in three waves)
- Chart runtime crash fix (a custom canvas-overlay plugin crashed on ordinary charts) plus a sign-out control on the chart workspace
- Branded chart export fidelity fix (a locked Brand Pack now correctly wins over local chart palette overrides everywhere, including native PowerPoint export)
- Client demo project + a repair path for existing demos that had text-typed numeric columns
- **Real-project numeric-conversion fix** (`apps/web/app/api/projects/[projectId]/data/prepare/route.ts`): the BFF that creates a dataset version from real (non-demo) Data Setup was hardcoding every cleaning finding as rejected, including safe numeric-text conversions — the exact bug already fixed for the demo project, but never applied to real user projects. A column like `Sales ($)` was silently left as text forever, so the recommendation engine correctly found zero numeric-chart candidates ("No suggestions remain", 0 recommendations) with no explanation. Now auto-approves only actionable, non-destructive `convert_number` findings, matching the demo project's already-reviewed logic exactly. **Does not retroactively fix datasets prepared before this fix** — see known open risks.

Review and commit this as one or more logical commits before starting new feature work — see `CHANGELOG.md` for what each piece does.

## Next up

**Charto Presentation Studio** — turning the presentation canvas into the flagship capability: live, slot-constrained chart placement in real PPTX templates with true-fidelity export. Full vision, differentiators, page-by-page plan, and the piece-by-piece V1 build checklist live in [`docs/presentation-canvas/VISION_AND_IMPLEMENTATION_PLAN.md`](docs/presentation-canvas/VISION_AND_IMPLEMENTATION_PLAN.md).

V1 progress: piece 3 of 7 done. (1) slot-aware data model in `packages/template-core`. (2) `PostgresPresentationRepository.getTemplateVersionLayout()` reads real slot geometry from a template's current published version. (3) the presentation canvas renders real live charts via `mountChartJs` instead of a CSS mock, with an explicit fallback for unresolvable charts. Next: chart thumbnail generation (needed for a usable "Saved Charts" picker panel).

Also discovered (not caused by this work, not fixed — flagged for whoever reviews the large uncommitted diff): 4 pre-existing Playwright visual specs (`chart-migration`, `manual-chart-editor`, `recommended-charts`, `saved-charts-dashboard`) fail on a duplicate "Line chart" heading in the chart-help modal — likely from the uncommitted chart-engine wave 2/3 work.

## Known open risks

Carried forward from project history — verify still true before relying on any of these:

- No object storage yet; uploads, logos, templates, and exports all live in bounded PostgreSQL storage.
- Only the 13 original Office-compatible chart families remain natively editable in exported PowerPoint; the rest use a documented high-resolution image fallback.
- Deployment (staging/production) was never started — this is a local-only application today.
- Malware scanning for uploads is a stated pre-launch requirement and is not implemented.
- Local dev auth (`CHARTO_LOCAL_DEV_AUTH=1`) is loopback-only; never enable it outside local development.
- Any dataset version created before the 2026-08-05 numeric-conversion fix (above) may have numeric-looking columns stuck as text with zero chart recommendations. There's no bulk repair for real projects (only the demo project has a one-click repair) — redo the final Data Setup step for the affected project to create a corrected version.
