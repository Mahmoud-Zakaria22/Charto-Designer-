# Client Demo Project

The authenticated workspace includes **Create or repair client demo**. The
action creates or reopens one idempotent project named **Charto Executive
Showcase**. It is deliberately provisioned through the production authorization
and data boundaries, not through browser-only fixture state.

## Prepared content

- one 24-row regional growth CSV stored through the signed upload boundary;
- one inspected, normalized, immutable dataset version with category, series,
  and ten numeric measures; all non-destructive `numeric_text` findings are
  explicitly approved so the saved charts receive numbers rather than strings;
- one saved **Northstar Executive Brand** version;
- eight immutable saved chart versions:
  - shadowed regional area;
  - regional line;
  - customer-experience radar;
  - revenue-sized bubble opportunity map;
  - stacked market-share area;
  - grouped regional comparison;
  - revenue/profit combination;
  - marketing-efficiency correlation;
- one two-column executive dashboard bound to those exact chart versions;
- one responsive saved-chart showcase at `/projects/{projectId}/showcase` with
  four guided sections: Brand Kit, embedded prepared data, chart story, and
  export;
- direct PNG, transparent PNG, and PowerPoint actions on every saved chart card.

Two charts intentionally use a chart-local alternative palette. They
demonstrate that a user can depart from Brand Pack colors for one chart without
changing the saved project identity.

## Idempotence and authorization

Provisioning first searches the caller's own active workspace for the exact
demo name and description. An existing dataset version is reused only when its
24 rows and all ten expected measures have numeric schemas. A legacy text-only
demo is repaired by creating a new immutable numeric version, appending current
versions to all eight saved charts, and reconnecting the dashboard to those
exact versions. The original upload and old versions remain immutable. A
partial prior attempt is repaired without duplicating a complete demo.

Every project, Brand Pack, chart, and dashboard operation retains the existing
owner/editor membership checks. The upload uses a short-lived signed URL; the
browser never receives a database credential or trusted internal API secret.
The demo does not add a migration, authentication bypass, recommendation rule,
or special production tenant.

## Presentation workflow

1. Start PostgreSQL, the Python API, and the web app.
2. Sign in and open **My Co-Workspace**.
3. Choose **Create or repair client demo** and wait for the showcase to open.
4. Follow the numbered guide:
   - inspect the prepared Brand Pack;
   - review all 24 embedded rows and their normalized field types;
   - present the eight saved charts;
   - export directly from a chart card.
5. Use **PNG**, **Transparent PNG**, or **PowerPoint** on any card. PowerPoint
   stays editable for supported Office chart families and uses the documented
   high-resolution image fallback for advanced charts.
6. Choose **Polish this chart** to demonstrate element controls, chart finish,
   alternative colors, version saving, and the larger export dialog.

If a demo created before the numeric-data repair is opened directly, the
showcase displays **Repair demo and reload**. That server action runs the same
authorized idempotent provisioning path and reconnects the saved dashboard.
