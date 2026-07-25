# Local Development

## Prerequisites

- Node.js 24 or newer with Corepack
- Python 3.13
- Docker with Docker Compose
- Git

The repository pins pnpm 11.17.0 through the root `packageManager` field.

## First-time setup

From the repository root:

```powershell
Copy-Item .env.example .env
corepack pnpm install --frozen-lockfile
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e "./services/python-api[dev]"
```

On macOS or Linux, activate the virtual environment with
`source .venv/bin/activate` before running Python-backed package scripts.

## Start local dependencies

Start PostgreSQL with one command:

```powershell
corepack pnpm services:up
```

The Compose health check waits for PostgreSQL to accept connections. Validate
the application connection independently:

```powershell
.\.venv\Scripts\Activate.ps1
corepack pnpm db:check
```

Stop the service without deleting its named data volume:

```powershell
corepack pnpm services:down
```

## Run the applications

With the virtual environment active:

```powershell
corepack pnpm dev
```

- Web: `http://localhost:3000`
- Web health: `http://localhost:3000/api/health`
- API liveness: `http://localhost:8000/health/live`
- API readiness: `http://localhost:8000/health/ready`

Liveness confirms that the API process is running. Readiness additionally
checks PostgreSQL and returns HTTP 503 while the database is unavailable.

## Validate the foundation

With PostgreSQL running and the Python virtual environment active:

```powershell
corepack pnpm db:check
corepack pnpm check
```

The check command verifies formatting, lint rules, TypeScript and Python
types, unit tests, production builds, and execution-plan consistency.

## Scope

The initial pages and modules are health-bearing scaffolds. Product styling,
authentication, data processing, chart behavior, persistence, and export
logic belong to later phases.
