# In-app beginner tour

## Purpose

The authenticated `/tour` route teaches the current Charto Designer workflow
with one consistent, copy-ready example. It is an application guide, not a
replacement for product persistence or a hidden way to access test-only
routes.

## Example used

- Project: `Regional Sales Review`
- Question: Which regions are above or below revenue target?
- Brand colors: `#454565`, `#2ED0BF`, `#CC2F67`, `#FFCB1E`
- Data columns: `Region`, `Revenue`, and `Target`
- Suggested visual: grouped column chart

## Behavior

- Signed-out visitors are redirected to `/login?next=/tour`.
- The tour uses the requested authorized project from
  `/tour?project=<project-id>`.
- If that project is unavailable, the most recently opened active project is
  selected.
- If the workspace has no project, the guide remains usable and explains when
  a project must be created.
- Progress is stored only in the current browser under a project-specific
  `localStorage` key. Restarting the tour clears that local progress.
- Copy buttons place the project brief, palette, or tab-separated data example
  on the clipboard.
- Live steps link to My Co-Workspace, Brand Pack, Data Setup, or the integrated
  project Charts & Design workflow.
- Recommendation and manual-design steps open the latest authorized normalized
  dataset version. Saved dashboard and presentation/export steps remain
  clearly labeled previews until their project routes are integrated.

## Entry points

- My Co-Workspace: **Take the step-by-step product tour**
- Project overview: **Open beginner tour**
- Direct route: `/tour`

## Validation

The guide is covered by:

- client interaction tests for navigation, clipboard examples, local progress,
  missing-project guidance, live chart navigation, and safe handling of the
  remaining preview steps;
- a server page test for authorized project selection;
- the workspace page test for its project-aware tour link;
- repository lint, typecheck, unit tests, and production build.
