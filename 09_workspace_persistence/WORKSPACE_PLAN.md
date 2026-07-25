# My Co-Workspace Plan

## Purpose

The workspace is not just a file list. It preserves the user's exact project state.

## Saveable resources

- Brand Packs;
- uploads;
- dataset versions;
- cleaning approvals;
- chart specifications;
- chart versions;
- saved chart collection;
- dashboard layout;
- presentation documents;
- insight versions;
- export history;
- editor resume state.

## Required behavior

- autosave with debounce;
- explicit save checkpoint;
- optimistic UI with conflict handling;
- last opened location;
- recent projects;
- project duplication;
- archive and restore;
- search and filters;
- activity log;
- recoverable versions.

## Resume state

```json
{
  "route": "/projects/123/charts/editor/456",
  "selectedPanel": "style",
  "zoom": 0.82,
  "selectedElementId": "chart-title",
  "updatedAt": "ISO timestamp"
}
```
