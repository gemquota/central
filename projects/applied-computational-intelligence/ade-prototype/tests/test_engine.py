import json
from pathlib import Path
from ade.engine import init_workspace, start_task, execute, verify
from ade.store import load_task

def test_task_persistence(tmp_path):
    w = init_workspace(tmp_path/"ws")
    task_file = tmp_path/"task.json"
    task_file.write_text(json.dumps({"objective":"inspect","acceptance_criteria":["works"]}))
    task = start_task(w, task_file)
    assert task["status"] == "planned"
    assert load_task(w)["id"] == task["id"]

def test_read_execution(tmp_path):
    w = init_workspace(tmp_path/"ws")
    task_file = tmp_path/"task.json"
    task_file.write_text(json.dumps({"objective":"inspect","acceptance_criteria":["works"]}))
    start_task(w, task_file)
    result = execute(w, ["pwd"])
    assert result["status"] == "completed"

def test_verification_runs(tmp_path):
    w = init_workspace(tmp_path/"ws")
    task_file = tmp_path/"task.json"
    task_file.write_text(json.dumps({"objective":"test","acceptance_criteria":["ok"],"verification_commands":[["python","-c","print(1)"]]}))
    start_task(w, task_file)
    v = verify(w, approve=True)
    assert v["status"] == "passed"


def test_execution_artifact_is_saved(tmp_path):
    w = init_workspace(tmp_path/"ws")
    task_file = tmp_path/"task.json"
    task_file.write_text(json.dumps({"objective":"inspect","acceptance_criteria":["works"]}))
    start_task(w, task_file)
    result = execute(w, ["pwd"])
    artifact = w / ".ade" / "artifacts" / "step-0001.json"
    assert artifact.exists()
    assert json.loads(artifact.read_text())["status"] == "completed"


def test_apply_plan_requires_approval(tmp_path):
    from ade.engine import apply_plan
    w = init_workspace(tmp_path/"ws")
    task_file = tmp_path/"task.json"
    task_file.write_text(json.dumps({"objective":"inspect","acceptance_criteria":["works"]}))
    task = start_task(w, task_file)
    (w/".ade"/"plan.json").write_text(json.dumps({"task_id":task["id"],"summary":"Inspect","steps":[{"description":"Print cwd","rationale":"Smoke test","command":["pwd"]}]}))
    denied = apply_plan(w, approved=False)
    assert denied["status"] == "approval_required"
    approved = apply_plan(w, approved=True)
    assert approved["status"] == "completed"
    assert approved["results"][0]["status"] == "completed"
