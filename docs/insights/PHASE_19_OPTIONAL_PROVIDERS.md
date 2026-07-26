# Phase 19 — Optional API and Local LLM Providers

The deterministic Phase 18 result remains the source of truth. Optional
providers may rewrite presentation copy, but they cannot create or replace
numerical evidence.

## Modes

- `disabled`: default; no network request and charts remain fully functional;
- `remote`: server-configured HTTPS chat-completion endpoint with a server-only
  API key;
- `local`: server-configured local endpoint using the same structured contract.

The client chooses only a mode and records consent. Provider endpoints, models,
credentials, retry limits, and timeouts remain server controlled.

## Privacy and validation

The prompt contains at most 24 deterministic facts: stable ID, type, title,
numeric value, and calculation. It never contains raw upload rows, category
labels, sheet contents, or file bytes. Every response must be valid structured
JSON. Each claimed value must match its source deterministic value within a
strict floating-point tolerance. Unknown IDs, duplicates, invalid JSON, changed
numbers, timeouts, and unavailable providers fail closed.

The response records provider, model, attempt count, prompt SHA-256, status, and
error code. It does not retain credentials or raw provider responses.

## Credential handling

Provider API keys are loaded into `SecretStr` values and are never accepted from
the browser. The configuration vault uses authenticated Fernet encryption
before a credential crosses a persistence boundary. Production rejects local
development secrets through the central environment validator.

## Fallback

Remote can fall back to local. Any provider can fall back to the unchanged
deterministic result. Retry count and timeout are bounded. Provider failure is a
copy-enhancement failure, never a chart or deterministic-insight failure.

## Review UX

The review surface displays the privacy warning and current mode, requires
per-regeneration consent, and allows regenerate, edit, and approve actions.
Deterministic evidence is displayed separately and is not mutable.
