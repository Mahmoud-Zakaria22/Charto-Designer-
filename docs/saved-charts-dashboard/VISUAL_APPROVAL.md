# Phase 14 Visual Approval

## Reviewed states

- Desktop: 1440 × 1050 viewport, full saved-chart library and two-column
  dashboard.
- Mobile: 390 × 844 viewport, stacked library, controls, and chart cards.
- Behavior: rename and dashboard save/export notices.

## Approval

The screenshots preserve Charto's audited deep navy, teal, aqua, coral, gold,
soft-white surfaces, display typography, grid texture, rounded chart cards, and
compact workspace controls. The library and dashboard remain visually distinct,
exact version labels are readable, chart controls retain keyboard focus styles,
and mobile content stacks without horizontal clipping.

Reduced-motion behavior inherits the existing application and chart-adapter
policy. The route is deterministic visual evidence; PostgreSQL behavior is
validated separately.

Approved baselines:

- `apps/web/tests/visual/saved-charts-dashboard.spec.ts-snapshots/saved-charts-dashboard-desktop-win32.png`
- `apps/web/tests/visual/saved-charts-dashboard.spec.ts-snapshots/saved-charts-dashboard-mobile-win32.png`
