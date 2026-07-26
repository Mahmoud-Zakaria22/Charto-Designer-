# Phase 3 Visual Approval

## Approval result

The Phase 3 landing and authentication compositions are approved as faithful
continuations of the audited Charto reference and the Phase 2 design system.
They are not a generic SaaS template.

## Preserved landing language

- segmented circular Charto mark and two-line wordmark;
- fixed white navigation with product anchors and login/start actions;
- the original “Design less. Impress more.” message and supporting copy;
- asymmetric copy-and-chart hero composition;
- large circular, multicolor chart showcase with orbit, metric, PowerPoint, and
  analytics-team details;
- teal, orange, yellow, pink, and deep-blue brand palette;
- blue-biased shadows, rounded cards, pill controls, and premium restrained
  motion;
- animated-chart, brand-ready, and presentation-ready feature promises;
- stacked mobile composition that retains the chart showcase instead of
  replacing it with a generic illustration.

The additional workflow section supports the existing secondary CTA without
introducing a Phase 4 product flow.

## Authentication composition

The desktop login page uses the same logo, gradients, chart vocabulary, display
type, color system, and card treatment as the landing page. The auth card keeps
the form focused and readable while the supporting chart composition preserves
the product identity. Reset, update-password, loading, and error states use the
same shell and reusable design-system controls.

## Responsive and motion review

- Desktop baseline: 1440 × 1000 viewport, full-page landing capture.
- Mobile baseline: 390 × 844 viewport, full-page landing capture.
- Login baseline: 1440 × 1000 viewport, full-page capture.
- Navigation simplifies on mobile while retaining the logo and primary action.
- Hero CTAs, feature cards, chart labels, workflow cards, and footer remain
  unclipped at the reviewed widths.
- `prefers-reduced-motion: reduce` removes hero animation and transition motion;
  this is asserted in the browser suite.

## Regression evidence

Approved Playwright baselines:

- `apps/web/tests/visual/landing.spec.ts-snapshots/landing-desktop-win32.png`
- `apps/web/tests/visual/landing.spec.ts-snapshots/landing-mobile-win32.png`
- `apps/web/tests/visual/landing.spec.ts-snapshots/login-desktop-win32.png`

The suite compares full-page output with animations disabled and permits at
most a 0.1% pixel difference. Baselines must be updated only after an intentional
visual review.

## Boundaries

No protected reference file was edited. Phase 3 does not implement Brand Pack
Setup, chart creation, data upload, saved charts, dashboards, exports, or any
other Phase 4+ behavior.
