# Changelog

Condensed project history, newest first. Replaces the old per-task `13_status/HANDOFF_LOG.md` ceremony (15-field template, ~1000 lines) with a plain record of what shipped and why. Hand-maintained — add a few lines per meaningful change; no generation script.

Entries marked **(uncommitted)** exist only in the working tree as of 2026-08-05 — see `STATUS.md`.

---

### 2026-08-05 — Real-project numeric-conversion fix
Fixed a bug affecting real (non-demo) projects: the Data Setup "create chart-ready dataset" BFF (`apps/web/app/api/projects/[projectId]/data/prepare/route.ts`) hardcoded every cleaning finding as rejected, so a column like `Sales ($)` stayed text forever and the recommendation engine correctly returned zero chart candidates — surfacing as an unexplained "No suggestions remain" with no way forward. This was the same bug already fixed for the demo project on 2026-07-30, just never applied to the real user path. Now auto-approves actionable, non-destructive `convert_number` findings only; anything destructive or non-numeric stays rejected. Does not retroactively repair dataset versions created before this fix — redo the final Data Setup step for an affected project.

### 2026-07-30 — Client demo data/export repair (uncommitted)
Fixed the client demo: its numeric columns (Revenue, Profit, Conversions, etc.) had been stored as text because the original demo provisioner rejected all cleansing findings, so charts rendered with empty 0–1 axes. Demo provisioning now approves non-destructive numeric-text conversions; existing text-only demos get a one-click repair that creates a corrected dataset version and reconnects all saved charts/dashboard without deleting history. Showcase page reworked into a guided Brand Kit → Data → Charts → Export walkthrough with direct PNG/transparent-PNG/PowerPoint downloads per chart.

### 2026-07-30 — Client demo project + chart polish (uncommitted)
Added a one-click "Prepare client demo" action that seeds a full sample project (24-row dataset, Brand Pack, 8 saved charts, dashboard) for demos; idempotent and self-repairing on rerun. Fixed several chart-rendering issues (series alignment, line/area smoothing, bubble/scatter scaling, responsive canvas sizing). Added "Unlock alternative colors" / "Restore Brand Pack colors" so a chart can temporarily deviate from a locked Brand Pack without weakening the saved brand.

### 2026-07-30 — Branded chart exports + editor fidelity (uncommitted)
Fixed a bug where a locked Brand Pack's colors could still be overridden by chart-local palette or by applying a preset. Manual editor gained solid/gradient fill, column shape, label position/badge/shadow controls and clear on/off toggles for chart elements. Export now persists the current chart version, downloads real PNG/transparent-PNG/PowerPoint, and native PowerPoint export uses the exact saved Brand Pack colors instead of the Office theme.

### 2026-07-30 — Chart runtime crash fix + sign-out control (uncommitted)
Fixed a crash (`Cannot read properties of undefined`) where custom canvas-overlay plugins (lollipop, dumbbell, gauge) fired on unrelated chart types because Chart.js's global plugin registration doesn't scope by chart. Overlays now require an explicit `enabled` flag from their own chart config. Added a direct sign-out control to the chart workspace header.

### 2026-07-30 — Chart engine wave 3: full 65-type coverage (uncommitted)
Extended `packages/chart-core` from 32 to all 65 audited chart types: 7 pro-analytics (Pareto, bullet KPI, Marimekko, bump chart, control chart, correlation scatter, box plot), 8 KPI/gauge (progress ring, speedometer, battery, thermometer, KPI tiles, NPS gauge, etc.), 18 Creative Lab types (Sankey, heat map, radial treemap, waffle, funnel, etc.). Added a regression asserting the supported-type set exactly matches the shared contract's chart-type registry, so a contract type can no longer exist without a renderer.

### 2026-07-30 — Chart engine wave 2: visual language + 13→32 types (uncommitted)
Ported the original prototype's real visual language into the Chart.js adapter (gradient fills, density-aware label sizing/rotation, adaptive precision, headroom, tooltip/animation polish) and extended coverage from the initial 13 Tier-1 types to 32, adding grouped/stacked variants, waterfall, lollipop, dumbbell, histogram, and more.

### 2026-07-30 — Chart workflow integration (uncommitted)
Connected Data Setup to chart creation: finishing data review now actually creates a dataset version (it previously stopped at an in-browser "reviewed" state with no backend call), which then flows into a real recommendations page and manual editor for the project.

### 2026-07-28 — Local data-origin fix (uncommitted)
Fixed a dev-only bug where opening the app via `127.0.0.1` instead of `localhost` caused upload requests to be rejected as cross-origin. Development now treats `localhost`/`127.0.0.1`/loopback IPv6 as equivalent when protocol and port match; production keeps exact-origin matching.

### 2026-07-28 — In-app guided product tour (uncommitted)
Added a 9-step guided tour at `/tour` walking through a sample "Regional Sales Review" project end to end (setup → Brand Pack → data → recommendations → manual design → saved charts/dashboard → presentation → insights → export), with copy-ready sample data and per-project local progress tracking.

### 2026-07-28 — Brand Pack save fix + paste-data polish
Fixed a Next.js server-action bug that broke Brand Pack saving (a `"use server"` module exported a plain object, which Next.js 16 rejects). Palette HEX inputs now validate and normalize as you type. Copy/paste data entry got a real spreadsheet-style preview (headers, row/column indices, scrolling) instead of a raw textarea.

### 2026-07-28 — Credentialed localhost owner access
Replaced the passwordless local-dev identity with five credentialed local accounts (PBKDF2-hashed passwords, signed HTTP-only session cookies, 8-hour expiry), each with its own workspace. Loopback-only; fails closed in production or on non-loopback hosts. See `docs/auth/LOCAL_DEVELOPMENT_ACCESS.md`.

### 2026-07-27/28 — Local dev tooling and docs
Added `RUN_CHARTO.bat` (setup/start, portable source packaging, PostgreSQL backup), `CHARTO_TRANSFER_GUIDE.html` and `HOW_TO_START_CHARTO.html` beginner guides, and a dev-only CSP relaxation for Next.js/Turbopack HMR (production CSP unchanged) plus an app icon.

### 2026-07-26 — Post-Phase-21 hero and Brand Pack visual fidelity correction
Rebuilt the landing hero chart animation and the Brand Pack's interactive palette-wave canvas to match the original reference behavior (multi-layer pie, orbit motion, hover/focus color-wave, pointer-following ripple).

### 2026-07-26 — TASK-120: Production readiness (Phase 21)
Added request IDs/structured logging, security headers, per-actor rate limiting, upload malware-pattern scanning, same-origin mutation protection, owner-controlled data retention/deletion with audit trail, dynamic editor code-splitting, cached previews, and measured performance/backup-restore validation. 84 Python + 82 web tests passing at completion.

### 2026-07-26 — TASK-117: Full workspace persistence (Phase 20)
Added a complete state-recovery envelope (Brand Pack, dataset, chart, dashboard, presentation, insight preferences, route/panel/zoom/selection), debounced idempotent autosave, explicit labelled checkpoints, resume-after-login, and state-aware project duplication.

### 2026-07-26 — TASK-115: Optional insight providers (Phase 19)
Added optional remote/local LLM-backed insight enhancement behind explicit consent, off by default. Structured prompts exclude raw data; numeric claims are validated against the deterministic engine; failures fall back to the deterministic result. Encrypted credential storage.

### 2026-07-26 — TASK-110: Deterministic insight engine (Phase 18)
Added a pure, reproducible insight engine (highest/lowest value, change, trend, target variance, contribution, concentration, outliers, correlation, top driver) computed from normalized data with no AI dependency; insights are editable/hideable in the UI.

### 2026-07-26 — TASK-100: Export engine (Phase 17)
Added PNG, transparent PNG, SVG, PDF, and PPTX export with a job queue and history. Native/editable PowerPoint charts for the 13 Office-compatible families; documented high-resolution image fallback with an explicit warning for the rest. Golden-file digest tests.

### 2026-07-26 — TASK-095: Template catalog and presentation canvas (Phase 16)
Added `packages/template-core` (freeform drag/resize/undo-redo presentation-document model), a published-template catalog, and `postgres-presentation-repository.ts` for persistence. Shipped gated behind `CHARTO_VISUAL_TEST=1` with fixture data — never wired into the real app (see `STATUS.md` "Next up").

### 2026-07-26 — TASK-090: Template import foundation (Phase 15)
Added admin-authorized PPTX import: safe OPC/zip inspection, theme/media/slide-slot extraction into `layout_json`, SVG previews, append-only versioning, publish/unpublish. Admin-only API; no public catalog read endpoint.

### 2026-07-26 — TASK-080: Saved charts and dashboard (Phase 14)
Added append-only chart versioning (rename/duplicate/archive/restore), and a dashboard builder with persisted layout/order/sizing bound to exact chart versions.

### 2026-07-26 — TASK-077: Manual chart builder (Phase 13)
Added the full manual chart editor: type/axis/series mapping, 9 presets, palette, labels/legend/grid/axis formatting, undo/redo, live preview bound to the shared chart specification.

### 2026-07-26 — TASK-075: Recommended charts interface (Phase 12)
Added the UI for Phase 11's ranked recommendations: preview, reason, Brand Pack styling applied to a cloned spec, honest "advanced renderer required" fallback for unsupported types, handoff to the manual editor.

### 2026-07-26 — TASK-070: Auto chart recommendation engine (Phase 11)
Added a deterministic Python engine that profiles a normalized dataset (cardinality, temporal/ordered fields, correlation/distribution/part-to-whole suitability) and returns up to 5 ranked chart candidates with plain-language reasons and warnings. Pure service, no endpoint/AI/persistence.

### 2026-07-26 — TASK-060: Chart.js engine migration (Phase 10)
Migrated the original prototype's Tier-1 chart types (13 initially) into a typed adapter consuming the shared chart specification, with presets, Auto Design, full chart help, and 60-snapshot undo/redo. Raw Chart.js config kept private to the adapter.

### 2026-07-26 — TASK-057: Shared chart specification (Phase 9)
Defined the engine-independent chart contract (Zod + Pydantic, validated against shared fixtures): chart type, immutable `datasetVersionId`, encoding, style overrides, content. All 65 audited chart identifiers registered (not all had renderers yet). Brand Pack inheritance resolved through a shared merge function.

### 2026-07-26 — TASK-055: Data cleansing and dataset versioning (Phase 8)
Added 14 deterministic cleaning rules (dupes, blanks, malformed dates, currency symbols, etc.) producing stable findings with severity/explanation/suggested action; explicit approve/reject; destructive-change confirmation; immutable Zstandard-compressed Parquet dataset versions with audit events. Original upload never mutated.

### 2026-07-26 — TASK-050: Data Setup interface (Phase 7)
Added the three source cards (paste, upload, download template) and the full review journey: workbook/sheet/table selection, column mapping, profile, cleansing-review confirmation. Ends at a reviewed (not yet persisted) dataset — Phase 8 added persistence.

### 2026-07-26 — TASK-040: Data backend foundation (Phase 6)
Added signed upload grants, immutable original storage, and bounded server-side workbook inspection (visible/hidden sheets, Excel tables, named ranges, merged cells, header/type inference) for XLSX/XLS/CSV with security fixtures for macro/zip-bomb/encryption cases.

### 2026-07-26 — TASK-030: Brand Pack setup (Phase 5)
Added per-project Brand Pack: transparent PNG/SVG logo (validated, stored immutably), 6-color palette, typography, chart defaults, versioning, and a live preview. New charts inherit Brand Pack defaults; chart-level overrides remain possible.

### 2026-07-26 — TASK-025: Projects and My Co-Workspace (Phase 4)
Added persistent workspaces/projects: folders, create/rename/duplicate/archive/restore, search/filter/sort, recent ordering, resume routing. Server-side membership authorization on every read/write.

### 2026-07-26 — TASK-020: Landing, login, authentication (Phase 3)
Recreated the landing hero/nav from the reference design, added Supabase email/password auth with PKCE password recovery, and protected-route redirects to My Co-Workspace.

### 2026-07-26 — TASK-010: Charto design system (Phase 2)
Extracted the reference visual language into `packages/design-system`: tokens, buttons/inputs/cards/modals/tabs/toolbars, focus-visible and reduced-motion support, responsive showcase.

### 2026-07-25/26 — TASK-000: Repository foundation (Phase 1)
Established the pnpm/Turborepo monorepo, Next.js web app, FastAPI service, PostgreSQL via Docker Compose, Alembic migrations, CI, and health endpoints.

### 2026-07-25 — Reference audit (Phase 0)
Audited the original prototype (`00_reference/inspiration.html`, now read-only): 65 chart types, 9 visual states, UI components, export behavior, data-import flows. Basis for everything built afterward.
