# Phase 12 — Recommended Charts Interface

## Outcome

Phase 12 provides a reusable project-scoped recommendation workspace that
renders the approved Phase 11 result without reproducing its rules in React.
The visual-review route is available only when `CHARTO_VISUAL_TEST=1`; normal
production builds return not found for `/recommended-charts`.

The fixture route remains protected. Normal authenticated use is now available
at `/projects/{projectId}/charts`; see
`PROJECT_WORKFLOW_INTEGRATION.md`.

The implementation deliberately stops at a save-ready in-session chart draft.
Persistent saved charts and dashboards remain Phase 14 (`TASK-080`), while the
manual editor remains Phase 13 (`TASK-077`).

## Approved input boundary

The interface receives:

- an authorized project identity;
- one immutable normalized `datasetVersionId` and chart-ready rows;
- the ranked Phase 11 `rulesVersion`, profile summary, chart identifiers,
  scores, reasons, and warnings;
- preview specifications prepared by the trusted integration boundary;
- one immutable project Brand Pack version.

It does not receive an upload, workbook, cleaning decision, raw Chart.js
configuration, or a recommendation rule.

The Phase 12 review fixture is copied from the approved Phase 11
`percentage_composition` case. It is static evidence, not a second
recommendation implementation.

## Ranking and renderer behavior

Cards remain in backend order. The first candidate receives the deterministic
Top Match highlight, score is shown as a percentage, and reasons/warnings are
displayed unchanged.

Before a preview is rendered, the frontend requires all three identities to
match:

1. response `datasetVersionId`;
2. chart-data `datasetVersionId`;
3. preview-specification `datasetVersionId` and `chartType`.

A mismatch fails closed. A candidate outside the Phase 10 Tier 1 adapter shows
“Advanced renderer required”; it is never silently re-ranked or replaced with
a different chart. Selection, customization, and save-draft actions remain
disabled for that fallback.

## Brand Pack behavior

Supported preview specifications are cloned and resolved against the project
Brand Pack before reaching the public Chart.js lifecycle adapter. The resolved
style carries the saved palette, preset, color lock, grid, label, and legend
defaults. Neither the source chart specification nor Brand Pack is mutated.

## User actions

- **Use This Chart** selects a supported candidate while retaining the immutable
  data binding.
- **Open in Manual Editor** creates an explicit Phase 13 handoff intent; it does
  not create editor controls in this phase.
- **Save Chart Draft** creates an in-session, shared-specification-only draft
  marked as recommendation-sourced. It does not write to saved-chart storage.
- **Reject** removes a candidate from the current review without re-ranking the
  remaining cards.
- **Restore** restores the original deterministic order.

The live status dock announces each action and shows the applied Brand Pack
palette. The data/design boundary bar keeps normalized data identity separate
from rules and design identity.

## Accessibility and responsive behavior

- headings, ordered recommendation semantics, button names, canvas image labels,
  `aria-current`, and live status are exposed;
- unavailable actions use native disabled buttons;
- keyboard focus receives a high-contrast ring;
- motion is removed when reduced motion is requested;
- the two-column desktop grid becomes a single-column mobile review;
- the action/status checkpoint remains visible at both sizes.

## Phase boundary

No Phase 11 Python rule, API endpoint, database table, migration, raw upload
path, manual chart editor, saved-chart persistence, dashboard, template,
export, or insight behavior was added.

Phase 13 should consume the selected `ChartSpecification` and
`datasetVersionId`, add the production manual builder, and preserve the same
Brand Pack/data identity boundaries. It must not redefine recommendation
ranking or begin Phase 14 persistence.
