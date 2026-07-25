# Security Plan

## Authentication and authorization

- server-side project ownership checks;
- workspace role checks;
- short-lived sessions/tokens;
- CSRF protection where applicable;
- no authorization based only on hidden UI.

## File security

- extension, MIME, and signature checks;
- maximum sizes;
- isolated object storage;
- signed expiring URLs;
- formula execution disabled;
- macro-enabled files rejected initially;
- zip-bomb protection;
- virus/malware scanning when public launch requires it;
- safe filename handling.

## Data privacy

- configurable retention;
- deletion workflow;
- encrypted transport;
- encrypted storage;
- no workbook content in application logs;
- LLM consent and provider disclosure;
- local LLM option.

## API protection

- rate limiting;
- payload limits;
- schema validation;
- request IDs;
- safe error messages;
- audit events.
