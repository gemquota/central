from __future__ import annotations
import json, uuid
from pathlib import Path
from .store import save_task, load_task, event, now
from .tools import run

def init_workspace(path: Path) -> Path:
    path = path.resolve()
    path.mkdir(parents=True, exist_ok=True)
    (path / ".ade").mkdir(exist_ok=True)
    if not (path / ".ade" / "workspace.json").exists():
        (path / ".ade" / "workspace.json").write_text(json.dumps({
            "schema_version": 1, "workspace": str(path), "created_at": now()
        }, indent=2) + "\n")
    return path

def start_task(workspace: Path, task_file: Path) -> dict:
    workspace = init_workspace(workspace)
    spec = json.loads(task_file.read_text(encoding="utf-8"))
    if not spec.get("objective") or not spec.get("acceptance_criteria"):
        raise ValueError("Task requires objective and acceptance_criteria")
    baseline = run(["git", "status", "--short"], workspace, approved=True)
    task = {"schema_version": 1, "id": str(uuid.uuid4()), "objective": spec["objective"],
            "acceptance_criteria": spec["acceptance_criteria"], "verification_commands": spec.get("verification_commands", []),
            "status": "planned", "created_at": now(), "updated_at": now(), "steps": [], "evidence": [], "baseline_git_status": baseline}
    save_task(workspace, task)
    event(workspace, "task_created", task["objective"], task_id=task["id"], baseline=baseline)
    return task

def execute(workspace: Path, command: list[str], approved: bool = False, timeout: int = 60) -> dict:
    workspace = workspace.resolve()
    task = load_task(workspace)
    result = run(command, workspace, timeout=timeout, approved=approved)
    task["steps"].append(result)
    artifact_dir = workspace / ".ade" / "artifacts"
    artifact_dir.mkdir(parents=True, exist_ok=True)
    artifact_file = artifact_dir / f"step-{len(task['steps']):04d}.json"
    artifact_file.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    result["artifact"] = str(artifact_file.relative_to(workspace))
    task["updated_at"] = now()
    if result["status"] == "completed":
        task["status"] = "in_progress"
    elif result["status"] == "approval_required":
        task["status"] = "waiting_approval"
    elif result["status"] in {"failed", "timeout"}:
        task["status"] = "failed"
    save_task(workspace, task)
    event(workspace, "tool_result", result["status"], task_id=task["id"], result=result)
    return result

def verify(workspace: Path, approve: bool = True) -> dict:
    workspace = workspace.resolve()
    task = load_task(workspace)
    checks = []
    for cmd in task.get("verification_commands", []):
        result = run(cmd, workspace, timeout=120, approved=approve)
        checks.append(result)
        event(workspace, "verification", result["status"], task_id=task["id"], result=result)
    ok = bool(checks) and all(c.get("status") == "completed" and c.get("exit_code") == 0 for c in checks)
    task["verification"] = {"status": "passed" if ok else "failed_or_incomplete", "checks": checks, "verified_at": now()}
    task["status"] = "verified" if ok else "verification_failed"
    task["updated_at"] = now()
    task["evidence"] = checks
    save_task(workspace, task)
    return task["verification"]


def apply_plan(workspace: Path, approved: bool = False) -> dict:
    """Execute plan commands sequentially only after explicit whole-plan approval."""
    workspace = workspace.resolve()
    plan_path = workspace / ".ade" / "plan.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    task = load_task(workspace)
    if plan.get("task_id") != task.get("id"):
        raise ValueError("Plan does not belong to the current task")
    if not approved:
        return {"status": "approval_required", "step_count": len(plan["steps"]), "summary": plan["summary"]}
    results = []
    for index, step in enumerate(plan["steps"], 1):
        result = execute(workspace, step["command"], approved=True)
        result["plan_step"] = index
        result["description"] = step["description"]
        results.append(result)
        event(workspace, "plan_step", step["description"], task_id=task["id"], index=index, result=result)
        if result["status"] != "completed":
            break
    plan["execution"] = {"started_at": now(), "results": results,
                         "status": "completed" if len(results)==len(plan["steps"]) and all(r["status"]=="completed" for r in results) else "stopped"}
    plan_path.write_text(json.dumps(plan, indent=2) + "\\n", encoding="utf-8")
    diff = run(["git", "diff"], workspace, timeout=30)
    plan["execution"]["diff"] = diff
    plan_path.write_text(json.dumps(plan, indent=2) + "\\n", encoding="utf-8")
    return plan["execution"]
