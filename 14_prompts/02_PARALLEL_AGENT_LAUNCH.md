# Parallel Agent Launch Prompt

Act as the orchestrator.

Read the task ownership matrix and current status. Spawn agents only for tasks whose dependencies are complete.

For each agent provide:

- one task ID;
- one outcome;
- exact allowed paths;
- forbidden shared files;
- contracts to consume;
- acceptance criteria;
- tests to run;
- required handoff.

Use separate branches or worktrees. Never allow two agents to edit the same feature folder. Agents must not edit `PLAN_STATUS.md` directly; they must use `scripts/update_plan.py`.

Wait for all handoffs. Review contract changes, validation, and conflicts. Propose integration order. Do not merge automatically.
