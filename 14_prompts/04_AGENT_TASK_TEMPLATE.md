# Agent Task Template

You are the **[AGENT ROLE]**.

Task: **[TASK ID]**

Read first:

- `AGENTS.md`
- `13_status/PLAN_STATUS.md`
- `[TASK FILE]`
- `[RELEVANT CONTRACTS]`

Allowed paths:

- `[PATHS]`

Forbidden paths:

- root shared files;
- other active feature folders;
- read-only reference files.

Before editing, restate scope and acceptance criteria.

At completion:

1. run required tests;
2. update status using `python scripts/update_plan.py --task [TASK ID] --status IN_REVIEW --notes "[SUMMARY]"`;
3. append a handoff;
4. provide changed files, validation results, risks, and next action.
