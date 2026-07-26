# TASK-025 — Projects and My Co-Workspace

**Owner:** Auth/workspace agent
**Dependencies:** TASK-020
**Allowed paths:** Workspace/project application routes and feature modules,
workspace/project database models and migration, narrowly required
authorization integration, workspace tests/docs, dependency/status/checkpoint
files owned by the orchestrator
**Status:** DONE

## Outcome

Authenticated users have a persistent, authorized workspace where they can
create, organize, reopen, duplicate, archive, and restore projects.

## Work

- create workspace, membership, project-folder, and project database models;
- provision one personal workspace for an authenticated user;
- create, rename, duplicate, archive, and restore projects;
- create project folders and filter projects by folder;
- add recent-project ordering, search, and status filters;
- enforce workspace membership on every project query and mutation;
- update `last_opened_at` when a project resume route is opened;
- provide responsive workspace and project-resume screens.

## Acceptance criteria

- users can access only projects in an authorized workspace;
- projects persist in PostgreSQL across logout;
- recent projects are ordered by `last_opened_at`;
- archived projects can be restored;
- project routes resume and update last-opened state;
- cross-user authorization tests pass.
