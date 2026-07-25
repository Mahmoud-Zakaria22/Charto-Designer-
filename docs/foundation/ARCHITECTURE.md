# Foundation Architecture

Phase 1 establishes a modular-monolith repository without implementing
product behavior.

## Runtime boundaries

- `apps/web` is the Next.js browser and server-rendering boundary.
- `services/python-api` is the FastAPI boundary for later data, chart,
  insight, and export workloads.
- PostgreSQL is the required local and CI database.
- Shared TypeScript packages expose deliberately empty ownership boundaries
  until their assigned phases define contracts and behavior.

## Package boundaries

- `packages/design-system`: visual tokens and components in Phase 2.
- `packages/contracts`: shared application contracts in Phase 9.
- `packages/chart-core`: engine-independent chart behavior in Phase 9.
- `packages/template-core`: presentation template concepts in Phase 15.
- `packages/editor-state`: editor state primitives in later editor phases.
- `packages/test-fixtures`: reusable deterministic fixtures.

The Python package mirrors the planned backend responsibilities with empty
module boundaries. Business algorithms are intentionally absent.

## Configuration and health

Browser-safe environment variables are validated with Zod. Server settings
and the PostgreSQL URL are validated with Pydantic Settings. The API exposes
separate liveness and database-backed readiness endpoints so deployment
systems can distinguish process health from dependency health.

## Quality gate

The root `check` command runs formatting, linting, strict type checks, unit
tests, production builds, and plan validation. CI adds a real PostgreSQL 17
service, validates the Compose definition, and tests the database connection
before running the same quality gate.
