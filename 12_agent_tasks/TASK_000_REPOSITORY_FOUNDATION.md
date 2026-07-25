# TASK-000 — Repository Foundation

**Owner:** Orchestrator  
**Dependencies:** none  
**Allowed paths:** root configuration, initial app/service/package scaffolds  
**Status:** NOT_STARTED

## Outcome

A clean checkout installs, validates, builds, and runs the empty web and Python services.

## Work

- initialize Git;
- create pnpm workspace;
- scaffold Next.js TypeScript app;
- scaffold FastAPI service;
- create shared package folders;
- configure environment validation;
- configure lint/format/type/test commands;
- configure Docker development services;
- add CI;
- add status updater.

## Acceptance criteria

- one command starts local dependencies;
- web app runs;
- Python health endpoint runs;
- PostgreSQL connection test passes;
- formatting, lint, types, and tests pass;
- no feature implementation yet.
