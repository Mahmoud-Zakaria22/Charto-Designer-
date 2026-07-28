# Phase 5 Brand Pack

## Scope

Each active project can save a reusable visual identity consisting of:

- an optional transparent PNG or SVG logo;
- six ordered palette colors;
- heading and body typography;
- logo placement;
- a default chart preset;
- label, legend, grid, and brand-color lock defaults.

The route is `/projects/[projectId]/brand`. It deliberately stops before data
intake, chart creation, dashboards, templates, and exports.

## Defaults and inheritance

New Brand Packs begin with the approved Charto palette:

```text
#014B63  #087F86  #2ED0BF  #FFCB1E  #CC2F67  #FF8707
```

Each palette slot provides both a visual color picker and a direct HEX field.
Typing `#454565` updates the wave and chart previews immediately; entering the
six digits without `#` is normalized automatically. Native form validation and
the server schema both require exactly six hexadecimal digits before a version
can be saved.

Future charts can consume `resolveChartBrandDefaults` to inherit the current
Brand Pack. A chart-level override is merged into a new result and never
mutates the Brand Pack. The Phase 5 preview demonstrates this boundary without
implementing the Phase 9 chart specification or a chart editor.

## Versioning

Saving inserts an immutable `brand_pack_versions` row. The current Brand Pack
is the highest version number for the project. The project row is locked while
the next number is allocated, so concurrent saves cannot create the same
version.

When a version is saved without a replacement logo, it references the existing
immutable logo asset. Reopening the route loads the latest version and the
eight most recent version summaries.

The Server Action module exports only the asynchronous save function. Initial
client form state stays in the client editor, which satisfies the Next.js
Server Action boundary and prevents save/reopen requests from falling into the
route error screen.

## Original logo preservation

`brand_logo_assets` stores the bounded original bytes, original filename, MIME
type, byte length, and SHA-256 checksum. Phase 5 uses PostgreSQL because it is
the approved durable tenant store already available to every runtime; it does
not write tenant logos to an instance-local folder. The table is intentionally
separate from Brand Pack versions so a future object-storage adapter can move
the binary without changing version semantics.

Accepted logos:

- `.png` with `image/png`, a valid PNG signature, and alpha transparency;
- `.svg` with `image/svg+xml`, valid UTF-8, and an SVG root.

The upload limit is 2 MB. SVGs containing scripts, event handlers, external or
data URLs, `foreignObject`, entities, doctypes, or CSS `url()` references are
rejected. Next.js Server Actions are bounded to 3 MB so the validated 2 MB file
plus multipart overhead can be accepted.

The authenticated logo route returns the original bytes with `nosniff`, a
restrictive Content Security Policy, a checksum ETag, and private caching.
Preview surfaces use a checkerboard so preserved transparency is visible.

## Validation

```powershell
python -m alembic -c database/alembic.ini upgrade head
python -m alembic -c database/alembic.ini current
python -m alembic -c database/alembic.ini check
corepack pnpm --filter @charto/web test
corepack pnpm --filter @charto/web test:brand:integration
python -m pytest services/python-api/tests
```
