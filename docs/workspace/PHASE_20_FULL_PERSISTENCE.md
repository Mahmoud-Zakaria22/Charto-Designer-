# Phase 20 — Full Workspace Persistence

## State boundary

Feature-owned records remain authoritative and immutable where already defined.
The workspace state is a versioned recovery envelope containing their exact
identifiers plus the user's current application location:

- Brand Pack version;
- upload, normalized dataset, and cleansing-run IDs;
- chart versions and dashboards;
- presentation versions;
- edited/hidden/approved insight presentation preferences;
- export jobs;
- selected route and panel;
- zoom and selected element.

No spreadsheet rows, export bytes, provider credentials, or copied chart
specifications are duplicated into this envelope.

## Save behavior

Autosave is debounced in the client and sends a unique mutation ID plus the
expected server revision. Repeating the same mutation is idempotent. A stale
revision receives a conflict instead of silently overwriting newer work.
Explicit checkpoints use the same state contract and append an immutable,
labelled snapshot. Every autosave and checkpoint creates an activity event.

The status component visibly reports saving, saved, and failed states. Failed
saves retain the exact mutation payload for retry.

## Resume and duplication

The protected project route reads the authorized saved location after
authentication and resumes only a route inside that same project. The current
revision, panel, zoom, and selected element are returned with the state.

Project duplication copies the complete recovery envelope transactionally when
one exists and records the source project in the destination activity history.
The envelope reuses immutable version identifiers; it does not mutate or
replace their feature-owned records.

## Authorization and limits

Owners and editors can autosave, checkpoint, and duplicate. Viewers can resume
and read activity. Outsiders receive the same not-found response as absent
state. Routes must be relative, state arrays are bounded, request bodies are
limited by the Next.js trusted proxy, history is capped at 100 events per
request, and checkpoints cannot be updated.

## Recovery contract

`GET /v1/projects/{projectId}/workspace-state` is the full resume boundary.
`PUT` autosaves or checkpoints, `/duplicate` copies a state to an already
authorized destination project, and `/activity` returns recent recovery
history. The browser never receives the internal service credential.
