# Deployment Plan

## Environments

- local;
- preview per pull request;
- staging;
- production.

## Services

- Next.js web app;
- FastAPI service;
- PostgreSQL;
- object storage;
- Redis/job worker later;
- monitoring;
- error tracking.

## CI gates

- formatting;
- lint;
- TypeScript;
- Python type checks;
- unit tests;
- integration tests;
- build;
- migration safety;
- dependency/security scan;
- end-to-end smoke test.

## Release process

1. merge approved task;
2. deploy preview;
3. run smoke tests;
4. deploy staging;
5. run data/export regression suite;
6. approve production;
7. monitor errors and job latency;
8. record release checkpoint.

## Backup requirements

- daily database backup;
- object-storage versioning;
- periodic restore test;
- documented recovery time and recovery point targets.
