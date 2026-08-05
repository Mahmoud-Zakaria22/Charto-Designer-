# Charto Presentation Studio — Vision & Implementation Plan

Approved 2026-08-05. This is the living reference for where the presentation-building capability is going and why. Update the status markers below as pieces land — see `STATUS.md` and `CHANGELOG.md` at the repo root for the current build checkpoint.

## Context

Charto can already turn spreadsheets into branded, versioned charts. The missing last mile is turning those charts into a finished, presentable deck. The raw ingredients for a "drag charts into a PPTX template" feature already existed but were built as disconnected islands: a real slot-extraction pipeline in the PPTX importer, a freeform (not slot-aware) presentation canvas rendered from fixture data only, a real-but-unused persistence repository, and a PPTX export renderer that ignores composed presentations entirely (see `docs/presentation-canvas/README.md` for what Phase 16 actually shipped).

The ask is bigger than wiring those islands together: this is meant to be the flagship capability — the reason someone chooses Charto over PowerPoint, Google Slides, Canva, or Gamma.

## Design Principles

Two traditions, stated concretely so they're not just flavor text:

- **Apple discipline** — constrain, don't clutter. Content snaps into a small number of professionally-designed states (slots) instead of arbitrary pixel placement. Every interaction has one obvious right answer. Motion and empty states get the same care as the core feature.
- **Microsoft governance** — every artifact is versioned, auditable, and owned. Nothing is silently overwritten. Brand and data integrity are enforced by the system, not by user discipline. AI is an optional, clearly-labeled assist layer on top of a deterministic core — never a black box, matching the precedent already set by the insights engine (`services/python-api/app/insights/`).

## The core idea

A Charto presentation element never stores a picture of a chart — it stores a `chartVersionId`. The deck stays **alive**: when a chart is updated, the presentation can show "3 slides have a newer chart version available" and update on request, never silently. Nobody else does this, because nobody else has Charto's immutable chart-version + Brand Pack + dataset-version spine underneath. Every other differentiator below builds on this one structural fact.

## Differentiators (beyond "drag chart into slot")

1. **Live slides, not pictures** — chart elements render a real `ChartCanvas` bound to a `chartVersionId`, not a flattened image, until the moment of export.
2. **Slot Intelligence** — slots are typed (chart/text/image/shape) and sized; you can't drop the wrong thing in the wrong place or produce an overlapping mess. Power users can still switch a slide to freeform.
3. **Brand Guardian** — deterministic, always-on check that flags off-brand color/typography use per slide, reusing the existing Brand Pack resolver — never blocking, always visible.
4. **Auto-Compose** — one click turns a set of saved charts into a full first-draft deck: matches a template, fills slots by chart type/order, drafts titles from insight titles and speaker notes from insight text. Fully deterministic baseline; an optional AI phrasing pass can be layered on top later, off by default.
5. **Data-Sourced Speaker Notes** — the deterministic insights engine already produces ready sentences (`title`/`text`) with full evidence per dataset version (`services/python-api/app/insights/contracts.py:61-67`) — nearly free to surface as editable, per-slide notes.
6. **True-Fidelity Export** — PPTX export actually reads the composed deck and keeps the 13 Office-compatible chart families natively editable in PowerPoint, not just for single charts but for a whole deck.
7. **Version History** — every autosave is an immutable version (repository already supports this); a simple restore panel reuses that instead of inventing new state.

Explicitly **not** in scope for V1 or V2: real-time multiplayer co-editing. It's a legitimate future differentiator but a distinct infrastructure investment (presence, conflict resolution) that shouldn't gate shipping the core capability.

## Page-by-page information architecture

| Route | Purpose |
|---|---|
| `/projects/[projectId]/presentations` | Hub: list presentations (new, reopen, duplicate, archive) — same pattern as the existing saved-charts dashboard. |
| `/projects/[projectId]/presentations/new` | Template gallery: search/filter published templates by category/tag, preview, "Use this template" or "Auto-Compose with this template." |
| `/projects/[projectId]/presentations/[presentationId]` | The editor. Left: slide navigator. Center: canvas with slot-constrained live-chart placement. Right: tabbed panel — Saved Charts / Insights & Notes / Brand & Design / Layers. Top: undo/redo, Brand Guardian status, autosave status, Present, Export. |
| `/projects/[projectId]/presentations/[presentationId]/present` | Full-screen presenter view with speaker notes and next-slide preview. (V2) |
| Export dialog (in-editor, not a route) | Format choice, per-chart native-vs-fallback notice (reuses the existing chart-export compatibility pattern), download or async job status. |

## Phased roadmap

### V1 — Foundation

Goal: a real, live, slot-constrained presentation editor with true export. No AI, no auto-compose yet — but the spine everything else depends on.

| # | Piece | Status |
|---|---|---|
| 1 | **Slot-aware data model** — `packages/template-core`: mirror the backend's `EditableSlot`/`TemplateSlideLayout` into TypeScript; add `slots: TemplateSlot[]` to `PresentationSlide` and `slotId: string \| null` to placeable elements; `constrainToSlot()` alongside the existing `constrainBounds()`, enforced directly inside `addPresentationElement`/`updatePresentationElement` so it can't be bypassed by a UI call site. | **DONE** (2026-08-05) |
| 2 | **Expose slot geometry to the app** — added `PostgresPresentationRepository.getTemplateVersionLayout()`, reading `layout_json` from a template's *current, published* version only (same public-read authorization boundary as the catalog query) and defensively parsing it into `TemplateSlideLayout[]` — malformed slot entries are dropped individually rather than failing the whole layout. No new Python endpoint needed. | **DONE** (2026-08-05) |
| 3 | **Live chart rendering in the canvas** — added `PresentationChartElement`, a bridge component that mounts the existing `mountChartJs` lifecycle adapter on a real canvas given a resolved `{specification, data}` pair, replacing the hard-coded four-bar CSS mock. Renders a bare canvas (not the full `ChartCanvas` wrapper) so it stays presentational — the slide element it's nested inside already owns the accessible name and `role="button"` for drag/resize; a nested `role="img"` would have duplicated it (caught by the new tests). Shows an explicit "Chart unavailable" state when a `chartVersionId` can't be resolved (e.g. archived chart) rather than silently rendering nothing. `PresentationWorkspace` now takes a `chartData` prop (`chartVersionId → {specification, data}`); resolving that from real chart/dataset data server-side is piece 5. | **DONE** (2026-08-05) |
| 4 | **Chart thumbnails** — generate a thumbnail on chart-version save via the existing `render_png`, stored as an immutable asset the same way template previews already are. Needed for a usable "Saved Charts" picker panel. | Next |
| 5 | **Real routes and data wiring** — build the production routes in the table above on top of `PostgresPresentationRepository` and `PostgresChartRepository` (both real/tested, just unused by a production route today). Retire the `CHARTO_VISUAL_TEST`-gated dev route as the production surface, keeping a fixture-driven route only for Playwright visual regression. | Planned |
| 6 | **PPTX export rewrite** — `render_pptx` currently ignores `source.presentation_document` and hardcodes one chart per slide. Rewrite to iterate every slide's elements at their real slot/absolute bounds, native/editable Office charts for the 13 supported families, image-fallback for the rest, text/shape/icon elements too. | Planned |
| 7 | **Version history panel** — thin UI over the already-append-only `presentation_versions` table; no new persistence needed. | Planned |

### V2 — Differentiation (roadmap, not yet scoped for build)

Auto-Compose (deterministic baseline: template match + slot fill by chart type/order + insight-sourced titles/notes), Brand Guardian checks, editable data-sourced speaker notes, "N charts have newer versions" refresh flow, and — only after the deterministic baseline is solid — an optional AI phrasing layer reusing the existing provider transport (`services/python-api/app/insights/providers.py:31-88`) with a new task-specific prompt/schema (the transport/retry/consent shell is reusable; the insight-specific prompt and output contract are not, and would need siblings, not a rewrite).

### V3 — Scale & governance (roadmap, further out)

Presenter mode, per-slide comments/approval, real-time multiplayer (separate infra decision, not assumed).

## Explicit V1 non-goals

No AI in V1. No Auto-Compose in V1 (its deterministic building blocks — recommendation ranking, insight text — already exist, but the composition logic itself doesn't and is V2). No presenter mode or collaboration in V1. Freeform (non-template) presentations keep working exactly as today.

## Verification

- Component/unit tests for `constrainToSlot`, slot-typed element validation, and the `chartVersionId → live render` bridge (mirroring existing `chart-core` test patterns).
- Extend `postgres-presentation-repository.integration.test.ts` for the new `layout_json` read and thumbnail asset linkage.
- Extend `services/python-api/tests/test_exports.py` golden fixtures to cover a real multi-slot, multi-element presentation export (not just the current one-chart stub), asserting native chart XML for supported families and image fallback for the rest.
- Manual: create a presentation from a real published template, place two different saved charts into two different slot types, confirm live re-render on chart-version change, export to PPTX and confirm it opens correctly in PowerPoint with the placed chart editable.
