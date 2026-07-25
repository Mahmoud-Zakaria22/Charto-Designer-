#!/usr/bin/env python3
"""Update tasks.json and regenerate PLAN_STATUS.md.

Usage:
  python scripts/update_plan.py --task TASK-000 --status IN_PROGRESS --notes "Scaffold started"
  python scripts/update_plan.py --task TASK-000 --status DONE --notes "All foundation checks pass"
"""
from __future__ import annotations

import argparse
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TASKS_PATH = ROOT / "13_status" / "tasks.json"
STATUS_PATH = ROOT / "13_status" / "PLAN_STATUS.md"
VALID = {"NOT_STARTED", "IN_PROGRESS", "BLOCKED", "IN_REVIEW", "DONE"}

def load_tasks() -> list[dict]:
    return json.loads(TASKS_PATH.read_text(encoding="utf-8"))

def save_tasks(tasks: list[dict]) -> None:
    TASKS_PATH.write_text(json.dumps(tasks, indent=2), encoding="utf-8")

def render(tasks: list[dict]) -> str:
    counts = Counter(t["status"] for t in tasks)
    active = next((t for t in tasks if t["status"] == "IN_PROGRESS"), None)
    next_task = next((t for t in tasks if t["status"] == "NOT_STARTED"), None)
    last_done = next((t for t in reversed(tasks) if t["status"] == "DONE"), None)
    lines = [
        "# Plan Status",
        "",
        "> This file is generated from `13_status/tasks.json`. Use `python scripts/update_plan.py` instead of editing task rows manually.",
        "",
        "## Overall",
        "",
        f"- Total tasks: {len(tasks)}",
        f"- Not started: {counts['NOT_STARTED']}",
        f"- In progress: {counts['IN_PROGRESS']}",
        f"- Blocked: {counts['BLOCKED']}",
        f"- In review: {counts['IN_REVIEW']}",
        f"- Done: {counts['DONE']}",
        "",
        "## Tasks",
        "",
        "| Task | Title | Owner | Status | Updated | Notes |",
        "|---|---|---|---|---|---|",
    ]
    for t in tasks:
        notes = str(t.get("notes", "")).replace("|", "\\|") or "-"
        updated = t.get("updated") or "-"
        lines.append(f"| {t['id']} | {t['title']} | {t['owner']} | {t['status']} | {updated} | {notes} |")
    lines += [
        "",
        "## Current checkpoint",
        "",
        f"- Last completed task: {last_done['id'] if last_done else 'none'}",
        f"- Active task: {active['id'] if active else (next_task['id'] if next_task else 'none')}",
        f"- Exact next action: {'Continue ' + active['id'] if active else ('Start ' + next_task['id'] if next_task else 'Review release readiness')}",
        f"- Resume prompt: Read AGENTS.md, the active task file, this status file, and the latest handoff; inspect Git before editing.",
        "",
    ]
    return "\n".join(lines)

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", required=True)
    parser.add_argument("--status", required=True, choices=sorted(VALID))
    parser.add_argument("--notes", default="")
    args = parser.parse_args()

    tasks = load_tasks()
    target = next((t for t in tasks if t["id"] == args.task), None)
    if not target:
        raise SystemExit(f"Unknown task: {args.task}")

    target["status"] = args.status
    target["updated"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    target["notes"] = args.notes
    save_tasks(tasks)
    STATUS_PATH.write_text(render(tasks), encoding="utf-8")
    print(f"Updated {args.task} -> {args.status}")
    print(f"Regenerated {STATUS_PATH.relative_to(ROOT)}")

if __name__ == "__main__":
    main()
