#!/usr/bin/env python3
"""Validate that the planning package has the required files and valid task statuses."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
required = [
    "README.md",
    "AGENTS.md",
    "PLANS.md",
    "00_reference/inspiration.html",
    "01_product/PRODUCT_REQUIREMENTS.md",
    "02_architecture/SYSTEM_ARCHITECTURE.md",
    "03_frontend/FRONTEND_PLAN.md",
    "04_backend/BACKEND_PLAN.md",
    "05_data_setup/DATA_PIPELINE_PLAN.md",
    "06_chart_engine/CHART_ENGINE_PLAN.md",
    "07_templates_export/TEMPLATE_ENGINE_PLAN.md",
    "08_insights_ai/INSIGHT_ENGINE_PLAN.md",
    "09_workspace_persistence/WORKSPACE_PLAN.md",
    "12_agent_tasks/TASK_OWNERSHIP_MATRIX.md",
    "13_status/PLAN_STATUS.md",
    "13_status/tasks.json",
]
missing = [p for p in required if not (ROOT / p).exists()]
tasks = json.loads((ROOT / "13_status/tasks.json").read_text(encoding="utf-8"))
valid = {"NOT_STARTED", "IN_PROGRESS", "BLOCKED", "IN_REVIEW", "DONE"}
bad = [t for t in tasks if t.get("status") not in valid]
if missing or bad:
    if missing:
        print("Missing:", *missing, sep="\n- ")
    if bad:
        print("Invalid tasks:", bad)
    sys.exit(1)
print(f"Plan package valid: {len(required)} required files, {len(tasks)} tasks.")
