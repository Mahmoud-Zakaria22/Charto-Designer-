# Template Catalog and Slide Canvas

Phase 16 introduces a published template catalog and a versioned presentation
document. A presentation always binds to one immutable template version and
each chart element binds to one immutable chart version.

For the current effort to turn this into a real, live, slot-constrained
presentation builder — vision, differentiators, page-by-page plan, and V1
build checklist — see
[`VISION_AND_IMPLEMENTATION_PLAN.md`](./VISION_AND_IMPLEMENTATION_PLAN.md).

## Editor behavior

- Catalog search and category filters operate only on published templates.
- The 16:9 canvas stores geometry in inches and snaps movement/resizing to a
  0.125-inch grid while constraining elements to the slide.
- Slides preserve explicit element order for deterministic layers.
- Text, shapes, icons, saved charts, brand colors, and text sizing are editable.
- Undo/redo keeps a bounded 60-snapshot local history.
- Autosave appends a new immutable `presentation_versions` record and advances
  the presentation's current-version pointer.
- Reopen loads the current document JSON exactly. Existing versions cannot be
  updated by application code or direct SQL.

## Security and integrity

Creation requires an owner/editor membership on the active project and a
currently published template version. Autosave verifies membership, document
identity, template identity, and that every referenced chart version belongs to
the same active project. Viewers may reopen but cannot modify.

## Verification

Run:

```powershell
corepack pnpm --filter @charto/template-core test
corepack pnpm --filter @charto/web test
corepack pnpm --filter @charto/web test:presentations:integration
corepack pnpm --filter @charto/web test:visual -- presentation-canvas.spec.ts
```
