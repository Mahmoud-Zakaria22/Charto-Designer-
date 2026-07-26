# Phase 4 Workspace Authorization

## Enforcement rule

Every project read and mutation is authorized on the server through
`workspace_memberships`. UI visibility is never treated as authorization.
Verified Supabase claims supply the application user UUID; clients cannot
submit a different owner ID in a project form.

## Query behavior

- Listing joins projects and folders through the caller's workspace
  membership.
- Folder and project creation require owner or editor membership.
- Rename, duplicate, archive, and restore include membership checks in the
  mutation statement.
- Project resume updates and returns a project only when the caller is a
  workspace member and the project is active.
- Missing and cross-user project IDs both produce the same not-found result,
  avoiding resource-existence disclosure.
- All values are parameterized. Dynamic status, sort, and filter behavior is
  selected from validated fixed options.

Phase 4 provisions only owner memberships through the personal workspace flow.
The editor and viewer values reserve the schema contract for a separately
approved collaboration phase; no invitation or multi-user UI is implemented.

## Cross-user gate

The live PostgreSQL integration suite creates isolated owner and outsider
identities, then verifies that the outsider cannot:

- open the owner's project;
- rename it;
- archive it;
- duplicate it.

The suite also verifies persistence through a new repository instance,
last-opened ordering, folder/search filters, archive, and restore. Test
identities use random UUIDs and are removed through their cascading
`app_users` records after the run.

CI applies Alembic migrations before the root quality gate, and the root test
command includes this live authorization suite.
