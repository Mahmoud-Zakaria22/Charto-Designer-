# Agent Handoff Log

Append one entry after every task or meaningful partial checkpoint.

## Template

```text
Date:
Task:
Agent:
Status:
Changed files:
What was completed:
Validation:
Contract changes requested:
Known risks:
Next exact action:
Commit/branch/worktree:
```

---

Date: 2026-07-25
Phase: 0 — Reference Audit and Preservation
Task: PHASE-00
Agent: Orchestrator
Status: DONE
Branch or worktree: None — this planning directory is not currently a Git repository.
Allowed paths: `docs/audit/**`; Phase 0 registration/status in `13_status/tasks.json` and generated `13_status/PLAN_STATUS.md`; append-only `13_status/HANDOFF_LOG.md`.
Changed files: `docs/audit/EXISTING_FEATURES.md`; `docs/audit/CHART_TYPES.md`; `docs/audit/UI_COMPONENTS.md`; `docs/audit/EXPORT_BEHAVIOR.md`; `docs/audit/DATA_BEHAVIOR.md`; `docs/audit/VISUAL_REFERENCE.md`; nine PNGs under `docs/audit/screenshots/`; `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; this handoff.
Completed behavior: Audited the protected HTML and customer-journey image; documented branding, exact colors, hero and hero chart, navigation, landing sections, motion, all 65 chart types, chart/editor/element controls, nine presets, Auto Design, Chart Help, undo/redo, Excel/CSV/paste and workbook/sheet/column flows, recommendation rules, Favorites, dashboard composition, PNG/PPTX/HTML/data/project exports, native editable PowerPoint coverage, advanced-chart image fallback, resources, annotations, insights, responsive behavior and migration risks. Added nine rendered visual-state references. Registered the previously missing Phase 0 task and left Repository Foundation `NOT_STARTED`.
Validation commands: `python scripts/validate_plan.py`; inline audit validation for required files, Markdown links, all source chart identifiers, requested topic coverage, PNG integrity/dimensions, secret patterns and protected SHA-256 hashes.
Validation results: PASS — planning package valid with 14 tasks; six required audit documents; 65/65 chart identifiers; nine valid 1600 × 1000 screenshots; no broken audit links; no secret patterns; protected hashes unchanged (`inspiration.html` `02B81ECB...F51FCE5`, `customer_journey_map.png` `37645D87...791CC64`).
Screenshots or output evidence: `docs/audit/screenshots/01_landing_hero.png` through `09_dashboard_builder.png`; indexed in `docs/audit/VISUAL_REFERENCE.md`.
Contract changes requested: In later approved phases, create one authoritative chart/export capability matrix and consolidate the four divergent deterministic recommendation paths behind the shared chart specification. No production contract was changed in Phase 0.
Known risks: Referenced logo asset is absent; seven chart types silently use PPT image fallback; single-chart PPT copy claims two slides but creates one; most CSS motion ignores reduced-motion; localStorage persistence is unauthenticated/quota-limited; browser parsing has no production security boundary; dashboard state is transient; editable HTML depends on CDNs and approximates advanced charts.
Known unfinished work: No approved logo asset was added; no production code, repository scaffold, backend, auth, database or Phase 1 artifact was created. A Git checkpoint could not be created because the directory is not a Git repository; initializing Git is explicitly part of `TASK-000` and was not started.
Recommended next action: After explicit approval to begin Phase 1, execute only `TASK-000` / Phase 1 — Repository and SaaS Foundation. Read its task file and architecture references, initialize Git and scaffold the empty monorepo/web/API/database/CI foundation without migrating product features.
Next exact action: Stop and wait for Phase 1 approval.
Git commit: None — no Git repository exists.

---

Date: 2026-07-26
Phase: 1 — Repository and SaaS Foundation
Task: TASK-000
Agent: Orchestrator
Status: IN_PROGRESS
Branch or worktree: `main` in the newly initialized repository.
Allowed paths: Root foundation/configuration; `.github/workflows/**`; `apps/web/**`; `services/python-api/**`; empty shared package scaffolds; `database/**`; `storage/templates/**`; root tests; `docs/foundation/**`; status and this append-only handoff.
Changed files: Root pnpm/Turborepo, TypeScript, ESLint, Prettier, environment, Git ignore, Docker Compose and CI configuration; empty Next.js application under `apps/web`; FastAPI service and tests under `services/python-api`; empty package boundaries under `packages`; Alembic skeleton under `database`; template/test placeholders; foundation documentation; `README.md`; `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; this handoff.
Completed behavior: Initialized Git on `main`; pinned pnpm 11.17.0 and current compatible Node dependencies; created a working eight-project monorepo; added a production-building Next.js 16 TypeScript application and `/api/health`; added FastAPI liveness and database-backed readiness routes; added strict Pydantic and Zod environment validation; created PostgreSQL 17 Docker Compose service and SQLAlchemy/Alembic foundation; added a retrying database connectivity command; established empty shared frontend/backend ownership boundaries; added formatting, linting, type-check, test and build commands; added GitHub Actions CI with a real PostgreSQL service; documented local setup and architectural boundaries. No product feature, prototype migration or redesign was implemented.
Validation commands: `corepack pnpm install --force --frozen-lockfile`; `corepack pnpm check`; production Next server HTTP smoke test; FastAPI `/health/live` and `/health/ready` HTTP smoke tests; Python YAML parse/assertions for `docker-compose.yml`; local tool/runtime discovery; `Get-FileHash` for both protected references.
Validation results: PASS — frozen dependency install; Prettier and Ruff formatting; ESLint and Ruff lint; all seven TypeScript package type checks plus strict mypy; Vitest 1/1 and pytest 4/4; all seven builds including optimized Next production output; plan validation; web health response; API liveness HTTP 200; API readiness HTTP 503 without its dependency; Compose PostgreSQL image and health-check structure parsed; protected SHA-256 hashes unchanged (`inspiration.html` `02B81ECB...F51FCE5`, `customer_journey_map.png` `37645D87...791CC64`).
Database gate: NOT RUN — this Windows host has no Docker executable, PostgreSQL executable, PostgreSQL service or remote repository/CI run. CI is configured to start PostgreSQL 17 and execute `pnpm db:check`, but a configured check is not recorded as a passing live connection.
Contract changes requested: None. Shared packages remain intentionally empty until their assigned phases.
Known risks: `TASK-000` remains `IN_PROGRESS` and cannot be marked `DONE` until `corepack pnpm services:up` and `corepack pnpm db:check` pass on a Docker/PostgreSQL-capable host. Pytest reports an upstream Starlette deprecation warning about the current `httpx` test-client integration; tests still pass. The local pnpm commands required host-level execution in this managed Windows sandbox because package hard-link ACLs were read-only to the sandbox identity; normal developer and CI environments are not expected to have this split identity.
Known unfinished work: Live PostgreSQL connectivity validation, the Phase 1 completion commit, and the `checkpoint/foundation-complete` tag. Phase 2 has not started.
Recommended next action: On a host with Docker Desktop or PostgreSQL available, copy `.env.example` to `.env`, activate `.venv`, run `corepack pnpm services:up`, run `corepack pnpm db:check`, then rerun `corepack pnpm check`. If all pass, update `TASK-000` to `DONE`, commit the foundation, create `checkpoint/foundation-complete`, and stop before Phase 2.
Next exact action: Provide a Docker/PostgreSQL-capable runtime and execute the live database gate; do not begin Phase 2.
Git commit: None — completion commit and tag intentionally withheld while the PostgreSQL acceptance criterion remains unverified.

---

Date: 2026-07-26
Phase: 1 — Repository and SaaS Foundation
Task: TASK-000
Agent: Orchestrator
Status: DONE
Branch or worktree: `main`
Allowed paths: Existing Phase 1 foundation paths; generated validation artifacts; `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; append-only `13_status/HANDOFF_LOG.md`; Git checkpoint metadata.
Changed files: `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; this handoff. The existing Phase 1 production foundation was validated without redesign or database bypass.
Completed behavior: Resumed the previously unfinished live infrastructure gate after Docker Desktop became available. Located the per-user Docker Desktop CLI, started its WSL 2 Linux engine, validated Docker Engine 29.6.2 and Compose 5.3.1, pulled the configured `postgres:17-alpine` image, started the existing Compose service, and waited for its health check. Connected through the existing SQLAlchemy/psycopg configuration to PostgreSQL 17.10 as the configured `charto` user. Ran the existing Alembic configuration through `upgrade head`, `current`, and drift checking. Verified FastAPI liveness and database-backed readiness against live PostgreSQL. Re-ran the complete Phase 1 quality gate, forced uncached TypeScript package validation, and re-ran the built Next.js production HTTP smoke test.
Validation commands: Docker Desktop CLI `version`, `info`, `compose version`, `compose config --quiet`, `compose up -d --wait`, `compose ps`, and container health inspection; `charto-check-database`; SQLAlchemy `SELECT current_database(), current_user, version()`; `alembic heads`, `upgrade head`, `current --verbose`, and `check`; FastAPI `/health/live` and `/health/ready` HTTP smoke tests; `pnpm peers check`; `pnpm check`; forced `turbo run lint typecheck test build --force`; built Next.js `/` and `/api/health` HTTP smoke tests; `python scripts/validate_plan.py`; secret-pattern scan; protected-reference SHA-256 validation; smoke-process cleanup check.
Validation results: PASS — Docker Desktop 4.83.0 with Engine 29.6.2 and Compose 5.3.1; PostgreSQL 17.10 container healthy; application database connection valid; Alembic upgrade completed with no revisions required for the empty foundation and no new upgrade operations detected; FastAPI liveness HTTP 200 and readiness HTTP 200; no peer dependency issues; formatting, lint, strict TypeScript/Python types, tests and builds passed; forced Turborepo run completed 22/22 tasks with zero cache hits; Vitest 1/1 and pytest 4/4; Next.js home and web health HTTP 200; plan package valid; no secret-pattern matches; no orphan smoke-test listeners; protected hashes unchanged (`inspiration.html` `02B81ECB...F51FCE5`, `customer_journey_map.png` `37645D87...791CC64`).
Contract changes requested: None.
Known risks: Pytest continues to report the previously documented upstream Starlette deprecation warning for the current `httpx` test-client integration; all tests pass. Docker Desktop was installed per-user, so older shells may need its `resources/bin` directory added to `PATH` or a new terminal session.
Known unfinished work: None for Phase 1. No Phase 2 implementation was started.
Recommended next action: Stop. Begin `TASK-010` / Phase 2 only after separate explicit approval and after reading the Phase 2 instructions and approved Phase 1 outputs.
Next exact action: Create the required foundation Git checkpoint and `checkpoint/foundation-complete` tag, verify both point to the same commit, then stop.
Git checkpoint: Commit message `chore: establish production foundation`; tag `checkpoint/foundation-complete`.

---

Date: 2026-07-26
Phase: 2 — Charto Design System
Task: TASK-010
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-2-design-system`
Allowed paths: `packages/design-system/**`; `docs/design-system/**`; the design-system importer in `pnpm-lock.yaml`; `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; append-only `13_status/HANDOFF_LOG.md`; Git checkpoint metadata.
Changed files: Production design tokens, component source, styles, package configuration, tests and build asset copier under `packages/design-system`; deterministic static showcase under `packages/design-system/showcase`; token, component and visual-approval documentation plus desktop/mobile captures under `docs/design-system`; the design-system lockfile importer; task status and this handoff.
Completed behavior: Converted the audited Charto visual language into an exported React/TypeScript package. Preserved the exact required palette, reference-aligned type stacks, spacing, radii, blue-biased shadows, motion, breakpoints, the segmented Charto mark and two-color wordmark. Added buttons, cards, labelled text/select/textarea fields, an accessible focus-trapping modal, keyboard-operated tabs, responsive sidebars, semantic toolbars, and empty/loading/error/success states. Added package-wide focus-visible and reduced-motion behavior. Added a responsive showcase preserving the brand-led visual balance and workspace concepts without implementing product behavior. Rendered and visually approved desktop and mobile compositions; no data, API, upload, chart-engine or later-phase code was changed.
Validation commands: `corepack pnpm install --frozen-lockfile`; package `lint`, `typecheck`, `test`, and `build`; direct Prettier check for `packages/design-system` and `docs/design-system`; full `corepack pnpm check` with the existing local pnpm shim and Python virtual environment on `PATH`; headless Chrome desktop/mobile rendering followed by image inspection; `python scripts/validate_plan.py` through the full gate; Git filtered-blob comparison and `git diff --quiet` for both protected references; allowed-path/status review; secret-pattern scan; `git diff --check`.
Validation results: PASS — frozen dependency graph; design-system lint and strict source/test TypeScript checks; 9/9 design-system component tests; package build with declarations and exported CSS; all seven workspace lint/typecheck/build tasks; 1/1 web test and 4/4 backend tests; plan package valid with 14 tasks; direct and root formatting checks; desktop 1600 × 3100 and mobile 500 × 5400 visual captures inspected and approved with no responsive clipping; protected reference filtered blobs match `checkpoint/foundation-complete` and have no diff; no secret-pattern matches; changed paths remain inside the Phase 2 allowance. The known upstream Starlette/httpx deprecation warning remains non-failing.
Screenshots or output evidence: `docs/design-system/screenshots/showcase-desktop.png`; `docs/design-system/screenshots/showcase-mobile.png`; `docs/design-system/VISUAL_APPROVAL.md`.
Contract changes requested: None. The package exposes reusable visual primitives only and does not redefine shared data, chart, export or API contracts.
Known risks: The package deliberately uses the audited system font fallbacks and does not bundle Inter font files; a later approved application phase may load licensed/approved font assets. The showcase is a deterministic static review surface rather than a deployed Storybook. Application-level Lighthouse measurement belongs to the first composed application page; component semantics, focus behavior and reduced motion are covered now.
Known unfinished work: None for Phase 2. Landing pages, authentication, brand setup, data processing, chart behavior and every Phase 3+ feature remain unstarted.
Recommended next action: After separate explicit approval, execute only Phase 3 / `TASK-020` — Landing and Authentication. Consume `@charto/design-system`, preserve the approved hero balance and chart concept, implement the landing/auth scope defined by its task file, and do not expand into Brand Pack Setup or later phases.
Next exact action: Stop. Await explicit Phase 3 authorization before reading its task as active work or editing application code.
Git checkpoint: Commit message `feat: establish Charto design system`; tag `checkpoint/design-system-complete`.

---

Date: 2026-07-26
Phase: 3 — Landing, Login and Authentication
Task: TASK-020
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-3-landing-auth`
Allowed paths: Phase 3 public/auth/workspace-boundary routes and application components under `apps/web`; web auth/Supabase libraries, tests and configuration; `.env.example`; dependency catalog and lockfile entries required for Supabase SSR and Playwright; `docs/auth/**`; canonical task status; this append-only handoff; Git checkpoint metadata.
Changed files: Replaced the foundation home placeholder with the public Charto landing composition; added marketing header and hero-chart components; added login, forgot-password, recovery-update, callback and protected-workspace routes; added reusable auth forms, server actions, provider service boundary, validation schemas, request-scoped Supabase clients, session Proxy and route helpers; added unit/integration tests and production Playwright visual tests with three approved baselines; added auth and visual-approval documentation; added Supabase/Playwright catalog dependencies and public environment placeholders; updated task status and this handoff.
Completed behavior: Preserved the audited Charto logo, exact brand palette, “Design less. Impress more.” hero, asymmetric chart-led composition, navigation, primary/secondary calls to action, premium layered chart motion and the three existing benefit promises. Added a responsive supporting workflow section without entering later product phases. Implemented managed Supabase SSR email/password sign-in, PKCE password recovery, password update with session sign-out, claim-verified session handling, safe internal redirects, authenticated-user routing to My Co-Workspace, explicit loading/error/pending states, and a minimal protected workspace boundary with sign-out. Missing provider configuration fails closed. No Brand Pack, project persistence, chart, upload, dashboard or export feature was implemented.
Validation commands: `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 corepack pnpm install --frozen-lockfile`; direct Prettier checks for `apps/web`, `docs/auth` and workspace catalog; `corepack pnpm --filter @charto/web test`; `corepack pnpm --filter @charto/web test:visual -- --update-snapshots=all` followed by normal `test:visual`; full `corepack pnpm check` with the repository pnpm shim and Python virtual environment on `PATH`; `python scripts/validate_plan.py`; secret-pattern scan; `git diff --check`; protected-reference diff and SHA-256 checks; changed-path review; desktop/mobile/login image inspection.
Validation results: PASS — frozen graph; formatting; all seven workspace lint/typecheck/build tasks; 16/16 Phase 3 web tests; 4/4 production browser regressions; 9/9 design-system tests; 4/4 backend tests; optimized production route build; responsive landing and login visual approval; reduced-motion assertion; unauthenticated workspace rejection; valid 14-task plan package; no detected secret values; 59 changed files all within the declared Phase 3/status/dependency allowance. Protected references remain unchanged (`inspiration.html` `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5`; `customer_journey_map.png` `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`). The known upstream Starlette/httpx warning and restricted pytest-cache warning are non-failing.
Screenshots or output evidence: `apps/web/tests/visual/landing.spec.ts-snapshots/landing-desktop-win32.png`; `landing-mobile-win32.png`; `login-desktop-win32.png`; `docs/auth/VISUAL_APPROVAL.md`.
Contract changes requested: Before Phase 4 implementation, reconcile the planning registry: `PLANS.md` defines Phase 4 as Projects and My Co-Workspace, but `13_status/tasks.json` advances directly to `TASK-030` Brand Pack Setup (the Phase 5 scope), and no Phase 4 workspace task file is registered. This is a tracking-contract correction for the next phase, not permission to begin it here.
Known risks: Real deployment credentials were intentionally absent, so automated tests validate the Supabase client contract and fail-closed behavior rather than creating a live provider user. Deployment operations must configure the URL/publishable key and callback allowlist, then complete the documented sign-in/recovery/sign-out smoke check. The existing upstream Starlette/httpx deprecation warning remains outside Phase 3.
Known unfinished work: None within Phase 3. Phase 4 project/workspace persistence and every later feature remain unstarted.
Recommended next action: Stop. After separate approval for Phase 4, first add/reconcile its canonical task tracking, then implement only Projects and My Co-Workspace: authorized persistent workspaces/projects, recent ordering, folders, create/rename/duplicate/archive/restore, search/filtering, last-opened timestamps and resume routing. The Phase 4 gate is cross-user access testing. Do not skip directly to Brand Pack Setup.
Next exact action: Create and verify the Phase 3 completion commit and `checkpoint/landing-auth-complete` tag, then stop.
Git checkpoint: Commit message `feat: deliver landing and authentication`; tag `checkpoint/landing-auth-complete`.

---

Date: 2026-07-26
Phase: 4 — Projects and My Co-Workspace
Task: TASK-025
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-4-projects-workspace`
Allowed paths: `12_agent_tasks/TASK_025_PROJECTS_WORKSPACE.md`; canonical status and append-only handoff; ordered database migrations; workspace/project SQLAlchemy models and tests; web workspace/project routes, feature modules, server-only database boundary, narrowly required protected-route integration and tests; root/web dependency and quality-gate configuration; CI migration gate; `docs/workspace/**`; Git checkpoint metadata.
Changed files: Registered the previously missing Phase 4 task; added the `app_users`, `workspaces`, `workspace_memberships`, `project_folders`, and `projects` SQLAlchemy models plus Alembic revision `20260726_0001`; connected Alembic autogeneration to application metadata; added server-only Postgres.js configuration/client and a parameterized membership-scoped repository; replaced the Phase 3 workspace placeholder with the production My Co-Workspace composition; added project creation, folder creation, rename, duplicate, archive, restore, search/filter/sort, recent ordering, and project resume behavior; protected `/projects/**`; added unit, component, model, production-route, and live PostgreSQL authorization tests; added workspace persistence/authorization documentation; enforced migration and cross-user tests in CI/root checks.
Completed behavior: A verified managed-auth identity is upserted into the application database and receives one personal My Co-Workspace with explicit owner membership. All project reads and mutations join or check workspace membership on the server. Projects persist in PostgreSQL, can be organized in folders, searched by bounded name/description terms, filtered by folder/status, and sorted by recent-open, updated time, or name. Opening `/projects/[projectId]` rejects missing/cross-user/archived resources uniformly, updates `last_opened_at`, and renders a project resume checkpoint without implementing Brand Pack or later tools. Archive is recoverable; duplication creates a new project metadata record. Responsive and reduced-motion Charto styling is preserved.
Validation commands: `corepack pnpm install --frozen-lockfile`; Alembic `upgrade head`, `current`, and `check`; `corepack pnpm --filter @charto/web test:workspace:integration`; web lint/type/unit tests; Python Ruff/mypy/pytest; full `corepack pnpm check`; production `test:visual`; `python scripts/validate_plan.py`; secret-pattern scan; `git diff --check`; changed-path review; protected-reference diff and SHA-256 checks; Git checkpoint verification.
Validation results: PASS — Alembic head `20260726_0001` with no new upgrade operations or metadata drift; live PostgreSQL connection; 4/4 live authorization/persistence tests including cross-user open/rename/archive/duplicate denial, new-repository persistence, recent ordering, folder/search filtering, archive/restore, and resume timestamp; 25/25 web unit/component tests; 6/6 backend tests; 9/9 design-system tests; 4/4 production visual/protected-route regressions; all seven workspace lint/type/build tasks; frozen dependency graph; valid plan package with 15 tasks; no secret matches; 41 changed files within allowed paths. Protected hashes remain `inspiration.html` `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `customer_journey_map.png` `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: Existing Phase 3 desktop/mobile/login baselines remain unchanged and pass. Phase 4 composition is covered by semantic workspace/project-card tests; persistence and authorization evidence is recorded in `docs/workspace/PERSISTENCE.md` and `docs/workspace/AUTHORIZATION.md`.
Contract changes requested: None. The missing Phase 4 task registration was corrected as `TASK-025` without renumbering Phase 5+ tasks. Owner/editor/viewer membership values are reserved in the database contract, but Phase 4 provisions owner membership only.
Known risks: A deployed environment still requires the managed-auth URL/publishable key and server-only `DATABASE_URL`; the documented live provider smoke check remains an operational deployment responsibility. Phase 4 project duplication copies only metadata because no later-phase child resources exist yet; those resource owners must define transactional copy behavior before extending duplication. The upstream Starlette/httpx deprecation warning remains non-failing.
Known unfinished work: None within Phase 4. Brand Pack, data intake, charts, dashboards, templates, exports, insights, collaboration invitations, and full editor resume state remain unstarted.
Recommended next action: Stop. After separate approval, execute only Phase 5 / `TASK-030` — Brand Pack Setup: project-owned transparent logo storage, palette, typography, chart defaults, preview, versioning, reuse after reopen, and chart-level override compatibility. Do not begin data, chart, or template phases.
Next exact action: Create and verify the Phase 4 completion commit and `checkpoint/projects-workspace-complete` tag, then stop.
Git checkpoint: Commit message `feat: deliver projects workspace`; tag `checkpoint/projects-workspace-complete`.

---

Date: 2026-07-26
Phase: 5 — Brand Pack Setup
Task: TASK-030
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-5-brand-pack`
Allowed paths: `apps/web/app/projects/[projectId]/brand/**`; `apps/web/features/brand/**`; the project resume page; narrowly required workspace/auth tests; Brand Pack SQLAlchemy models/tests; one ordered Brand Pack migration; `docs/brand/**`; task/status/handoff; root/web quality configuration and Git checkpoint metadata.
Changed files: Added the authenticated Brand Pack editor, live preview, immutable original-logo response route, server action, schemas, strict logo validator, typed chart-default merge contract, parameterized PostgreSQL repository, unit/component/page/live integration tests, `brand_logo_assets` and `brand_pack_versions` models plus Alembic revision `20260726_0002`, Phase 5 documentation, project navigation, protected-route regression coverage, and root integration-test wiring.
Completed behavior: Every authorized active project can start from the approved six-color Charto palette and save versioned name, palette, typography, logo placement, and chart-default settings. Transparent PNGs require a PNG signature and alpha-capable color type; SVGs require valid UTF-8 and reject scripts, event handlers, entities, doctypes, foreign objects, imports, and non-fragment resources. Original bytes, safe filename, MIME, size, and SHA-256 are stored immutably and served only through a membership-authorized private response with `nosniff`, CSP, and ETag headers. Saving without a replacement logo reuses the original asset. The responsive live preview reacts to palette, typography, placement, label, grid, legend, and preset controls. A typed non-mutating merge and preview-only control prove that future charts inherit Brand Pack defaults while retaining chart-level overrides. Owners/editors can save; viewers can inspect; outsiders receive no project, version, or logo data.
Validation commands: frozen pnpm install; Docker Compose health; Alembic `upgrade head`, `current`, and `check`; web unit/component/page tests; live workspace and Brand Pack integration tests; Python Ruff/mypy/pytest; full `pnpm check`; production `test:visual`; design-token scan; `python scripts/validate_plan.py`; secret-pattern scan; `git diff --check`; changed-path and protected-reference review; Git checkpoint verification.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0002 (head)` with no metadata drift; 35/35 web unit/component/page tests; 4/4 live workspace tests; 3/3 live Brand Pack persistence/authorization tests; 8/8 Python tests; 9/9 design-system tests; 4/4 production browser regressions including Brand Pack route protection; all formatting, lint, strict TypeScript, mypy, builds, frozen dependency, and plan gates pass. Both Phase 5 routes appear in the production build. No secrets detected, all Brand UI tokens resolve, and protected references remain unchanged with SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: Existing approved landing/mobile/login baselines remain unchanged and pass. Brand Pack UI behavior is covered by `apps/web/features/brand/components/brand-editor.test.tsx`; persistence and security evidence is documented in `docs/brand/BRAND_PACK.md` and `docs/brand/AUTHORIZATION.md`.
Contract changes requested: Phase 9 should consume or promote the Phase 5 `resolveChartBrandDefaults` inheritance semantics when it defines the shared chart specification; it must preserve chart-level overrides without mutating saved Brand Pack versions.
Known risks: Deployment still requires real Supabase provider configuration for a manual authenticated browser smoke test. Logo binaries are intentionally stored in bounded PostgreSQL rows because no object-storage phase is approved yet; the separate immutable asset table permits a future S3-compatible adapter without changing version semantics. Project duplication remains metadata-only; full child-resource copy semantics belong to the later full-workspace persistence phase. The upstream Starlette/httpx deprecation warning remains non-failing.
Known unfinished work: None within Phase 5. Data upload/inspection, cleansing, shared chart specification, chart rendering, recommendations, saved charts, dashboards, templates, exports, insights, and full project duplication remain unstarted.
Recommended next action: Stop. After separate approval, execute only Phase 6 / `TASK-040` — Data Backend Foundation: safe project-authorized spreadsheet upload, immutable source storage, bounded workbook inspection, sheet/table/range discovery, header/type inference, and security fixtures. Do not start the Data Setup UI or any chart behavior.
Next exact action: Create and verify the Phase 5 completion commit and `checkpoint/brand-pack-complete` tag, then stop.
Git checkpoint: Commit message `feat: deliver project brand packs`; tag `checkpoint/brand-pack-complete`.

---

Date: 2026-07-26
Phase: 6 — Data Backend Foundation
Task: TASK-040
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-6-data-backend`
Allowed paths: Phase 6 upload/inspection modules, API wiring, configuration, persistence models, backend tests/fixtures and dependencies under `services/python-api`; ordered migration `20260726_0003`; `.env.example`; `docs/data-backend/**`; canonical status and append-only handoff. The full gate required test-only migration-head updates in the Phase 4 workspace and Phase 5 Brand Pack PostgreSQL fixtures; no frontend source or UI behavior changed.
Changed files: Added trusted BFF identity verification, HMAC upload grants, bounded request streaming, file metadata/content validation, XLSX archive and legacy XLS compound-file safety checks, deterministic workbook inspection/profiling contracts, project-scoped repository/service/API routes, the `data_uploads` model and immutable-content database trigger, Python spreadsheet dependencies, 16 fixture/security/model/API/integration test files, Phase 6 backend documentation and environment settings. Updated the two existing web integration fixtures only from Alembic head `20260726_0002` to `20260726_0003`.
Completed behavior: Active-project owners and editors can request a short-lived upload grant bound to safe filename, MIME, byte count and SHA-256; the signed `PUT` stores the original once and rejects replay. Extension/MIME/signature mismatches, macro-enabled/disguised VBA files, binary CSV, unsafe ZIP paths, encryption, excessive entry/expanded size and compression ratios fail with stable safe errors. PostgreSQL stores bounded originals durably and a trigger rejects replacement of non-null source bytes. Idempotent inspection returns visible/hidden/very-hidden sheets, XLSX tables, supported named ranges, contiguous regions, merged cells, 25 × 25 bounded previews, probable headers, deterministic column types, safe samples, limits and truncation warnings. Formulas are never executed and workbook contents are not logged. XLSX, legacy XLS and CSV are covered. No cleansing, normalization, Parquet, dataset versioning, Data Setup UI or chart behavior was started.
Validation commands: Docker `version` and `compose up -d --wait`; Alembic `upgrade head`, `current` and `check`; `charto-check-database`; `pip check`; Python Ruff format/lint, strict mypy and pytest; direct Prettier check for `docs/data-backend`; full `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; protected-reference and changed-path review.
Validation results: PASS — Docker Desktop server `29.6.2`; PostgreSQL healthy; Alembic `20260726_0003 (head)` with no metadata drift; 24/24 Python tests including live authorized grant/upload/inspect/cache flow, cross-user denial, raw-data non-logging and database-trigger immutability; 35/35 web unit/component tests; 4/4 live workspace tests; 3/3 live Brand Pack tests; 9/9 design-system tests; all workspace lint/type/build tasks and optimized Next.js build; no broken Python requirements; valid 15-task plan package; no changes under `00_reference`. The full gate initially exposed two stale prior-phase `0002` assertions; both test-only assertions were updated and the rerun passed.
Screenshots or output evidence: `docs/data-backend/PHASE_6_DATA_BACKEND.md`; migration `database/migrations/versions/20260726_0003_data_uploads.py`; security and format fixtures under `services/python-api/tests`.
Contract changes requested: Phase 7 must call the Python API through a trusted authenticated Next.js BFF, forward the verified user UUID only server-side, keep `DATA_API_INTERNAL_SECRET` and `UPLOAD_SIGNING_SECRET` server-only, use the returned signed `PUT` URL, and consume the persisted workbook response rather than parsing uploads in React. Phase 8 must create new approved normalized dataset versions and must never update `data_uploads.content`.
Known risks: Phase 6 intentionally uses bounded PostgreSQL `BYTEA` storage (20 MiB default) because no separate object-storage service is approved; the service/contract boundary permits a future S3-compatible adapter. Legacy `.xls` inspection cannot expose Excel table metadata through the selected reader and reports that limitation explicitly. Malware scanning remains a public-launch requirement in the security plan. The existing upstream Starlette TestClient deprecation warning is non-failing.
Known unfinished work: None within Phase 6. Copy/paste, downloadable templates, source/review/mapping screens, retained selections and all cleansing approval/versioning remain later-phase work.
Recommended next action: Stop. After separate explicit approval, execute only Phase 7 / `TASK-050` — Data Setup Interface. Build the three source cards, upload/review/sheet/table-or-range/column mapping/profile journey, clear loading/error states, back-navigation state retention and template downloads by consuming the Phase 6 contracts. Do not add design controls, implement Phase 8 cleansing/normalization, or create any chart.
Next exact action: Create and verify the Phase 6 completion commit and `checkpoint/data-backend-complete` tag, then stop.
Git checkpoint: Commit message `feat: establish data backend foundation`; tag `checkpoint/data-backend-complete`.

---

Date: 2026-07-26
Phase: 7 — Data Setup Interface
Task: TASK-050
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-7-data-setup`
Allowed paths: `apps/web/features/data-intake/**`; project Data Setup routes under `apps/web/app/projects/[projectId]/data/**`; project-scoped Data Setup BFF routes under `apps/web/app/api/projects/[projectId]/data/**` and `apps/web/app/api/data/uploads/**`; server-only Data API adapters under `apps/web/lib/data-api/**`; static templates under `apps/web/public/data-templates/**`; the narrow Data Setup navigation addition in `apps/web/app/projects/[projectId]/page.tsx`; protected-route coverage in `apps/web/tests/visual/landing.spec.ts`; `docs/data-setup/**`; canonical status, this append-only handoff, and Git checkpoint metadata.
Changed files: Added the authenticated Data Setup page and responsive journey; strict Phase 6 response/request schemas; browser hashing and upload orchestration; server-only trusted BFF adapters and signed-content proxy; workbook, sheet, table/range, named-range, preview, mapping, profile, review, error, and completion states; ten downloadable CSV templates; unit, component, route, static-asset, and protected-route tests; Phase 7 scope/security/handoff documentation; project navigation; canonical task status and this handoff.
Completed behavior: Authorized project members can choose Copy and Paste, Upload Excel or CSV, or Download Data Template. Pasted text is sent unchanged to the Phase 6 inspector; selected files are size-checked and SHA-256 hashed in the browser before a project-authorized upload grant is requested. The trusted Next.js BFF forwards only a verified server-side user identity and converts the internal signed upload URL into a bounded same-origin proxy. Users can review visible, hidden, and very-hidden sheets; select detected Excel tables, contiguous regions, or supported named ranges; inspect merged-cell and truncation information; preview bounded server-returned values; map one category, multiple values, and an optional series; review inferred types and samples; move backward without losing per-sheet/per-range mappings; and explicitly confirm a cleansing review that applies no transformations. Completion reaches “Dataset reviewed” and explicitly creates no chart. All ten documented template families download as non-empty CSV files.
Validation commands: Direct Prettier check for all Phase 7 TypeScript, React, CSS, and documentation; web Vitest suite; full `pnpm check`; Docker Desktop `version` and `compose ps`; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; production Playwright `test:visual`; `python scripts/validate_plan.py` through the full gate; `git diff --check`; secret-pattern and Data Setup design-control scans; changed-path review; protected-reference diff and SHA-256 checks.
Validation results: PASS — Docker Desktop server `29.6.2`; PostgreSQL healthy; Alembic `20260726_0003 (head)` with no metadata drift; database connection valid; direct and repository formatting; all seven workspace lint/typecheck/build tasks; 26/26 web test files with 54/54 tests; 4/4 live workspace integration tests; 3/3 live Brand Pack integration tests; 24/24 Python tests including the Phase 6 authorized upload/inspection flow; 9/9 design-system tests; optimized Next.js production build with all three Data Setup BFF routes and the protected project Data Setup page; 4/4 production browser regressions; valid 15-task plan package; no secret-pattern or Data Setup design-control matches. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: Existing approved landing/mobile/login baselines remain unchanged and pass. The complete source-to-reviewed-dataset journey is covered by `apps/web/features/data-intake/components/data-setup-journey.test.tsx`; BFF boundaries are covered by the three route test files; template presence and content are covered by `apps/web/features/data-intake/template-catalog.test.ts`; implementation and security evidence is documented in `docs/data-setup/PHASE_7_DATA_SETUP.md`.
Contract changes requested: Phase 8 must persist a new immutable dataset/version contract from the reviewed source selection and mappings. It must never mutate `data_uploads.content`, must make deterministic findings explainable, must require user approval for destructive changes, and must keep cleansing/normalization out of the Phase 7 browser boundary. Before implementation, reconcile canonical tracking: `PLANS.md` requires Phases 8 and 9 before Existing Chart.js Migration, but `13_status/tasks.json` has no Phase 8 or Phase 9 task and therefore the generated status currently points to `TASK-060` / Phase 10.
Known risks: Phase 7 review state is intentionally transient until Phase 8 introduces persistent immutable dataset versions. The signed same-origin upload proxy buffers a strictly bounded 20 MiB body because streaming persistence was not part of the approved Phase 7 scope. A deployed environment still requires real Supabase and server-only Data API configuration for a manual authenticated browser smoke test. The canonical task-registry gap must be corrected before starting the next implementation phase so Phase 10 is not started out of order. The upstream Starlette TestClient deprecation warning remains non-failing.
Known unfinished work: None within Phase 7. Deterministic cleansing findings, approval/rejection, normalized Parquet output, audit events, and immutable dataset version history remain Phase 8 work and were not started. Shared chart specifications and all chart behavior remain later phases.
Recommended next action: Stop. After separate explicit approval, first register/reconcile the missing canonical Phase 8 task, then execute only Phase 8 — Data Cleansing and Dataset Versioning. Create deterministic findings for the listed initial rules; include severity, explanation, and suggested action; require approval or rejection; create normalized Parquet-backed immutable dataset versions and audit events; preserve the original upload unchanged; and pass the golden cleaning fixtures. Do not start Phase 9 or create any chart.
Next exact action: Create and verify the Phase 7 completion commit and `checkpoint/data-setup-complete` tag, then stop.
Git checkpoint: Commit message `feat: deliver data setup interface`; tag `checkpoint/data-setup-complete`.

---

Date: 2026-07-26
Context transfer: Phase 7 handoff verification and continuation instructions
Status: READY FOR A FRESH CODEX ACCOUNT

Correction to the preceding Phase 7 entry: The stated checkpoint action is already complete. Phase 7 is committed at `1be93f998e5edcdfdbe971b77b2deb5baeacc99e`, tagged `checkpoint/data-setup-complete`, and was verified with a clean worktree. Do not recreate, move, or replace that tag.

Authoritative current state:

- Phases 0 through 7 are DONE. Phase 8 and every later phase are NOT started.
- The implementation baseline is branch `phase-7-data-setup`; continue from the repository's current clean `HEAD`, which includes this append-only clarification after the Phase 7 implementation checkpoint.
- `00_reference/inspiration.html` and `00_reference/customer_journey_map.png` remain read-only. Their approved SHA-256 values are `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
- The generated `13_status/PLAN_STATUS.md` currently says `TASK-060` is active only because `13_status/tasks.json` and `12_agent_tasks/` omit Phase 8 and Phase 9 tracking. `TASK-060` is Existing Chart.js Migration from Phase 10. This pointer is out of sequence: DO NOT start `TASK-060`.
- No product implementation is authorized merely by reading this handoff. Wait for an explicit user request naming the next phase.

Mandatory fresh-account read order before any future edit:

1. `AGENTS.md`
2. `PLANS.md`
3. `README.md`
4. `13_status/PLAN_STATUS.md`
5. the latest entries in `13_status/HANDOFF_LOG.md`
6. `docs/audit/**` and `00_reference/REFERENCE_INVENTORY.md` as the approved Phase 0 outputs
7. `02_architecture/**`, `04_backend/**`, and `05_data_setup/**`
8. relevant approved Phase 1–5 outputs under `docs/foundation/**`, `docs/design-system/**`, `docs/auth/**`, `docs/workspace/**`, and `docs/brand/**`
9. `docs/data-backend/PHASE_6_DATA_BACKEND.md`
10. `docs/data-setup/PHASE_7_DATA_SETUP.md`
11. the exact `PLANS.md` section for the explicitly authorized next phase
12. current `git status`, branch, recent commits, and tags

Required baseline verification before beginning another phase:

```powershell
git status --short
git log -3 --oneline --decorate
git rev-parse "checkpoint/data-setup-complete^{}"
docker compose up -d --wait
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini upgrade head
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini current
.\.venv\Scripts\python.exe -m alembic -c database/alembic.ini check
.\.venv\Scripts\charto-check-database.exe
.\.local\corepack-bin\pnpm.cmd check
python scripts/validate_plan.py
```

Expected baseline: clean worktree; checkpoint resolves to `1be93f998e5edcdfdbe971b77b2deb5baeacc99e`; PostgreSQL healthy; Alembic `20260726_0003 (head)` with no drift; repository quality gate and plan validation pass. Docker Desktop must be running. The known Starlette TestClient deprecation warning is non-failing.

If the user explicitly authorizes Phase 8, the first Phase 8 action is tracking reconciliation, not chart work: create/register an orchestrator-approved Phase 8 task and task file so status generation follows `PLANS.md`. Then declare Phase 8 dependencies, objective, exact allowed paths, forbidden paths, acceptance criteria, and validation commands before editing implementation files. Use `scripts/update_plan.py` for status transitions.

Phase 8 objective and gate: implement deterministic, auditable cleansing findings with severity, explanations, suggested actions, approve-selected, approve-all and reject behavior; create normalized Parquet-backed immutable dataset versions and audit events; never mutate the original upload; require approval for destructive changes; allow versions to reopen; and pass golden cleaning fixtures. Do not start Phase 9, Phase 10, shared chart contracts, chart rendering, recommendations, dashboards, templates, exports, or any interface redesign.

---

Date: 2026-07-26
Phase: 8 — Data Cleansing and Dataset Versioning
Task: TASK-055
Agent: Orchestrator / data backend
Status: IN_PROGRESS
Branch or worktree: `phase-8-data-cleansing`
Step completed: Verified the clean Phase 7 baseline and registered the missing canonical Phase 8 task before implementation.
Changed files: `12_agent_tasks/TASK_055_DATA_CLEANSING.md`; `13_status/tasks.json`; generated `13_status/PLAN_STATUS.md`; this append-only checkpoint.
Completed behavior: No product behavior changed. Canonical tracking now places Phase 8 between completed `TASK-050` and the still-unstarted Phase 10 `TASK-060`. Dependencies, scope, allowed/forbidden paths, acceptance criteria, and validation commands were declared before implementation.
Validation: Clean baseline at `0dcf577`; Phase 7 tag resolves to `1be93f9`; Docker/PostgreSQL healthy; Alembic `20260726_0003 (head)` with no drift; database connection valid; full pre-edit `pnpm check` passed with 54 web tests, 24 Python tests, integration suites, typechecks, lint, and production build.
Decisions and assumptions: Phase 8 is a Python data-backend and persistence boundary. It will expose decisions through authorized APIs and will not add or redesign React UI. `TASK-055` preserves the existing numbering and prevents the generated plan from skipping to Phase 10.
Known risks: The normalized Parquet binary remains bounded PostgreSQL storage in this phase, matching the approved bounded upload-storage precedent; an S3 adapter is a later infrastructure concern.
Unfinished work: Deterministic rule engine, source extraction, dataset/run/version models, migration, Parquet normalization, authorized API, audit events, golden fixtures, full validation, final status, handoff, and checkpoint.
Next exact action: Implement the Phase 8 persistence contract and deterministic cleansing engine without modifying the original upload or any frontend product interface.

---

Date: 2026-07-26
Phase: 8 — Data Cleansing and Dataset Versioning
Task: TASK-055
Agent: Orchestrator / data backend
Status: IN_PROGRESS
Branch or worktree: `phase-8-data-cleansing`
Step completed: Implemented the Phase 8 backend core and passed its first golden/live integration gate.
Changed files: New dataset, cleaning-run, dataset-version, and audit models; migration `20260726_0004`; dataset contracts, extraction, deterministic cleaning, Parquet normalization, repository, service, API routes, golden JSON fixtures, unit/model/Parquet tests, live PostgreSQL test; API schema assertion; two prior-phase migration-head assertions.
Completed behavior: Inspected XLSX/XLS/CSV selections can be persisted as project-owned datasets. Fourteen ordered rules emit deterministic UUID findings with severity, explanation, suggested action, location, destructive/actionable flags, and stable input hashes. Authorized editors can create runs, approve all or selected findings, reject findings, and must confirm destructive actions. Approved results become immutable Parquet-backed versions with safe reopen previews and audit events; project members can reopen versions while outsiders receive not-found responses.
Validation: Ruff format/lint PASS; strict mypy PASS for 38 Python source files; Alembic upgraded to `20260726_0004 (head)` and reports no drift; 5/5 targeted golden, application, Parquet, model, and live PostgreSQL tests PASS. The integration test proves identical run hashes, approve-all, reject-all, destructive confirmation, version 1/2 history, reopen, cross-user denial, original byte/hash preservation, audit events, and database-trigger immutability.
Decisions and assumptions: Missing/duplicate source headers retain explicit source-to-storage schema names when rejected so Parquet remains addressable; the schema exposes both names. Review-only merged-cell findings are non-actionable. Every actionable finding must be approved or rejected before finalization.
Known risks: The first live fixture run exposed cleanup ordering with `created_by RESTRICT`; the test now deletes its exact workspace before test users. The exact leaked test-only workspace and two generated users were verified, removed, and the rerun passed. The upstream Starlette TestClient warning remains non-failing.
Unfinished work: Broader API decision tests, complete backend suite, documentation, audit/security review, full repository validation, final status/handoff, and Git checkpoint.
Next exact action: Strengthen contract/error coverage, document the Phase 8 API and invariants, then run the complete validation gate.

---

Date: 2026-07-26
Phase: 8 — Data Cleansing and Dataset Versioning
Task: TASK-055
Agent: Orchestrator / data backend
Status: DONE
Branch or worktree: `phase-8-data-cleansing`
Allowed paths: Phase 8 task/status/handoff; Python dataset and data-pipeline internals; dataset API wiring; dataset models; ordered migration `20260726_0004`; backend fixtures/tests; two prior-phase migration-head assertions; `docs/data-cleansing/**`; Git checkpoint metadata.
Changed files: Registered `TASK-055`; added `Dataset`, `CleaningRun`, `DatasetVersion`, and `AuditEvent` models; added migration `20260726_0004`; added dataset contracts, bounded source extraction, deterministic cleaning, Parquet normalization, authorization repository/service, and five dataset/version endpoints; added golden JSON fixtures and nine Phase 8 tests; updated OpenAPI and migration-head assertions; added Phase 8 documentation; updated canonical status and this append-only handoff.
Completed behavior: Authorized project owners/editors can persist a reviewed inspected sheet/range/header/mapping, create repeatable cleaning runs, receive stable UUIDv5 findings for all 14 initial rules, approve all or selected actions, reject actions, and finalize only after every actionable finding is decided. Approved destructive actions require explicit confirmation. Results are normalized into typed Zstandard-compressed Parquet, saved as immutable dataset-local versions, hashed, audited, listed, and reopened with a bounded safe preview. Owners/editors/viewers can read versions; outsiders receive the same not-found boundary. Rejected actions do not transform values. Formulas are preserved as text during extraction, never executed, and only replaced after destructive consent. No chart or later-phase behavior was added.
Validation commands: Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; targeted golden/model/Parquet/live integration tests; complete Python pytest; Ruff format/lint; strict mypy; existing workspace and Brand Pack PostgreSQL integration suites; direct Prettier checks for the Phase 8 task/docs; full `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; secret-pattern, raw-data logging, and later-phase implementation scans; changed-path review; protected-reference diff and SHA-256 checks.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0004 (head)` with no metadata drift; database connection valid; 33/33 Python tests; 26/26 web test files with 54/54 tests; 4/4 workspace and 3/3 Brand Pack live PostgreSQL tests; 9/9 design-system tests; all seven workspace lint/typecheck/build tasks; strict mypy across 38 Python source files; optimized Next.js production build; valid 16-task plan package; no secret, raw-data logging, or later-phase implementation matches; no whitespace errors. Golden fixtures cover all 14 rules and deterministic equality/IDs. The live Phase 8 fixture proves stable hashes, approve-all, approve-selected, rejection, incomplete-decision rejection, destructive confirmation, two-version history, Parquet reopen, audit events, cross-user denial, original upload byte/hash preservation, version-update rejection, and absence of a raw marker from logs. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: No UI was changed in this backend phase, so no new screenshot baseline is required. Contract and security evidence is in `docs/data-cleansing/PHASE_8_DATA_CLEANSING.md`; golden inputs/expectations are under `services/python-api/tests/fixtures/cleaning`; end-to-end persistence evidence is in `services/python-api/tests/test_dataset_postgres_integration.py`.
Contract changes requested: Phase 9 must reference a saved immutable `datasetVersionId`, consume its normalized schema and authorized safe data adapter, and remain independent of browser/Python chart engines. It must not accept raw uploads, implicitly rerun cleaning, mutate versions, or redefine Phase 8 rules. Before Phase 9 implementation, register the missing canonical Phase 9 task so generated status does not skip to the Phase 10 `TASK-060`.
Known risks: Parquet content is stored as bounded PostgreSQL binary data in this phase, consistent with the approved Phase 6 storage adapter precedent; S3-compatible storage remains a later infrastructure adapter. Synchronous cleansing is capped at 250,000 selected cells; larger work requires a future approved job boundary. The Phase 8 contract is exposed through the trusted FastAPI boundary; no React approval screen or Next.js BFF integration was added because the data-backend ownership rule forbids UI work. A later explicitly authorized data-frontend integration can consume these endpoints without moving cleaning algorithms into React. The existing Starlette TestClient deprecation warning remains non-failing.
Known unfinished work: None within the declared Phase 8 backend scope. Phase 9 shared chart specification, its missing task registration, any Phase 8 browser integration, chart adapters, recommendations, dashboards, templates, exports, and later work remain unstarted.
Recommended next action: Stop. After separate explicit approval, first register/reconcile the missing Phase 9 task, then execute only Phase 9 — Shared Chart Specification. Define an engine-independent versioned contract that references immutable normalized dataset versions, supports encoding/style/content semantics, validates on both runtimes, and does not start Chart.js migration.
Next exact action: Create and verify the Phase 8 completion commit and `checkpoint/data-cleansing-complete` annotated tag, then stop.
Git checkpoint: Commit message `feat: deliver data cleansing and versioning`; tag `checkpoint/data-cleansing-complete`.

---

Date: 2026-07-26
Phase: 9 — Shared Chart Specification
Task: TASK-057
Agent: Orchestrator and chart architect
Status: IN_PROGRESS
Branch or worktree: `phase-8-data-cleansing` (clean Phase 8 checkpoint; Phase 9 branch creation pending)
Step completed: Verified the complete Phase 8 checkpoint and registered the missing canonical Phase 9 task before contract implementation.
Changed files: `12_agent_tasks/TASK_057_SHARED_CHART_SPECIFICATION.md`; `13_status/tasks.json`; generated status pending; this append-only checkpoint.
Completed behavior: No product behavior changed. Canonical tracking now places Phase 9 between completed `TASK-055` and Phase 10 `TASK-060`. The task records the engine-independent TypeScript/Python contract boundary, immutable dataset-version requirement, Brand Pack inheritance boundary, acceptance criteria, and validation gate.
Validation: Clean baseline at `d6038f4`; Phase 5 and Phase 8 tags resolve to `b023a4d` and `d6038f4`; Docker/PostgreSQL healthy; Alembic `20260726_0004 (head)` with no drift; database connection valid; full pre-edit `pnpm check` passed with 54 web tests, 33 Python tests, integration suites, lint, typechecks, and production build; protected reference hashes unchanged.
Decisions and assumptions: Phase 9 will require `datasetVersionId` instead of the older illustrative `datasetId` in `PLANS.md`, because Phase 8 established immutable dataset versions as the approved chart input. This narrows and strengthens the existing intent without changing Phase 8 persistence.
Known risks: The audited prototype has 65 chart identifiers with varied data shapes. Phase 9 must define stable common semantics without embedding renderer options or prematurely implementing advanced-chart adapters.
Unfinished work: Generate the canonical status; create the Phase 9 branch; implement shared TypeScript/Python validation and fixtures; promote Brand Pack merge semantics; add documentation; run the complete gate; mark DONE; create the checkpoint.
Next exact action: Generate status for `TASK-057`, create the Phase 9 branch, and implement the smallest shared contract without starting Chart.js migration or recommendations.

---

Date: 2026-07-26
Phase: 9 — Shared Chart Specification
Task: TASK-057
Agent: Orchestrator and chart architect
Status: IN_PROGRESS
Branch or worktree: `phase-9-shared-chart-specification`
Step completed: Implemented the shared contract and passed the targeted cross-runtime compatibility gate.
Changed files: Shared Zod schema/types/fixture/tests under `packages/contracts`; engine-neutral dataset binding validation/tests under `packages/chart-core`; Pydantic mirror and test under `services/python-api/app/chart_rendering` and `services/python-api/tests`; Phase 5 Brand Pack resolver bridge; shared contract documentation; corrected architecture example; dependency and quality wiring.
Completed behavior: Version 1 strictly validates the audited chart identifier, immutable `datasetVersionId`, distinct x/y/series encodings, chart-level style overrides, and bounded content. It preserves all 65 audited chart identifiers and eleven approved/audited preset identifiers. TypeScript and Python validate the same valid/invalid fixtures and report matching ordered unknown/incompatible dataset field issues. Brand Pack resolution now delegates to a shared clone-and-merge function and does not mutate saved defaults.
Validation: 10/10 contracts tests PASS; 3/3 chart-core binding tests PASS; 4/4 Python chart-specification tests PASS; targeted TypeScript lint/typecheck/build PASS for contracts and chart-core; targeted Ruff and strict mypy PASS. The existing Brand Pack test suite remained green in the first targeted run.
Decisions and assumptions: `style` represents chart-local overrides, so `{}` intentionally means inherit when a chart is created. The full audited chart-type registry preserves stable saved identifiers but does not imply that Phase 9 renders them. Phase 8 currently stores temporal values as normalized text, so temporal encodings accept that type until a versioned dataset schema adds a native temporal type.
Known risks: TypeScript and Python use native validators rather than generated code from one runtime; shared golden fixtures are therefore the required drift gate. Later changes must update both validators and the shared fixture atomically.
Unfinished work: Full workspace/database validation, security and engine-leak review, final status/handoff, Git checkpoint and clean-worktree verification.
Next exact action: Run the complete Phase 9 validation matrix and resolve only contract/integration defects.

---

Date: 2026-07-26
Phase: 9 — Shared Chart Specification
Task: TASK-057
Agent: Orchestrator and chart architect
Status: DONE
Branch or worktree: `phase-9-shared-chart-specification`
Allowed paths: `12_agent_tasks/TASK_057_SHARED_CHART_SPECIFICATION.md`; canonical task/status and append-only handoff; `packages/contracts/**`; engine-independent `packages/chart-core/**`; Python chart-specification mirror and test; `docs/chart-specification/**`; `02_architecture/API_CONTRACTS.md`; the exact Phase 5 Brand Pack type bridge; web/root package manifests, lockfile, and root formatting wiring required for the shared package; Git checkpoint metadata.
Changed files: Registered `TASK-057`; added the version 1 Zod contract, 65 chart identifiers, eleven preset identifiers, shared golden registries/valid/invalid/binding fixtures, contract tests, and exports in `@charto/contracts`; added engine-neutral normalized-dataset binding validation and tests in `@charto/chart-core`; added the Pydantic mirror, bindings validator, exports, and shared-fixture tests in the Python chart-rendering boundary; promoted Phase 5 Brand Pack inheritance through `resolveChartStyle`; replaced the obsolete mutable `datasetId` architecture example; added Phase 9 documentation; wired package dependencies/tests/formatting; updated canonical status and this handoff.
Completed behavior: TypeScript and Python now share a strictly validated declarative chart specification with explicit schema version `1`, stable chart and preset identifiers, immutable `datasetVersionId`, distinct x/y/series encodings, bounded chart-local style overrides, and bounded title/subtitle/insight content. Unknown properties, future versions, raw engine options, invalid UUIDs/types/colors, duplicate bindings, and malformed content are rejected. Both runtimes validate normalized field existence/type compatibility and return the same ordered issue contract. Brand Pack defaults resolve into a cloned chart style; chart overrides and palettes never mutate the saved Brand Pack. The contract includes every audited chart identifier without claiming renderer support. No renderer, recommendation, chart UI, persistence, API endpoint, or later-phase behavior was added.
Validation commands: frozen offline pnpm install; Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; contracts lint/typecheck/test/build; chart-core lint/typecheck/test/build; Brand Pack bridge tests; targeted Python Ruff/mypy/pytest; complete `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; exact registry parity; engine/raw-data implementation leak scan; added-secret scan; changed-path review; protected-reference diff and SHA-256 checks.
Validation results: PASS — PostgreSQL healthy; Alembic remains `20260726_0004 (head)` with no metadata drift; database connection valid; frozen dependency graph; 10/10 shared contracts tests; 3/3 chart-core binding tests; 4/4 targeted Python contract tests; 37/37 complete Python tests; 54/54 web tests; 4/4 workspace and 3/3 Brand Pack live PostgreSQL tests; 9/9 design-system tests; all seven workspace lint/typecheck/build tasks; strict mypy across 39 Python source files; optimized Next.js build; valid plan package with 17 tasks; no source engine/raw-upload/cleaning leakage; no added credential assignments; no whitespace errors. TypeScript and Python match the exact 65 chart and eleven preset identifiers and consume the same eight structural plus three binding fixtures. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: No UI changed in Phase 9, so no new screenshot is required. Canonical contract guidance is in `docs/chart-specification/SHARED_CHART_SPECIFICATION.md`; cross-runtime evidence is in `packages/contracts/fixtures/chart-specification.json`, the contracts/chart-core tests, and `services/python-api/tests/test_chart_specification.py`.
Contract approval: APPROVED by the Phase 9 orchestrator. Phases 10 and 11 may consume version 1 without redefining it.
Contract changes requested: None. Later contract changes require an explicit schema version or a backward-compatible addition validated in both runtimes and the shared fixture.
Known risks: Native Zod and Pydantic validators could drift if changed independently, so the shared registry/fixture tests are mandatory for every contract edit. Phase 8 currently represents temporal values as normalized text; a future native temporal dataset type requires a versioned data-contract change before binding compatibility changes. Registry inclusion does not mean every chart has a Phase 10 adapter; adapters must publish supported subsets and fallbacks. The existing upstream Starlette/httpx deprecation warning and Turborepo test-output warnings remain non-failing.
Known unfinished work: None within Phase 9. Chart.js migration, chart state/controls/help/undo-redo, chart recommendations, saved charts, dashboards, templates, exports, insights, and every later feature remain unstarted.
Recommended next action: Stop. After separate explicit approval, execute only Phase 10 / `TASK-060` — Existing Chart Engine Migration. Consume `ChartSpecification` and `validateChartDatasetBindings`, declare the adapter-supported subset, preserve the audited Tier 1 visuals/presets/controls/help/undo-redo, and keep raw Chart.js options internal to the adapter. Do not start Phase 11 recommendations.
Next exact action: Create and verify the Phase 9 completion commit and annotated `checkpoint/shared-chart-specification-complete` tag, then stop.
Git checkpoint: Commit message `feat: establish shared chart specification`; tag `checkpoint/shared-chart-specification-complete`.

---

Date: 2026-07-26
Phase: 10 — Existing Chart.js Migration
Task: TASK-060
Agent: Chart frontend agent / orchestrator
Status: IN_PROGRESS
Branch or worktree: `phase-10-chartjs-migration`
Step completed: Verified the approved Phase 2 and Phase 9 dependency checkpoints, declared the Phase 10 boundary, and activated the canonical task before implementation.
Changed files: Updated `TASK-060` ownership/dependencies/validation; generated canonical status; this append-only checkpoint.
Completed behavior: No product behavior changed. Phase 10 is isolated to typed Chart.js adapter/editor modules, its comparison surface, tests, documentation, and narrowly required dependency wiring. The approved Phase 9 schema remains immutable.
Validation: Clean baseline at `da85c79`; Phase 2 and Phase 9 tags resolve to `cc60885` and `da85c79`; Docker/PostgreSQL healthy; Alembic `20260726_0004 (head)` with no drift; database connection valid; complete pre-edit `pnpm check` passed with 10 contracts tests, 3 chart-core tests, 54 web tests, 37 Python tests, integration suites, lint, typechecks, and production build; protected hashes unchanged.
Decisions and assumptions: The Phase 10 visual-review route will be available only under the existing visual-test environment flag. It is evidence for adapter migration, not the Phase 13 production manual builder. Auto Design will remain a deterministic editor-local transformation and will not rank recommendations or inspect raw uploads.
Known risks: Treemap and data-label behavior require Chart.js-compatible extensions. Versions will be pinned and kept behind the adapter boundary.
Unfinished work: Install the approved Chart.js dependencies; implement Tier 1 adapters, presets, controls, visibility, help, Auto Design, undo/redo and serialization; build the comparison surface; add unit and visual tests; complete validation/status/handoff/checkpoint.
Next exact action: Implement the engine-neutral editor modules and internal Chart.js adapter without changing the shared chart specification or starting Phase 11.

---

Date: 2026-07-26
Phase: 10 — Existing Chart.js Migration
Task: TASK-060
Agent: Chart frontend agent / orchestrator
Status: IN_PROGRESS
Branch or worktree: `phase-10-chartjs-migration`
Step completed: Implemented the complete Tier 1 engine/editor boundary and passed its targeted TypeScript and web validation.
Changed files: Added typed chart-core adapter/editor modules and tests; added a visual-test-only chart migration workspace and behavior tests; pinned Chart.js, data-label, and treemap dependencies; updated narrow package/format wiring.
Completed behavior: All 13 Tier 1 chart identifiers render through a public lifecycle-only Chart.js adapter while raw engine configuration remains private. The adapter consumes the approved shared `ChartSpecification` and authorized chart-ready normalized rows, enforces dataset-version identity, applies the audited Executive and Creative Lab presets, and supports type/style/palette/labels/legend/grid/axis/element/data-item visibility. Editor state has deterministic Auto Design, complete chart help, bounded 60-snapshot undo/redo with keyboard shortcuts, and shared-specification-only serialization. The review workspace demonstrates every adapter without exposing a production manual builder or raw-upload path.
Validation: PASS — chart-core lint, strict TypeScript, build, and 25/25 tests; web ESLint and TypeScript; optimized Next.js build; 27/27 web files with 57/57 tests. Unit coverage verifies all 13 mappings, specification immutability, dataset-version rejection, private serialization, presets, complete help, Auto Design, visibility, branching history, and the 60-snapshot bound.
Decisions and assumptions: The comparison route remains gated by `CHARTO_VISUAL_TEST=1`. Chart.js 4.5.1, chartjs-plugin-datalabels 2.2.0, and chartjs-chart-treemap 4.2.0 are confined behind `@charto/chart-core`; later features consume the public adapter rather than engine options.
Known risks: Browser screenshots have not yet been generated or visually approved. Full repository/database/security validation, final documentation/status, and the Git checkpoint remain pending.
Unfinished work: Generate desktop/mobile visual baselines, inspect and document approval, run the complete Phase 10 validation matrix, mark DONE, append the final handoff, and create the checkpoint.
Next exact action: Run the Phase 10 Playwright visual suite with new baselines, inspect both screenshots, and correct only migration-surface defects.

---

Date: 2026-07-26
Phase: 10 — Existing Chart.js Migration
Task: TASK-060
Agent: Chart frontend agent / orchestrator
Status: DONE
Branch or worktree: `phase-10-chartjs-migration`
Allowed paths: `packages/chart-core/**`; `apps/web/features/chart-editor/**`; visual-test-only `apps/web/app/chart-migration/**`; Phase 10 web behavior/visual tests and snapshots; `docs/chart-engine/**`; `TASK-060`; canonical task/status and append-only handoff; narrowly required package manifests, catalog, lockfile, root formatting wiring, and Git checkpoint metadata.
Changed files: Added the public lifecycle adapter and private Chart.js translator, typed editor data/state/history/visibility, nine audited presets, complete Tier 1 help, deterministic editor Auto Design, adapter/editor tests, a gated responsive review workspace, behavior and Playwright tests, desktop/mobile baselines, and Phase 10 engine/visual documentation. Pinned the three engine dependencies and updated task/status/handoff tracking.
Completed behavior: All 13 Tier 1 identifiers (`bar`, `horizontalBar`, `line`, `area`, `doughnut`, `pie`, `scatter`, `bubble`, `stackedBar`, `combo`, `radar`, `polarArea`, and `treemap`) translate internally to Chart.js while the approved shared version 1 specification remains unchanged. The adapter enforces immutable dataset-version identity and consumes only chart-ready normalized rows. Presets, palettes, chart type, labels, legend, grid, axes, title/subtitle/type badge, individual data visibility, complete chart help, deterministic Auto Design, bounded 60-snapshot undo/redo, keyboard shortcuts, and specification-only serialization work. Raw Chart.js configuration is private. Reduced-motion users receive no chart animation. The review route is available only under `CHARTO_VISUAL_TEST=1` and is not the production manual builder.
Validation commands: Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; frozen offline pnpm install; chart-core lint/typecheck/test/build; web lint/typecheck/test/build; Playwright snapshot generation and final no-update run; complete `pnpm check` with the project virtual environment on `PATH`; `python scripts/validate_plan.py`; `git diff --check`; changed-path, later-phase source, public engine-export, added-secret, protected-reference diff, and SHA-256 reviews.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0004 (head)` with no metadata drift; database connection valid; frozen dependency graph; 26/26 chart-core tests; 57/57 web tests across 27 files; 7/7 Playwright regressions; 10/10 contracts tests; 9/9 design-system tests; 4/4 workspace and 3/3 Brand Pack live integration tests; 37/37 Python tests; all seven workspace package lint/typecheck/build tasks; Ruff format/lint; strict mypy across 39 Python source files; optimized Next.js build; valid 17-task plan package; no later-phase implementation or added secret matches; no whitespace errors. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: Approved desktop and mobile baselines are under `apps/web/tests/visual/chart-migration.spec.ts-snapshots/`. Adapter and boundary guidance is in `docs/chart-engine/PHASE_10_CHARTJS_MIGRATION.md`; pixel review and approval are in `docs/chart-engine/VISUAL_APPROVAL.md`.
Contract approval: APPROVED for Phase 10. The approved Phase 9 `ChartSpecification` was consumed without modification; raw engine options and editor history are not serializable.
Contract changes requested: None. Phase 11 may return ranked candidates using the shared chart identifiers/encodings and authorized normalized dataset-version schema/data. It must not parse raw uploads, rerun cleansing, mutate versions, persist saved charts, import private Chart.js configuration, or redefine adapter behavior.
Known risks: The adapter has an intentionally limited 13-type subset while the shared registry contains 65 stable identifiers; unsupported types fail closed and require explicit later adapters/fallbacks. Engine upgrades require rerunning the unit and visual gates. The existing Starlette/httpx deprecation warning and sandbox-only pytest cache-write warning remain non-failing and unrelated to Phase 10 behavior.
Known unfinished work: None within Phase 10. Ranked recommendations, saved charts, dashboards, templates, exports, insights, the production manual builder, and all later phases remain unstarted.
Recommended next action: Stop. After separate explicit approval, execute only Phase 11 / `TASK-070` — Auto Chart Recommendations. Consume the approved immutable normalized dataset-version boundary and shared specification, produce explainable ranked candidates deterministically, and do not start saved charts or dashboards.
Next exact action: Create and verify the Phase 10 completion commit and annotated `checkpoint/chartjs-migration-complete` tag, then stop.
Git checkpoint: Commit message `feat: migrate existing Chart.js engine`; tag `checkpoint/chartjs-migration-complete`.

---

Date: 2026-07-26
Phase: 11 — Auto Chart Recommendation
Task: TASK-070
Agent: Recommendation agent / orchestrator
Status: IN_PROGRESS
Branch or worktree: `phase-11-auto-chart-recommendation`
Step completed: Verified the approved Phase 8 and Phase 9 dependencies, declared the exact Phase 11 boundary, passed the clean baseline, and activated the canonical task before recommendation implementation.
Changed files: Updated `TASK-070` dependencies, paths, status, and validation; generated canonical status; this append-only checkpoint.
Completed behavior: No product behavior changed. Phase 11 is isolated to deterministic Python recommendation rules, golden fixtures, tests, and documentation over immutable normalized dataset-version inputs.
Validation: Clean baseline at `463aca7`; Phase 8 and Phase 9 tags resolve to `d6038f4` and `da85c79`; Docker/PostgreSQL healthy; Alembic `20260726_0004 (head)` with no drift; database connection valid; complete pre-edit `pnpm check` passed with 26 chart-core tests, 57 web tests, 37 Python tests, integration suites, lint, strict typechecks, and production build.
Decisions and assumptions: Recommendation output will follow the exact Phase 11 `chartType`, `score`, `reason`, and `warnings` boundary and use only the approved Phase 9 chart identifiers. The pure service accepts bounded normalized schema/rows after caller authorization; it does not expose an endpoint or read uploads.
Known risks: The shared chart registry contains types beyond the current 13-type browser adapter. Phase 11 ranks analytically suitable product identifiers independently of renderer availability; later integration must handle supported adapters explicitly without changing recommendation rules.
Unfinished work: Implement strict input/output contracts, deterministic feature profiling and rules, approved golden fixtures, targeted/full validation, documentation, final status/handoff, and Git checkpoint.
Next exact action: Implement the pure normalized-dataset profiler and stable ranked recommendation engine without changing data, chart, API, or UI contracts.

---

Date: 2026-07-26
Phase: 11 — Auto Chart Recommendation
Task: TASK-070
Agent: Recommendation agent / orchestrator
Status: IN_PROGRESS
Branch or worktree: `phase-11-auto-chart-recommendation`
Step completed: Implemented the strict normalized-input contract, deterministic feature profiler and ranked rules engine; approved the major-pattern fixtures; passed the targeted quality gate.
Changed files: Python recommendation contracts/profiling/rules/exports; ten-case golden fixture; targeted recommendation tests; Phase 11 engine and fixture-approval documentation.
Completed behavior: The pure service validates immutable dataset-version identity, exact normalized schema/rows, bounded samples and optional numeric targets. It profiles every planned feature and returns at most five unique approved Phase 9 chart identifiers with stable bounded scores, plain-language reasons, deterministic warnings, and rules version `1.0.0`. Suitability guards exclude invalid time, part-to-whole, correlation, distribution, KPI and sign-dependent charts. No raw parser, endpoint, database, renderer, persistence, AI, or frontend behavior was added.
Validation: PASS — Ruff format/lint; strict mypy across 42 Python source files; 18/18 targeted tests. Approved fixtures cover time series, many categories, part-to-whole, correlation, distribution, target KPI, multi-series, percentage composition, positive/negative drivers, and insufficient text-only data. Contract tests reject raw-style fields, mismatched types, unknown fields/targets, and inconsistent row counts.
Decisions and assumptions: The response follows the planned `chartType`, `score`, `reason`, and `warnings` shape and adds dataset identity, rules version, and the deterministic profile envelope. Analytical suitability remains independent of renderer support; Phase 12 must surface availability rather than alter scores or substitute charts silently.
Known risks: Only a bounded normalized sample is accepted; callers must authorize the immutable version and choose a deterministic sample before invocation. Statistical rules are descriptive and warnings explicitly avoid causal or normality claims.
Unfinished work: Complete Python/repository/database validation, boundary and protected-reference audit, final status/handoff, and Git checkpoint.
Next exact action: Run the complete Phase 11 validation matrix and resolve only recommendation-boundary defects.

---

Date: 2026-07-26
Phase: 11 — Auto Chart Recommendation
Task: TASK-070
Agent: Recommendation agent / orchestrator
Status: DONE
Branch or worktree: `phase-11-auto-chart-recommendation`
Allowed paths: `services/python-api/app/chart_recommendation/**`; `services/python-api/tests/test_chart_recommendation.py`; `services/python-api/tests/fixtures/recommendations/**`; `docs/chart-recommendation/**`; `TASK-070`; canonical task/status and append-only handoff; Git checkpoint metadata.
Changed files: Replaced the reserved recommendation boundary with strict Pydantic input/output contracts, deterministic profiling and rules modules, and public exports; added ten approved major-pattern fixtures and 19 targeted tests; added Phase 11 behavior and fixture-approval documentation; updated task/status/handoff tracking.
Completed behavior: Authorized callers can pass an immutable normalized dataset-version ID, exact normalized schema, total row count, at most 10,000 bounded normalized rows, and an optional numeric target. The profiler deterministically reports row/sample size, numeric count, cardinality, temporal/ordered fields, signs, targets, percentages, distribution suitability, correlation pairs, part-to-whole pairs, multi-series suitability, and missingness. Rules version `1.0.0` returns at most five unique shared Phase 9 chart identifiers, descending bounded scores with stable identifier tie-breaking, readable structural reasons, and deterministic data warnings. Explicit suitability guards prevent invalid temporal, correlation, distribution, part-to-whole, KPI, sign, percentage, and multi-series recommendations. Repeated calls serialize identically, insufficient/empty data returns no chart, and responses never echo sampled raw values. No AI, raw parser, cleansing, endpoint, persistence, database, renderer, API route, UI, or later-phase behavior was added.
Validation commands: Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; frozen offline pnpm install; targeted Ruff format/lint; strict mypy; targeted recommendation pytest; complete Python pytest; targeted Prettier for task/docs; complete `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; changed-path, forbidden-import, later-phase, secret-term, raw-value, fixture-JSON, protected-reference diff, and SHA-256 reviews.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0004 (head)` with no metadata drift; database connection valid; frozen dependency graph; 19/19 recommendation tests; 56/56 complete Python tests; 57/57 web tests; 26/26 chart-core tests; 10/10 contracts tests; 9/9 design-system tests; 4/4 workspace and 3/3 Brand Pack live integration tests; Ruff format/lint; strict mypy across 42 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js build; valid 17-task plan package; no forbidden imports, later-phase paths, credential terms, raw-value echo, or whitespace errors. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: No UI changed, so no screenshot is required. Approved rules and boundaries are documented in `docs/chart-recommendation/PHASE_11_AUTO_CHART_RECOMMENDATION.md`; the golden gate and expected top/excluded results are recorded in `docs/chart-recommendation/FIXTURE_APPROVAL.md` and `services/python-api/tests/fixtures/recommendations/major_patterns.json`.
Contract approval: APPROVED for Phase 11. The approved Phase 9 `ChartType` enum is consumed without modification. Rule behavior and fixtures are versioned as `1.0.0`; output does not embed a renderer configuration or redefine `ChartSpecification`.
Contract changes requested: Phase 12 should add only a frontend consumption boundary for the approved response, preserve ranking/reasons/warnings, check renderer availability explicitly, and create charts through the shared specification. It must not copy rules into React or silently substitute unsupported chart identifiers.
Known risks: Recommendation quality depends on the caller supplying an authorized deterministic normalized sample representative of the declared row count. Advanced analytically suitable identifiers can exceed the current Phase 10 Tier 1 browser subset; the later interface must show availability/fallback explicitly rather than alter the ranking. Pearson correlation is descriptive and warnings prohibit causal interpretation. The existing Starlette/httpx deprecation warning and sandbox-only pytest cache-write warning remain non-failing and unrelated.
Known unfinished work: None within Phase 11. The recommended-charts interface, manual builder, saved charts, dashboard, templates, exports, insights, persistence, and all later phases remain unstarted. Canonical tracking currently jumps from `TASK-070` to `TASK-080` (Saved Charts and Dashboard), while `PLANS.md` requires Phase 12 — Recommended Charts Interface and Phase 13 — Manual Chart Builder first. Those missing task records must be reconciled before any later implementation.
Recommended next action: Stop. After separate explicit approval for Phase 12, first register/reconcile a canonical Phase 12 task (and preserve Phase 13 before the existing Phase 14 `TASK-080`), then execute only Recommended Charts Interface using the approved Phase 10 renderer and Phase 11 response. Do not start `TASK-080`, saved charts, dashboard, or the manual builder.
Next exact action: Create and verify the Phase 11 completion commit and annotated `checkpoint/auto-chart-recommendation-complete` tag, then stop.
Git checkpoint: Commit message `feat: add deterministic chart recommendations`; tag `checkpoint/auto-chart-recommendation-complete`.

---

Date: 2026-07-26
Phase: 12 — Recommended Charts Interface
Task: TASK-075
Agent: Chart frontend agent / orchestrator
Status: DONE
Branch or worktree: `phase-12-recommended-charts-interface`
Allowed paths: Visual-test-only `apps/web/app/recommended-charts/**`; `apps/web/features/recommended-charts/**`; Phase 12 web/visual tests and snapshots; `docs/recommended-charts/**`; `TASK-075`; the NOT_STARTED Phase 13 tracking placeholder `TASK-077`; canonical task/status and append-only handoff; Git checkpoint metadata.
Changed files: Registered the missing canonical Phase 12 task and a tracking-only Phase 13 placeholder before existing Phase 14 `TASK-080`; added the typed recommendation presentation model, immutable preview compatibility gate, Brand Pack style resolver, approved Phase 11 review fixture, responsive recommendation workspace, gated visual-review route, six targeted behavior/boundary assertions across three new test files, three Playwright regressions, desktop/mobile baselines, behavior documentation, visual approval, and canonical status/handoff updates.
Completed behavior: The interface preserves the exact Phase 11 candidate order, shared chart identifiers, scores, reasons, rules version, and warnings. The first unchanged candidate is highlighted as Top Match. Supported recommendations render through the approved Phase 10 public Chart.js lifecycle adapter only after response/data/specification dataset-version identity and chart-type identity match. Project Brand Pack palette, preset, color lock, grid, labels, and legend defaults are applied to a cloned shared `ChartSpecification` without mutating source data or Brand Pack state. Unsupported advanced types show a deliberate “Advanced renderer required” fallback and disabled actions; no substitution or re-ranking occurs. Users can select a supported chart, reject and restore suggestions without changing order, create an explicit Phase 13 customization handoff, and save a shared-specification-only in-session draft for later persistence. Data/rules/design identities remain visually and structurally separate.
Validation commands: Docker Compose `up -d --wait` and `ps`; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; targeted web lint/typecheck/test; visual snapshot generation plus final no-update Playwright run; complete `pnpm check`; direct Prettier checks for new Phase 12 docs/tasks; `python scripts/validate_plan.py`; `git diff --check`; changed-path, later-phase, recommendation-rule/raw-engine, added-secret, protected-reference diff, and SHA-256 reviews.
Validation results: PASS — PostgreSQL healthy; Alembic remains `20260726_0004 (head)` with no metadata drift; database connection valid; 63/63 web tests across 30 files; 10/10 Playwright regressions; 26/26 chart-core tests; 10/10 contracts tests; 9/9 design-system tests; 4/4 workspace and 3/3 Brand Pack live PostgreSQL integration tests; 56/56 Python tests; Ruff format/lint; strict mypy across 42 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js production build; valid 19-task plan package; no recommendation-rule duplication, raw Chart.js construction, later-phase product path, added credential assignment, or whitespace errors. The existing Starlette/httpx deprecation and sandbox-only pytest cache-write warnings remain non-failing. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: Approved desktop/mobile baselines are under `apps/web/tests/visual/recommended-charts.spec.ts-snapshots/`. Behavior and boundaries are documented in `docs/recommended-charts/PHASE_12_RECOMMENDED_CHARTS_INTERFACE.md`; visual approval is in `docs/recommended-charts/VISUAL_APPROVAL.md`.
Contract approval: APPROVED for Phase 12. Phase 11 rules and Phase 9 shared specification are consumed without modification. Preview inputs fail closed unless dataset and chart identities match. The visual-review route exists only when `CHARTO_VISUAL_TEST=1`, matching the Phase 10 evidence pattern; production auth middleware was not weakened.
Contract changes requested: None. Phase 13 should accept the selected shared `ChartSpecification`, immutable `datasetVersionId`, and resolved Brand Pack context as its manual-editor starting point. It must not copy recommendation rules, change candidate ranking, parse raw uploads, or begin Phase 14 chart persistence/dashboard behavior.
Known risks: Phase 10 intentionally supports 13 of the 65 stable chart identifiers, so advanced recommendations remain visible but unavailable until an explicit renderer is approved. Phase 11 exposes a pure service rather than an endpoint; this phase therefore supplies the frontend consumption boundary and approved fixture, not a new API. The save-ready draft is session state only; durable saved-chart versions belong to Phase 14. The manual-editor action announces the handoff but does not navigate because Phase 13 is intentionally unstarted.
Known unfinished work: None within the declared Phase 12 interface scope. `TASK-077` / Phase 13, `TASK-080` / Phase 14, production recommendation API orchestration, advanced renderers, templates, exports, insights, and all later phases remain NOT_STARTED.
Recommended next action: Stop. After separate explicit approval, execute only Phase 13 / `TASK-077` — Manual Chart Builder. First expand its task record with exact allowed paths and validation, then build the production editor from the selected shared specification while retaining immutable normalized data and Brand Pack inheritance. Do not start `TASK-080`, saved-chart persistence, or dashboards.
Next exact action: Create and verify the Phase 12 completion commit and annotated `checkpoint/recommended-charts-interface-complete` tag, confirm a clean worktree, then stop.
Git checkpoint: Commit message `feat: add recommended charts interface`; tag `checkpoint/recommended-charts-interface-complete`.

---

Date: 2026-07-26
Phase: 13 — Manual Chart Builder
Task: TASK-077
Agent: Chart frontend agent / orchestrator
Status: DONE
Branch or worktree: `phase-13-manual-chart-builder`
Allowed paths: Manual-editor feature and visual route; scoped chart-core presentation/history/adapter extensions and tests; Phase 13 browser tests/snapshots and documentation; task/status/handoff; Git checkpoint metadata.
Changed files: Added the responsive three-zone manual editor, normalized mapping validator, fixed review fixture, in-session version envelope, behavior tests, browser regressions and approved screenshots; extended chart-core snapshots with optional presentation state and private adapter support for axis format, column width and radius; updated task/status/handoff documentation.
Completed behavior: All 13 Tier 1 types, X/Y/series mapping, title/subtitle, nine audited presets, palette, labels, legend, grids, axis formatting, column width, radius, five shadows, background, element visibility and four canvas sizes update the live shared-specification preview. Invalid/duplicate/nonnumeric mappings fail closed. Presentation state participates in bounded undo/redo without changing Phase 10/12 snapshots that lack the optional envelope. Save creates a version 1 in-session document containing the immutable dataset identity, shared specification, presentation/visibility state, revision and timestamp. Complete chart help remains available. Export stays disabled for Phase 17.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0004 (head)` with no drift; 28/28 chart-core tests; 69/69 web tests; 13/13 Playwright regressions; 56/56 Python tests; existing workspace/Brand authorization suites; all package lint/typecheck/build tasks; optimized Next.js build; plan validation and whitespace checks. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: `apps/web/tests/visual/manual-chart-editor.spec.ts-snapshots/`; `docs/manual-chart-editor/PHASE_13_MANUAL_CHART_BUILDER.md`; `docs/manual-chart-editor/VISUAL_APPROVAL.md`.
Contract approval: APPROVED. Phase 14 may persist the exact editor document beside the immutable shared specification. Raw Chart.js configuration remains private and unserializable.
Known unfinished work: Durable chart versions and dashboards remain Phase 14. The production recommendation/data orchestration, advanced renderers and export engine remain later work.
Recommended next action: Under the user’s explicit sequential authorization, checkpoint Phase 13, then execute only Phase 14 / `TASK-080` — Saved Charts and Dashboard. Do not start templates until Phase 14 passes.
Git checkpoint: Commit message `feat: deliver manual chart builder`; tag `checkpoint/manual-chart-builder-complete`.

---

Date: 2026-07-26
Phase: 14 — Saved Charts and Dashboard
Task: TASK-080
Agent: Workspace/chart agent / orchestrator
Status: DONE
Branch or worktree: `phase-14-saved-charts-dashboard`
Allowed paths: `apps/web/features/saved-charts/**`; `apps/web/features/dashboard/**`; visual-test-only saved/dashboard route and tests; chart/dashboard models and ordered migration `20260726_0005`; `docs/saved-charts-dashboard/**`; task/status/handoff; narrow package quality-gate wiring and prior database-integration head assertions; Git checkpoint metadata.
Changed files: Added authorized PostgreSQL saved-chart and dashboard repositories; chart, immutable chart-version, dashboard, and ordered dashboard-item models/migration; exact persistence contracts; a responsive saved-chart/dashboard review surface; unit, live integration, behavior, and visual regression tests; approved desktop/mobile snapshots; Phase 14 behavior and visual documentation; canonical status/handoff updates.
Completed behavior: Owners and editors can save append-only chart versions bound to an existing immutable dataset version, reopen exact shared specifications and editor state, rename, duplicate, archive, and restore charts. Members can read project charts and dashboards but cross-workspace access fails closed. Dashboards persist layout, exact chart-version identity, order, width, and height; saving rejects archived or foreign-project versions. The export-all boundary emits an ordered exact-version manifest without prematurely rendering Phase 17 binary exports. A database trigger prevents version replacement, and chart aggregate deletion can safely clear its current-version pointer while preserving referential validation.
Validation commands: Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; chart repository integration suite; web lint/typecheck/unit tests; targeted screenshot generation and no-update comparison; complete Playwright suite; complete `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; protected-reference diff/hash review.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0005 (head)` with no metadata drift; database connection valid; 4/4 live chart/dashboard persistence and authorization integration tests; existing 4/4 workspace and 3/3 Brand Pack integration tests; 72/72 web tests across 33 files; 28/28 chart-core tests; 10/10 contracts tests; 9/9 design-system tests; 56/56 Python tests; 16/16 Playwright regressions; Ruff format/lint; strict mypy across 43 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js build; valid 19-task plan package; no whitespace errors. The existing Starlette/httpx deprecation and sandbox-only pytest cache warning remain non-failing. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: `apps/web/tests/visual/saved-charts-dashboard.spec.ts-snapshots/`; `docs/saved-charts-dashboard/PHASE_14_SAVED_CHARTS_DASHBOARD.md`; `docs/saved-charts-dashboard/VISUAL_APPROVAL.md`.
Contract approval: APPROVED. Phase 15 may consume project identity and add only the template-import foundation. It must not redefine chart versions, dashboard items, the shared chart specification, renderer internals, or export behavior.
Known risks: The review route uses deterministic fixtures and remains gated by `CHARTO_VISUAL_TEST=1`; real persistence is validated at the repository/database layer until a later authorized production route integrates it. Export-all currently emits an exact-version manifest because PNG/PPTX/HTML rendering belongs to Phase 17. Advanced chart renderer fallbacks remain unchanged.
Known unfinished work: None within Phase 14. PPTX template import, template catalog/canvas, export rendering, insights, production recommendation orchestration, and later phases remain unstarted.
Recommended next action: Under the user’s explicit sequential authorization, create and verify the Phase 14 checkpoint, then execute only Phase 15 — Template Import Foundation. Preserve immutable PPTX originals, inspect real presentation structure, store bounded previews/layout metadata, enforce administrator authorization, and do not start the Phase 16 catalog/canvas.
Git checkpoint: Commit message `feat: persist saved charts and dashboards`; tag `checkpoint/saved-charts-dashboard-complete`.

---

Date: 2026-07-26
Phase: 15 — Template Import Foundation
Task: TASK-090
Agent: Template backend agent / orchestrator
Status: DONE
Branch or worktree: `phase-15-template-import-foundation`
Allowed paths: `services/python-api/app/templates/**`; template API/model registration and tests; ordered migration `20260726_0006`; `docs/template-import/**`; task/status/handoff; tracking-only Phase 16 placeholder; narrow environment and root quality-gate wiring; prior PostgreSQL integration head assertions; Git checkpoint metadata.
Changed files: Added bounded PPTX/OPC inspector, template contracts/errors/repository/service, administrator API router, template administrator/source/version/media/preview models, migration `0006`, real PPTX fixture, parser/API/PostgreSQL integration tests, import/security/validation documentation, `TEMPLATE_MAX_BYTES` configuration, explicit Phase 16 tracking placeholder, and canonical status/handoff updates.
Completed behavior: A trusted application identity with an explicit `template_admins` grant can import a safe `.pptx`, append a revised version, inspect the current version, download its byte-identical source, retrieve structural SVG slide previews, and publish/unpublish the template. The inspector preserves presentation relationship order and extracts exact EMU/inch dimensions, slide count, theme colors, major/minor fonts, bounded media, and inspectable text/chart/image/shape slots with bounds. It rejects unsafe paths, duplicates, encryption, active/embedded content, unsafe XML, external/invalid slide relationships, excessive parts/slides/expanded bytes/compression/media/XML, invalid names, and oversized requests. Imports commit source, finalized layout, media, and previews atomically. Identical revisions fail with a conflict. Database triggers reject source or version replacement.
Validation commands: Docker Compose health; Alembic `upgrade head`, `current`, and `check`; `charto-check-database`; targeted/full Ruff format and lint; strict mypy; parser/API tests; live real-PPTX PostgreSQL integration test; complete Python pytest; complete `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; later-phase source search; protected-reference diff/hash review.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0006 (head)` with no metadata drift; database connection valid; 3/3 parser/API tests; 1/1 real two-version PPTX import/authorization/immutability integration gate; 60/60 complete Python tests; 72/72 web tests; 4/4 workspace, 3/3 Brand Pack, and 4/4 saved-chart live integration tests; 28/28 chart-core tests; 10/10 contracts tests; 9/9 design-system tests; Ruff format/lint; strict mypy across 51 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js build; valid 20-task plan package; no Phase 16 catalog/canvas source and no whitespace errors. The existing Starlette/httpx deprecation and sandbox-only pytest cache warning remain non-failing. No UI changed, so no new visual baseline was required. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: No UI changed. Import architecture, exact boundaries, limits, routes, layout contract, and the real PPTX gate are documented in `docs/template-import/PHASE_15_TEMPLATE_IMPORT_FOUNDATION.md`; commands are in `docs/template-import/VALIDATION.md`; executable evidence is in `services/python-api/tests/test_template_import.py` and `services/python-api/tests/test_template_postgres_integration.py`.
Contract approval: APPROVED. Phase 16 may read only published template versions, previews, and finalized layout metadata to build catalog/canvas behavior. Presentation documents must be separate records; imported source assets and versions remain immutable.
Known risks: SVG thumbnails are deterministic structural previews generated from imported shape geometry; they intentionally do not claim pixel-perfect PowerPoint rendering. A later preview worker may add raster rendering without changing immutable source/version identity. Binary assets currently follow the repository/database asset boundary used by the existing foundation; production object-storage substitution must preserve digests, immutability, authorization, and response contracts. Administrator provisioning is an operational database grant and has no public self-elevation route.
Known unfinished work: None within Phase 15. The public template catalog, slide navigator, editable canvas, presentation persistence/autosave, chart placement, export engine, insights, and every later phase remain NOT_STARTED.
Recommended next action: STOP. Under a separate explicit authorization, execute only Phase 16 / `TASK-095` — Template Catalog and Slide Canvas. Consume published immutable template metadata and saved-chart versions, create separate presentation-document persistence, and do not mutate source templates or start export.
Git checkpoint: Commit message `feat: establish template import foundation`; tag `checkpoint/template-import-foundation-complete`.

---

Date: 2026-07-26
Phase: 16 — Template Catalog and Slide Canvas
Task: TASK-095
Agent: Template frontend agent / orchestrator
Status: DONE
Branch or worktree: `phase-16-template-catalog-canvas`
Allowed paths: `packages/template-core/**`; `apps/web/features/presentations/**`; gated presentation visual route/tests/snapshots; presentation models and ordered migration `20260726_0007`; narrow template catalog metadata; `docs/presentation-canvas/**`; task/status/handoff; narrow package and quality-gate wiring; prior live-integration migration-head assertions.
Changed files: Added the typed presentation-document/history package, published-template catalog, responsive slide editor, deterministic fixtures, PostgreSQL catalog/presentation repository, presentation and append-only version models/migration, unit and live PostgreSQL integration tests, gated visual route, three Playwright regressions with desktop/mobile baselines, behavior/security documentation, and canonical quality/status wiring.
Completed behavior: Users can search/filter published templates, preview and select an immutable template version, create a presentation, navigate slides, add saved charts/text/shapes/icons, drag or resize elements on a bounded 0.125-inch snapping grid, select layers, reorder elements, apply Brand Pack colors and text sizing, and use bounded undo/redo. Debounced autosave appends immutable presentation versions. Reopen returns the current document JSON exactly. Creation and autosave require active-project owner/editor access, and every chart binding is verified against an active chart version in the same project. Members may reopen; outsiders and foreign chart bindings fail closed.
Validation commands: Docker Compose `ps`; Alembic `upgrade head`; database connection check; template-core tests/typecheck; web lint/typecheck/unit tests; presentation PostgreSQL integration; template-import regression; targeted Playwright snapshot generation and no-update comparison; complete `pnpm check`; plan validation.
Validation results: PASS — PostgreSQL container healthy; Alembic upgraded to `20260726_0007`; connection valid; 3/3 template-core tests; 75/75 web tests; 2/2 presentation persistence/authorization tests; existing 4/4 workspace, 3/3 Brand Pack, 4/4 saved-chart integrations; 60/60 Python tests; 3/3 presentation Playwright regressions; Ruff format/lint; strict mypy across 52 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js build; valid 20-task plan package. Existing Starlette/httpx deprecation and sandbox-only pytest cache warnings remain non-failing.
Screenshots or output evidence: `apps/web/tests/visual/presentation-canvas.spec.ts-snapshots/`; `docs/presentation-canvas/README.md`; executable persistence proof in `apps/web/features/presentations/repositories/postgres-presentation-repository.integration.test.ts`.
Contract approval: APPROVED. Phase 17 may consume immutable presentation documents, exact chart-version bindings, template-version identity, and imported layout/theme metadata. It must preserve element geometry, brand values, aspect ratios, transparency, and editability guarantees without mutating template, chart, dataset, or presentation versions.
Known risks: The Phase 16 visual route uses deterministic review fixtures and is enabled only with `CHARTO_VISUAL_TEST=1`; production page/action orchestration can connect the already-tested repository in a later authorized integration phase. Structural template previews remain the approved Phase 15 behavior. Pointer movement is browser-driven, while explicit nudge/resize controls provide accessible deterministic operations.
Known unfinished work: None within Phase 16. Binary export generation, export jobs/history, deterministic insights, AI assistance, collaboration, billing, and all later phases remain unstarted.
Recommended next action: Under the user’s explicit sequential authorization, create and verify the Phase 16 checkpoint, then execute only Phase 17 / `TASK-100` — Export Engine. Preserve exact version identities and use editable PowerPoint charts where supported, with explicit image fallback warnings for advanced charts.
Git checkpoint: Commit message `feat: deliver template catalog and slide canvas`; tag `checkpoint/template-catalog-canvas-complete`.

---

Date: 2026-07-26
Phase: 17 — Export Engine
Task: TASK-100
Agent: Export agent / orchestrator
Status: DONE
Branch or worktree: `phase-17-export-engine`
Allowed paths: `services/python-api/app/exports/**`; narrow export API/model registration; ordered migration `20260726_0008`; export tests/golden manifest; `docs/exports/**`; task/status/handoff; narrow quality wiring and prior integration migration-head assertions.
Changed files: Added strict export/job contracts, deterministic renderers, trusted export routes, authorized PostgreSQL repository/service, export job/immutable asset models and migration, pure format/structure/golden tests, API lifecycle tests, live job/history/error/retry/security integration coverage, approved SHA-256 manifest, documentation, and canonical quality/status wiring.
Completed behavior: Owners/editors can queue version-bound chart, presentation, or dashboard jobs; long work stays pending until the worker process boundary claims it. History exposes pending/running/completed/failed status, attempts, errors, warnings, timestamps, filenames, media types, and digests. Failures preserve useful errors and can be retried. Downloads return immutable bytes with SHA-256 ETags. SVG and PNG preserve dimensions, Charto colors, and transparent-background choice; PDF and HTML are self-contained; dashboard order and exact chart-version identity are preserved. Supported PowerPoint chart types use native editable chart XML plus a deterministic embedded workbook. Advanced chart types use a 2400×1350 PNG fallback with explicit warning text in both the job and slide.
Validation commands: Docker Compose `ps`; Alembic `upgrade head`, `current`, and `check`; database connection; targeted pure/API/PostgreSQL export tests; Ruff format/lint; strict mypy; complete `pnpm check`; plan validation; whitespace and protected-reference review.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0008 (head)` with no metadata drift; database connection valid; 8/8 targeted export tests including approved golden digests; 68/68 complete Python tests; 75/75 web tests; existing 4/4 workspace, 3/3 Brand Pack, 4/4 saved-chart, and 2/2 presentation live integration suites; 28/28 chart-core, 10/10 contracts, 9/9 design-system, and 3/3 template-core tests; Ruff format/lint; strict mypy across 59 Python source files; all seven workspace package lint/typecheck/build tasks; optimized Next.js build; valid 20-task plan package. Existing Starlette/httpx deprecation and sandbox-only pytest cache warnings remain non-failing.
Screenshots or output evidence: Binary/structural approval is recorded in `docs/exports/GOLDEN_APPROVAL.md`; expected digests are in `services/python-api/tests/golden/export_sha256.json`; executable evidence is in `test_exports.py`, `test_export_api.py`, and `test_export_postgres_integration.py`. No web UI changed, so no new browser screenshot was required.
Contract approval: APPROVED. Phase 18 may read immutable normalized rows, chart specifications, and exact version identities to calculate deterministic insights. It must not mutate export source/version records, alter renderer output, or make AI/provider access required.
Known risks: The process route is the explicit worker claim boundary; production deployment still needs a queue runner to invoke it outside the request path. The current vector/PDF renderer is deterministic and structurally approved rather than a browser screenshot engine. Native PPTX maps supported chart families to Office chart parts; types without a faithful native equivalent deliberately fail over to image with warning. Asset bytes currently use the established database-backed asset boundary; future object storage must retain authorization, digest, history, and immutability guarantees.
Known unfinished work: None within Phase 17. Deterministic insight generation, editable/hideable insight UI, AI assistance, collaboration, billing, observability, and every later phase remain unstarted.
Recommended next action: Under the user’s explicit sequential authorization, create and verify the Phase 17 checkpoint, then execute only Phase 18 — Deterministic Insight Engine. Keep calculations pure, reproducible, numerically tested, editable/hideable, and fully usable with AI disabled.
Git checkpoint: Commit message `feat: add deterministic export engine`; tag `checkpoint/export-engine-complete`.

---

Date: 2026-07-26
Phase: 18 — Deterministic Insight Engine
Task: TASK-110
Agent: Insights agent / orchestrator
Status: DONE
Branch or worktree: `phase-18-deterministic-insights`
Allowed paths: `services/python-api/app/insights/**`; deterministic insight fixtures and tests; `apps/web/features/insights/**`; visual-test-only `apps/web/app/insights/**`; `docs/insights/**`; `TASK-110`; tracking-only `TASK-115`; canonical status and append-only handoff; narrow quality wiring.
Changed files: Added pure, typed deterministic insight contracts and a numerical engine; a business-performance fixture and fail-safe/reproducibility tests; a visual-review-only insight panel with editable display copy, hide/restore controls, expandable evidence, and an explicit AI-disabled status; Phase 18 documentation; a tracking-only Phase 19 provider placeholder; and canonical status/quality updates.
Completed behavior: From normalized rows and declared column mappings, the engine deterministically produces highest/lowest value, absolute/percentage change, trend direction, target variance, contribution share, concentration, outliers, correlation warnings, top category, and top driver. Evidence contains calculation metadata and remains immutable. Output ordering and identifiers derive from canonical inputs, so equivalent requests produce byte-stable structured output. The UI allows presentation text edits and hide/restore actions without altering the deterministic evidence. No model, provider configuration, prompt, network call, or AI dependency is present; insight behavior remains usable with AI disabled.
Validation commands: `pnpm check`; `python scripts/validate_plan.py`; `git diff --check`; protected-reference diff review.
Validation results: PASS — Prettier check, lint, strict TypeScript/Python type checks, 35 web test files / 77 tests, four workspace integration suites, 72 Python tests including four Phase 18 deterministic insight tests, and the optimized Next.js production build all passed. The plan package validates with 21 tasks; whitespace validation passed; `00_reference` has no diff. The existing Starlette/httpx deprecation and sandbox-only pytest cache-write warnings remain non-failing.
Screenshots or output evidence: The gated review route is `apps/web/app/insights/page.tsx`; behavior assertions are in `apps/web/features/insights/insight-panel.test.tsx`; engine evidence is in `services/python-api/tests/test_deterministic_insights.py`; operating boundaries are documented in `docs/insights/README.md`.
Contract approval: APPROVED. Phase 19 may add optional provider adapters only behind this deterministic foundation. It must retain the offline result as functional without a provider, never mutate numerical evidence, and keep external/provider access explicitly optional.
Known risks: The visual route is deliberately gated by `CHARTO_VISUAL_TEST=1` pending a future authorized production workspace integration. Persisting user-specific insight display edits/hide choices is later workspace-persistence work and is not implied by this Phase 18 in-session panel.
Known unfinished work: Optional insight providers, any LLM configuration, provider networking, persistence of presentation preferences, and every Phase 19+ feature remain NOT_STARTED.
Recommended next action: STOP. Under separate explicit authorization, execute only Phase 19 / `TASK-115` — Optional Insight Providers. Preserve deterministic offline operation, provider opt-in, evidence immutability, and clear disabled/failure UX. Do not start Phase 20.
Git checkpoint: Commit message `feat: deliver deterministic insight engine`; tag `checkpoint/deterministic-insights-complete`.

---

Date: 2026-07-26
Phase: 19 — API and Local LLM Providers
Task: TASK-115
Agent: AI integration agent / orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Insight provider backend/API/tests, insight provider review UI, central server-only provider settings, provider documentation/task/status/handoff, and narrow orchestrator-owned dependency wiring.
Changed files: Added disabled/remote/local provider contracts, a bounded structured prompt, strict JSON and numerical-claim validation, retry/timeout and remote-to-local fallback service, trusted enhancement and health routes, authenticated Fernet credential vault, server-only provider settings, consent/regenerate/edit/approve review controls, six backend tests, two UI tests, documentation, and status records.
Completed behavior: AI remains disabled by default. Remote and local endpoints use a shared provider interface; endpoint/model/credential configuration stays server-side. Provider prompts include at most 24 deterministic fact summaries and exclude raw rows, labels, workbooks, and uploads. Unknown IDs, duplicate IDs, invalid JSON, changed numbers, timeouts, or unavailable providers fail closed to the unchanged deterministic result. Attempts record provider, model, count, status, prompt digest, and bounded error code without logging credentials or raw output. The review UI requires explicit consent and preserves immutable numerical evidence.
Validation results: PASS — 6/6 focused provider backend/API/vault tests; 36 web suites / 79 tests; 78 complete Python tests; Ruff format/lint; strict mypy across 64 Python source files; all workspace lint/typecheck/integration/build tasks; optimized Next.js production build; valid 21-task plan; whitespace and protected-reference review passed. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing.
Contract approval: APPROVED. Phase 20 may persist provider selections, consent records, approved/edited display copy, and the current workspace location. It must not persist plaintext provider credentials or allow provider output to replace deterministic evidence.
Known unfinished work: Full application-state autosave/recovery, activity history, project-state duplication, and failed-autosave UX remain Phase 20. Phase 21 production-readiness work remains unstarted.
Recommended next action: Under the user’s explicit sequential authorization, create the Phase 19 checkpoint, then execute only Phase 20 — Full Workspace Persistence.
Git checkpoint: Commit message `feat: add optional insight providers`; tag `checkpoint/optional-insight-providers-complete`.

---

Date: 2026-07-26
Phase: 20 — Full Workspace Persistence
Task: TASK-117
Agent: Workspace agent / orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Workspace-persistence backend/API/models/tests, ordered migration `20260726_0009`, workspace persistence/resume web paths, workspace documentation/task/status/handoff, and migration-head assertions.
Changed files: Added a complete typed workspace-state envelope, optimistic/idempotent repository, trusted save/resume/duplicate/activity API, current state/checkpoint/activity models and migration, autosave/checkpoint/failure-retry client status, protected Next.js proxy, resume-location lookup, state-aware project duplication, backend/API/live PostgreSQL/UI tests, documentation, and canonical status records.
Completed behavior: The recovery envelope records the exact Brand Pack, upload, normalized dataset, cleansing run, chart, dashboard, presentation, insight preference, and export identities plus route, panel, zoom, and selected element. Autosave is debounced, idempotent by mutation ID, and conflict-safe by expected revision. Explicit checkpoints append immutable labelled snapshots. Resume after authentication redirects only within the authorized project. Duplication transactionally copies an existing full state envelope. Activity records autosave, checkpoint, duplicate, and resume. Failed saves remain visible and retry the exact mutation.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0009 (head)` with no drift; live autosave/checkpoint/resume/duplicate/authorization/immutability journey passed; 37 web suites / 81 tests; 80 complete Python tests; existing workspace/Brand/chart/presentation live integration suites; Ruff format/lint; strict mypy; all package lint/typecheck/build tasks; optimized Next.js production build; valid 22-task plan; whitespace and protected-reference checks passed. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing.
Contract approval: APPROVED. Phase 21 may secure, measure, test, back up, restore, retain, and delete these records. It must not change the persisted state meaning or start deployment.
Known unfinished work: Production security controls, performance budgets, accessibility/browser quality evidence, backup/restore rehearsal, retention/deletion controls, and release-readiness review remain Phase 21.
Recommended next action: Under the user’s explicit sequential authorization, create the Phase 20 checkpoint, then execute only Phase 21 — Security, Performance and Quality.
Git checkpoint: Commit message `feat: persist full workspace state`; tag `checkpoint/full-workspace-persistence-complete`.

---

Date: 2026-07-26
Phase: 21 — Security, Performance and Quality
Task: TASK-120
Agent: QA/security agent / orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Scoped API/web security and governance controls, migration `20260726_0010`, security/performance/governance/browser tests, CI and validation scripts, release-readiness documentation/task/status/handoff, and narrow lazy-loading/cache/migration-head wiring.
Changed files: Added FastAPI request IDs, structured timing logs, security headers and per-actor/per-route rate limiting; EICAR scanning; same-origin browser mutation protection and web security headers; owner-only retention/LLM-consent policies and audited complete-project deletion; governance models/API/migration; dynamic editor loading; immutable preview caching; performance and backup/restore validators; security/governance/unit/live tests; release browser checks; CI performance gate; security, performance, backup, and release-review documentation; and canonical status updates.
Completed behavior: Server authorization continues to fail closed. Uploads are size/signature/archive/macro/encoding/malware bounded and signed. Optional provider consent and evidence validation remain mandatory. API/web responses carry secure headers; mutations reject cross-site origins; requests are rate limited and traceable without raw data logging. Owners can configure bounded retention and delete an entire project only with exact typed confirmation, leaving a non-content deletion audit. Editor-heavy routes are code-split, previews are bounded/cached, Parquet/queued exports remain intact, and deterministic insight performance has a measured budget. Backup restore, focus/landmark/mobile containment, reduced motion, protected-route, visual regression, and critical editor journeys are release gates.
Validation results: PASS — PostgreSQL healthy; Alembic `20260726_0010 (head)` with no drift; owner-only retention/deletion integration passed; backup restored into and removed exact temporary database `charto_restore_check`; 20,000-row insight benchmark completed in 0.047 seconds against a 3-second budget; 38 web suites / 82 tests; 84 complete Python tests; existing workspace/Brand/chart/presentation live suites; 21/21 Playwright responsive, visual, interaction, accessibility-smoke, security-header, and protected-route checks; Ruff format/lint; strict mypy across 76 Python source files; all package lint/typecheck/build tasks; optimized Next.js production build; valid 22-task plan; whitespace and protected-reference checks passed. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing.
Screenshots or output evidence: Existing approved snapshots remain unchanged under `apps/web/tests/visual/**/*-snapshots`; new release checks are in `apps/web/tests/visual/release-readiness.spec.ts`; security/performance/backup/release evidence is under `docs/production-readiness/**`.
Contract approval: APPROVED for completion of Phase 21. This is a code and local-release-readiness approval, not production deployment authorization.
Known risks: Production still requires TLS termination, managed unique secrets and encryption-key rotation, distributed rate limiting/log aggregation, an approved external malware scanner, encrypted off-host backup retention, staging smoke tests, domain/email configuration, and infrastructure monitoring. Those are Phase 22 deployment concerns.
Known unfinished work: Phase 22 staging and production deployment only. No Phase 22 files, infrastructure, public domains, staging/production secrets, or deployments were created.
Recommended next action: STOP. Under separate explicit authorization, execute only Phase 22 — Staging and Production Deployment. Begin from checkpoint `checkpoint/production-readiness-complete`, supply real infrastructure choices and secrets through managed deployment configuration, run staging smoke tests, then obtain launch approval.
Git checkpoint: Commit message `chore: complete production readiness`; tag `checkpoint/production-readiness-complete`.

---

Date: 2026-07-26
Phase: Post-Phase 21 visual fidelity correction — Hero and Brand Pack
Task: TASK-020 / TASK-030 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Landing hero component/styles/tests/snapshots; Brand Pack editor component/styles/tests; canonical task/status/handoff records.
Changed files: Rebuilt the landing hero chart composition from the protected reference behavior; added a palette-driven interactive Brand Pack wave canvas; expanded unit and Playwright regression coverage; refreshed the approved desktop/mobile landing baselines and added a hover-state baseline; updated TASK-020 and TASK-030 completion notes.
Completed behavior: The hero now preserves the source multi-layer pie, aurora/orbit motion, floating metrics, sheen, dancing mini-bars, radial lights, and 12 staggered color bubbles. Hovering or focusing the chart activates the color-bubble wave and moves the Charto switch knob from left to right with the source 700 ms emphasized timing and glow treatment. The Brand Pack now displays the source-inspired layered wavy palette stage; it redraws immediately from the six live Brand Pack colors, follows the pointer with eased ripple/bulge behavior, updates its primary/color metrics, and keeps a static attractive composition when reduced motion is requested.
Validation commands: `corepack pnpm --filter @charto/web typecheck`; `corepack pnpm --filter @charto/web lint`; `corepack pnpm --filter @charto/web test`; Playwright snapshot update followed by no-update comparison; complete `corepack pnpm check` with the repository `.venv/Scripts` on `PATH`; `git diff --check`; protected-reference diff/hash review.
Validation results: PASS — 38/38 web test files and 82/82 tests; all seven workspace package lint/typecheck/build tasks; four live web integration suites; 84/84 Python tests; 22/22 Playwright desktop/mobile/interaction/reduced-motion/security regressions; optimized Next.js production build; performance budgets; valid 22-task plan; no whitespace errors. Existing Starlette/httpx deprecation and sandbox-only pytest-cache warnings remain non-failing. Protected references have no diff and retain SHA-256 `02B81ECB790BB3A03D23E14614499E00AF4D28F62229618EB40D343E9F51FCE5` and `37645D878892DD98F49F0F0FB092F114F504E6494CC8A2C89C3ED2BAB791CC64`.
Screenshots or output evidence: `apps/web/tests/visual/landing.spec.ts-snapshots/landing-desktop-win32.png`; `apps/web/tests/visual/landing.spec.ts-snapshots/landing-mobile-win32.png`; `apps/web/tests/visual/landing.spec.ts-snapshots/landing-hero-hover-win32.png`; executable hover assertions in `apps/web/tests/visual/landing.spec.ts`; Brand Pack wave assertions in `apps/web/features/brand/components/brand-editor.test.tsx`.
Contract approval: APPROVED. The correction changes presentation only; it does not alter Brand Pack persistence, chart specifications, data contracts, authentication, or protected references.
Known risks: The Brand Pack page remains authentication/project/database gated as designed. Its wave canvas is covered by component behavior tests; the public hero has the direct browser visual baseline because it is available without seeded authenticated state.
Known unfinished work: None within this visual fidelity correction. Phase 22 deployment remains separately authorized and was not started.
Recommended next action: Manually inspect the landing hero at `/`, hover or keyboard-focus the chart to see the switch and emitted color wave, then open an authenticated project Brand Pack to move the pointer across the live palette waves. Do not start deployment without separate authorization.
Git checkpoint: Commit message `fix: restore reference motion and brand waves`; tag `checkpoint/reference-motion-fidelity-restored`.

---

Date: 2026-07-27
Phase: Post-Phase 21 local startup correction
Task: TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Next.js security-header configuration and tests; public app metadata asset; browser release-readiness regression; canonical task/status/handoff records.
Changed files: Added environment-aware CSP construction and focused security tests; added the Charto SVG application icon; extended the release browser gate to verify the production CSP excludes `unsafe-eval` and the generated icon route resolves; updated canonical status and handoff records.
Completed behavior: `next dev` now permits React/Turbopack's development-only stack reconstruction and HMR connections without weakening production. Development responses add `'unsafe-eval'` to `script-src` and `ws: wss:` to `connect-src`; production responses retain the prior strict directives and explicitly omit them. The app now publishes a generated `/icon.svg` metadata route based on the approved Charto mark, eliminating the browser's missing-favicon 404.
Validation commands: Live `next dev` on port 3101; HTTP CSP inspection; headless installed-Chrome console/page-error/HTTP trace; focused CSP unit test; forced shared-package declaration rebuild after clean pnpm bootstrap; complete `corepack pnpm check`; complete no-update Playwright comparison; `git diff --check`; protected-reference diff review.
Validation results: PASS — live development page returned 200 with the expected development CSP, HMR connected, branded icon loaded, and zero browser warnings/errors/page errors/failed responses. Production CSP regression confirms no `'unsafe-eval'`; icon route resolves. Full formatting, lint, strict TypeScript/Python typecheck, all seven workspace builds, 82/82 web tests, four live web integration suites, 84/84 backend tests, performance budgets, valid 22-task plan, optimized production build, and 22/22 browser regressions passed. Existing Starlette/httpx deprecation and sandbox-only pytest-cache warnings remain non-failing. `00_reference` has no diff.
Screenshots or output evidence: Executable CSP assertions in `apps/web/next-config-security.test.ts`; live production header/icon assertions in `apps/web/tests/visual/release-readiness.spec.ts`; branded metadata asset at `apps/web/app/icon.svg`.
Contract approval: APPROVED. Development-only CSP allowances are not emitted by the production build, and no authentication, API, database, chart, Brand Pack, or reference contract changed.
Known risks: Developers must restart an already-running `next dev` process after pulling this change because `next.config.ts` is loaded at server startup. Browser cache may retain the former error overlay until a hard refresh.
Known unfinished work: None within this startup correction. Phase 22 deployment remains separately authorized and was not started.
Recommended next action: Stop any old frontend process, run `corepack pnpm dev:web`, open the reported localhost URL, and hard-refresh once. The Next.js issue badge should be absent.
Git checkpoint: Commit message `fix: separate development CSP and add app icon`; tag `checkpoint/local-startup-errors-fixed`.

---

Date: 2026-07-27
Phase: Post-Phase 21 local portability and startup tooling
Task: TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Root transfer/run documentation and Windows launcher; canonical task/status/handoff records. Protected references and product feature code were read-only.
Changed files: Added `CHARTO_TRANSFER_GUIDE.html`; added `RUN_CHARTO.bat`; refreshed TASK-120 status notes; appended this handoff.
Completed behavior: The self-contained branded HTML guide explains the purpose and transfer status of every repository folder and important root file, identifies generated content responsible for the multi-gigabyte working copy, and gives exact new-PC prerequisites and startup instructions. The Windows launcher offers setup/start, safe portable-source ZIP creation, PostgreSQL backup, PostgreSQL stop, and guide access. Setup checks Node.js 24+, Corepack, Python 3.13, running Docker Desktop, dependencies, shared-package builds, PostgreSQL health, and migrations before opening the frontend and API docs. Packaging builds its manifest from tracked and non-ignored source files, so it excludes generated dependencies/caches, build outputs, uploads, `.env` secrets, and Git history without traversing protected cache directories.
Validation commands: `cmd /c "set CHARTO_NO_OPEN=1&& RUN_CHARTO.bat package .local\Charto_Designer_Portable_Test.zip"`; archive entry and exclusion assertions with `tar.exe -tf`; `cmd /c "RUN_CHARTO.bat exit"`; headless Chrome render of `CHARTO_TRANSFER_GUIDE.html`; Prettier check; `python scripts/validate_plan.py`; `git diff --check`; protected-reference diff review.
Validation results: PASS — the launcher produced a 12,905,888-byte portable ZIP containing 531 source files, including both application manifests, Docker configuration, guide, and launcher. Assertions confirmed no `node_modules`, `.next`, `.turbo`, `.venv`, `.pnpm-store`, `.git`, `.env`, `dist`, Python caches, pytest caches, or uploaded runtime data. Command-line exit passed; the guide rendered cleanly at 1440 px in installed Chrome. Temporary validation ZIP and screenshot were removed.
Contract approval: APPROVED. This follow-up adds local documentation and operational convenience only; it changes no product behavior, data contract, authentication logic, database migration, or protected reference.
Known risks: First-time startup still requires internet access to download dependencies plus locally installed Node.js 24+, Python 3.13, Git, and running Docker Desktop. The source ZIP intentionally excludes secrets, uploads, and Docker volume contents. A database backup may contain private user/project information and must be transferred securely.
Known unfinished work: None within portability/startup tooling. Phase 22 deployment remains separately authorized and was not started.
Recommended next action: Double-click `RUN_CHARTO.bat`, choose option 2, and copy the generated `Charto_Designer_Portable_Source.zip` to the other PC. If existing database records are required, also choose option 3 and securely copy `Charto_Designer_Database_Backup.sql`. On the destination, extract the ZIP, install the documented prerequisites, start Docker Desktop, and choose launcher option 1.
Git checkpoint: Commit message `docs: add portable transfer guide and launcher`; tag `checkpoint/portable-transfer-launcher`.

---

Date: 2026-07-27
Phase: Post-Phase 21 beginner product and technology documentation
Task: TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Root beginner/transfer guide and canonical task/status/handoff records. Application code, dependencies, infrastructure configuration, migrations, authentication behavior, and protected references were read-only.
Changed files: Expanded `CHARTO_TRANSFER_GUIDE.html`; refreshed TASK-120 status notes; appended this handoff.
Completed behavior: The existing transfer document is now a presentation-ready beginner handbook while retaining all prior run, transfer, folder, secret, backup, and launcher guidance. It adds a plain-English product journey, current capability/limitation matrix, modular-monolith architecture flow, actual engine/tool explanations, dedicated Supabase authentication/authorization and role guidance, Docker/container/volume explanation, localhost port map, deterministic-versus-optional-AI boundary, export behavior, a 60-second presentation script, recommended demonstration order, accurate claims and claims to avoid, and an 18-term technical glossary.
Validation commands: `corepack pnpm exec prettier --check CHARTO_TRANSFER_GUIDE.html`; duplicate-ID/headings inspection; installed-Chrome desktop render; Playwright installed-Chrome render at a true 390×1500 viewport with document-width assertion; `python scripts/validate_plan.py`; `git diff --check`; protected-reference diff review.
Validation results: PASS — Prettier accepted the guide; all 10 navigation targets are unique; desktop layout rendered cleanly; the real 390 px Playwright viewport reported `innerWidth=390`, `scrollWidth=390`, and `bodyWidth=390` with no horizontal overflow; temporary screenshots were removed; plan and whitespace checks passed; `00_reference` has no diff.
Contract approval: APPROVED. This follow-up changes explanatory documentation only and does not alter product behavior, credentials, data, authentication, Docker, dependencies, database structure, or protected reference assets.
Known risks: The handbook describes the repository state as of 27 July 2026. It must be refreshed when chart coverage, user invitations, administration, containerization, authentication configuration, or deployment status changes.
Known unfinished work: Real Supabase credentials and user accounts remain environment setup, shared-workspace invitations and a global administration UI are not implemented, only PostgreSQL is containerized, and Phase 22 public deployment remains separately authorized and unstarted.
Recommended next action: Open `CHARTO_TRANSFER_GUIDE.html`, use the 60-second script and demo order for the presentation, and keep the capability limits visible when answering questions. Configure a real Supabase project separately before demonstrating login.
Git checkpoint: Commit message `docs: expand beginner technology guide`; tag `checkpoint/beginner-technology-guide`.

---

Date: 2026-07-28
Phase: Post-Phase 21 beginner startup lesson
Task: TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: New root startup lesson and canonical task/status/handoff records. Application code, runtime configuration, dependencies, migrations, infrastructure definitions, and protected references were read-only.
Changed files: Added `HOW_TO_START_CHARTO.html`; refreshed TASK-120 status notes; appended this handoff.
Completed behavior: Added a self-contained beginner-focused Windows lesson centered on the supported Docker Desktop → `RUN_CHARTO.bat` → option 1 workflow. It explains one-time prerequisites, first-run downloads, normal daily startup, the Web/API/Docker windows, localhost ports, success indicators, safe shutdown without volume deletion, Supabase login as separate environment configuration, eight common error cases, and a technical manual fallback. Direct local links open the frontend and FastAPI documentation when the services are running.
Validation commands: `corepack pnpm exec prettier --check HOW_TO_START_CHARTO.html`; duplicate navigation-ID inspection; Playwright with installed Chrome at 1440×1800 and 390×1500; computed width and contrast assertions; `python scripts/validate_plan.py`; `git diff --check`; protected-reference diff review.
Validation results: PASS — formatting accepted; eight navigation IDs are unique; desktop and mobile layouts rendered cleanly; the true mobile viewport reported `innerWidth=390` and `scrollWidth=390`; the dark-panel step heading computed to white after contrast correction; temporary screenshots were removed; plan and whitespace validation passed; `00_reference` has no diff.
Contract approval: APPROVED. Documentation only; no startup script, application feature, database, authentication, Docker configuration, dependency, secret, or protected reference changed.
Known risks: The startup lesson assumes Windows, the existing root launcher, Node.js 24+, Python 3.13, Git, Docker Desktop, and internet access for first-time dependency installation. Real workspace login still requires separately managed Supabase configuration and user creation.
Known unfinished work: None for the local startup lesson. Supabase environment setup, multi-user administration, and Phase 22 public deployment remain separate work and were not started.
Recommended next action: Double-click `HOW_TO_START_CHARTO.html`, follow the three cards at the top, then keep the lesson open beside the app during the first launch.
Git checkpoint: Commit message `docs: add beginner startup lesson`; tag `checkpoint/beginner-startup-lesson`.

---

Date: 2026-07-28
Phase: Post-Phase 21 localhost development owner access
Task: TASK-020 / TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Web authentication session/proxy/environment/tests and dev binding; root environment example/Turborepo allowlist; authentication/startup documentation; canonical task/status/handoff records. Protected references, database migrations, business features, and managed Supabase behavior were read-only.
Changed files: Added the pure local-development auth boundary and tests; integrated it before Supabase in the server session and request proxy; validated the server-only flag; allowed only build/dev task forwarding; bound `next dev` to `127.0.0.1`; documented the identity and controls; updated the beginner HTML guides; refreshed TASK-020/TASK-120 and this handoff. The ignored local `.env` is enabled on this PC but is not committed.
Completed behavior: When `CHARTO_LOCAL_DEV_AUTH=1`, `NODE_ENV=development`, the configured app URL is loopback, and both request URL and Host are loopback, Charto supplies fixed identity `local-admin@charto.local` / UUID `00000000-0000-4000-8000-00000000a001` without a password. Opening `/login` redirects to `/workspace`, whose normal repository provisions the identity as owner of `My Co-Workspace`. Every other mode continues through the existing managed Supabase boundary. The dev server listens only on `127.0.0.1`, preventing LAN access.
Validation commands: Focused local-auth/proxy Vitest; web lint/typecheck/test/production build; PostgreSQL/Alembic head; live `next dev` with loopback/local login/workspace/spoofed-host/LAN probes; read-only owner/admin database query; complete `corepack pnpm check`; `git diff --check`; protected-reference diff review.
Validation results: PASS — 8/8 focused auth tests; 39/39 web suites and 88/88 web tests; 84/84 Python tests; all shared-package tests/lint/typecheck/build tasks; four live web integration suites; strict mypy/Ruff/ESLint/TypeScript; optimized Next.js production build; performance and plan gates. Live `/login` returned 307 to `/workspace`, local `/workspace` returned 200, spoofed non-loopback Host returned the managed-auth redirect, the LAN address was unreachable, and PostgreSQL confirmed `local-admin@charto.local` as workspace `owner` with no separate `template_admin` grant. The first quality-gate attempt exposed a missing test Host header and was corrected before the final complete pass. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing. `00_reference` has no diff.
Contract approval: APPROVED for localhost development only. Normal Supabase authentication/recovery is unchanged; production and non-loopback behavior fail closed; no browser-visible flag, shared password, service-role key, migration, or universal administrator backdoor was added.
Known risks: The local identity owns normal user-facing workspace features but is not the separate PowerPoint template-import administrator. Any process on the same PC can access a localhost application while the bypass is enabled. Disable the flag and restart before testing real authentication, sharing the PC, or preparing staging/production.
Known unfinished work: A global administration console and shared-workspace user invitations remain unimplemented. Real user accounts still require Supabase. Phase 22 deployment remains separately authorized and unstarted.
Recommended next action: Double-click `RUN_CHARTO.bat`, choose option 1, then open `http://localhost:3000/workspace`; no username or password entry is required. To restore real login, set `CHARTO_LOCAL_DEV_AUTH=0`, configure Supabase, and restart the frontend.
Git checkpoint: Commit message `feat: add localhost development owner`; tag `checkpoint/localhost-development-owner`.

---

Date: 2026-07-28
Phase: Post-Phase 21 credentialed localhost owner access
Task: TASK-020 / TASK-120 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Web authentication action/session/proxy/environment/tests; root environment example and Turborepo environment allowlist; ignored local environment/credential files; authentication/startup documentation; canonical task/status/handoff records. Protected references, database migrations, unrelated product features, and managed Supabase behavior were read-only.
Changed files: Replaced the fixed passwordless localhost identity with a configuration-backed credential verifier and signed session boundary; integrated local login, session reads, request protection, password-recovery guidance, and logout; added focused tests; documented the security model and private credential location; refreshed both beginner HTML guides; updated TASK-020/TASK-120 and this handoff. The generated `.env` hashes/signing secret and `.local/LOCAL_ADMIN_CREDENTIALS.txt` plaintext list are ignored and were not committed.
Completed behavior: Five unique `local-admin-N@charto.local` accounts now use the existing login form. Each password is stored only as a unique-salt PBKDF2-SHA256 hash with 210,000 iterations. Successful login issues an HMAC-SHA256 signed, HttpOnly, SameSite=Lax session that expires after eight hours; tampering, expiration, user removal, a wrong password, malformed configuration, production mode, and non-loopback hosts fail closed. Each identity provisions a distinct personal `My Co-Workspace` with application role `owner` and does not receive the separate `template_admins` grant. Disabling the local flag restores the unchanged Supabase path.
Validation commands: Focused local-auth/proxy Vitest with and without inherited local environment; web lint/typecheck; Docker PostgreSQL health; Alembic upgrade/current database connection; live localhost Next.js server; Playwright/installed-Chrome wrong-password and all-five-account login checks; read-only PostgreSQL membership query; complete `corepack pnpm check`; root-guide Prettier check; `git diff --check`; tracked-secret scan; protected-reference diff review.
Validation results: PASS — 9/9 focused security tests; all five accounts reached `/workspace` in separate browser contexts with HttpOnly/Lax cookies; a wrong password displayed the generic rejection; PostgreSQL returned five distinct owner memberships; 39/39 web suites and 89/89 web tests; all four web integration suites; 84/84 Python tests; all package lint/typecheck/build tasks; optimized Next.js production build; performance and plan gates. The first full gate exposed inherited placeholder Supabase variables in two proxy-test assertions; test configuration was isolated and the complete gate then passed. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing. `00_reference` has no diff.
Contract approval: APPROVED for localhost development only. This is not a production administrator system. No plaintext password, signing secret, service key, `.env`, private credential list, schema change, migration, or protected reference is included in Git.
Known risks: Anyone who can read `.local/LOCAL_ADMIN_CREDENTIALS.txt` on this Windows account can use these local accounts while the app is running. The five owners have separate workspaces because shared-workspace invitations and global administration are not implemented. For public or LAN deployment, set `CHARTO_LOCAL_DEV_AUTH=0`, remove private local credentials, and use Supabase Auth with one account per person.
Known unfinished work: A global administration console, account invitation UI, Supabase tenant setup, and Phase 22 public deployment remain separate authorized work and were not started.
Recommended next action: Double-click `RUN_CHARTO.bat`, choose option 1, open `http://localhost:3000/login`, and use a private account pair from `.local/LOCAL_ADMIN_CREDENTIALS.txt`. Keep that file private and use Supabase for any non-local audience.
Git checkpoint: Commit message `feat: secure localhost access with five owners`; tag `checkpoint/credentialed-local-owners`.

---

Date: 2026-07-28
Phase: Post-Phase 5/7 Brand Pack and pasted-data usability correction
Task: TASK-030 / TASK-050 follow-up
Agent: Orchestrator
Status: DONE
Branch or worktree: `phase-19-21-production-readiness`
Allowed paths: Existing Brand Pack action/editor/styles/tests and documentation; existing Data Setup paste component/styles/tests and documentation; canonical task/status/handoff records. Protected references, migrations, backend parsing/cleansing, unrelated product features, and later-phase scope were read-only.
Changed files: Removed client initial state from the Brand Pack Server Action module; added synchronized visual-picker/direct-HEX palette controls and tests; replaced the raw paste textarea presentation with a responsive spreadsheet workspace and live display-only grid; extended relevant documentation; refreshed TASK-030/TASK-050 and this handoff.
Completed behavior: Brand Pack save no longer violates the Next.js rule that a `"use server"` module may export only async functions. Each of six palette slots now accepts an exact six-digit code such as `#454565`, normalizes digits entered without `#`, validates incomplete/invalid values before submit, and updates wave/chart previews immediately. Copy/Paste now renders professional workbook chrome, a named sheet, live dimensions, column letters, row numbers, detected-header emphasis, bounded cells, empty guidance, internal horizontal scrolling, and desktop/mobile layouts. The original pasted string remains unchanged and server inspection remains authoritative.
Root cause: `apps/web/features/brand/actions.ts` exported the object `INITIAL_SAVE_BRAND_PACK_STATE` from a `"use server"` file. Next.js 16 rejected the module at runtime with `A "use server" file can only export async functions, found object`, which activated the Brand Pack route error boundary. The initial state now belongs to the client editor and the action module exports only the async action plus erased TypeScript types.
Validation commands: Focused Brand Editor/Data Setup Vitest; web lint/typecheck; live Next.js local login; Playwright/installed-Chrome Brand Pack save/reload and desktop/mobile Brand/Data checks; read-only PostgreSQL Brand Pack query; complete `corepack pnpm check`; Prettier; `git diff --check`; protected-reference diff review.
Validation results: PASS — 7/7 focused component tests; 39/39 web suites and 90/90 web tests; all four live web integration suites; 84/84 Python tests; all package lint/typecheck/build tasks; optimized Next.js production build; performance and plan gates. Live project `Zein` saved and reopened Brand Pack version 1, and PostgreSQL confirmed primary palette value `#454565`. Desktop 1440 px and mobile 390 px checks confirmed readable HEX fields, visible spreadsheet dimensions/data, no page-level horizontal overflow, and no browser errors. Existing Starlette/httpx and sandbox pytest-cache warnings remain non-failing. `00_reference` has no diff.
Contract approval: APPROVED. Paste preview splitting is presentation-only, bounded to 20 rows/12 columns, and cannot alter upload bytes, cleansing, normalized datasets, or server inspection contracts. No schema, migration, dependency, protected reference, or authentication change was made.
Known risks: The display-only paste grid intentionally provides a quick visual representation of tabs/commas rather than an authoritative quoted-CSV parser; the approved server inspector still determines actual structure. The live validation created Brand Pack version 1 for the user's existing `Zein` project with primary color `#454565`.
Known unfinished work: None for the three reported issues. Global administration, invitations, Supabase tenant setup, and Phase 22 deployment remain separate work.
Recommended next action: Reopen project `Zein`, enter any six-digit HEX codes in the Brand Pack palette, save another immutable version if desired, then open Add Data → Copy and Paste and paste an Excel range to review the spreadsheet grid before secure inspection.
Git checkpoint: Commit message `fix: repair brand save and polish data paste`; tag `checkpoint/brand-save-data-grid-fix`.
