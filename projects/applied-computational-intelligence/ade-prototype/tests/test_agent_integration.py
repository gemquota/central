import json
import subprocess
import pytest
from pathlib import Path

from ade.agent import run_loop
from ade.engine import init_workspace
from ade.store import save_task


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True)


def make_task_repo(path: Path):
    path.mkdir()
    git(path, "init")
    git(path, "config", "user.email", "ade-test@example.com")
    git(path, "config", "user.name", "ADE Integration Test")
    (path / ".gitignore").write_text(".ade/\n.pytest_cache/\n__pycache__/\n*.pyc\n", encoding="utf-8")
    (path / "maths.py").write_text("def add(a, b):\n    return a - b\n", encoding="utf-8")
    (path / "test_maths.py").write_text(
        "from maths import add\n\ndef test_add():\n    assert add(2, 3) == 5\n",
        encoding="utf-8",
    )
    git(path, "add", ".")
    git(path, "commit", "-m", "Create intentionally broken project")
    return path


def test_agent_repairs_project_in_isolated_worktree(tmp_path, monkeypatch):
    workspace = make_task_repo(tmp_path / "project")
    init_workspace(workspace)
    save_task(workspace, {
        "objective": "Fix add() so it adds numbers rather than subtracting them.",
        "acceptance_criteria": ["test_add passes"],
        "verification_commands": [["pytest", "-q"]],
    })

    patch = (
        "--- a/maths.py\n"
        "+++ b/maths.py\n"
        "@@ -1,2 +1,2 @@\n"
        " def add(a, b):\n"
        "-    return a - b\n"
        "+    return a + b\n"
        "--- /dev/null\n"
        "+++ b/repair-notes.txt\n"
        "@@ -0,0 +1 @@\n"
        "+Created by the repair agent.\n"
    )
    monkeypatch.setattr("ade.agent.complete_json", lambda system, prompt: {
        "summary": "Corrected addition implementation.",
        "patch": patch,
        "tests": [["pytest", "-q"]],
    })

    baseline = subprocess.run(["pytest", "-q"], cwd=workspace, capture_output=True, text=True)
    assert baseline.returncode != 0, "The fixture bug must fail before the agent repairs it"

    original = (workspace / "maths.py").read_text(encoding="utf-8")
    original_head = git(workspace, "rev-parse", "HEAD").stdout.strip()
    result = run_loop(workspace, approved=True, iterations=1)

    assert result["status"] == "tests_passed"
    assert result["iterations"][0]["tests"][0]["exit_code"] == 0
    assert result["iterations"][0]["independent_verification"][0]["exit_code"] == 0
    assert result["iterations"][0]["verification_passed"] is True
    assert "repair-notes.txt" in result["final_diff"]
    assert (Path(result["worktree"]) / "repair-notes.txt").read_text() == "Created by the repair agent.\n"
    assert result["worktree"] != str(workspace)
    assert (Path(result["worktree"]) / "maths.py").read_text() == "def add(a, b):\n    return a + b\n"
    assert (workspace / "maths.py").read_text(encoding="utf-8") == original
    assert git(workspace, "rev-parse", "HEAD").stdout.strip() == original_head
    assert not git(workspace, "status", "--porcelain").stdout.strip()

    git(workspace, "worktree", "remove", "--force", result["worktree"])
    git(workspace, "worktree", "prune")
    saved = json.loads((workspace / ".ade" / "agent-result.json").read_text())
    assert saved["status"] == "tests_passed"


def test_agent_retries_after_rejected_patch(tmp_path, monkeypatch):
    workspace = make_task_repo(tmp_path / "retry-project")
    init_workspace(workspace)
    save_task(workspace, {
        "objective": "Fix the add function.",
        "acceptance_criteria": ["addition works"],
        "verification_commands": [["pytest", "-q"]],
    })

    rejected = (
        "--- a/maths.py\n"
        "+++ b/maths.py\n"
        "@@ -1,2 +1,2 @@\n"
        " def add(a, b):\n"
        "-    return a * b\n"
        "+    return a + b\n"
    )
    accepted = (
        "--- a/maths.py\n"
        "+++ b/maths.py\n"
        "@@ -1,2 +1,2 @@\n"
        " def add(a, b):\n"
        "-    return a - b\n"
        "+    return a + b\n"
    )
    answers = iter([
        {"summary": "Attempt with incorrect patch context.", "patch": rejected, "tests": [["pytest", "-q"]]},
        {"summary": "Corrected patch context and implementation.", "patch": accepted, "tests": [["pytest", "-q"]]},
    ])
    monkeypatch.setattr("ade.agent.complete_json", lambda system, prompt: next(answers))
    result = run_loop(workspace, approved=True, iterations=2)
    try:
        assert result["status"] == "tests_passed", result
        assert len(result["iterations"]) == 2
        assert "Patch check failed" in result["iterations"][0]["patch_error"]
        assert result["iterations"][1]["passed"] is True
        assert (Path(result["worktree"]) / "maths.py").read_text() == "def add(a, b):\n    return a + b\n"
        assert (workspace / "maths.py").read_text() == "def add(a, b):\n    return a - b\n"
    finally:
        git(workspace, "worktree", "remove", "--force", result["worktree"])
        git(workspace, "worktree", "prune")


def test_agent_does_not_accept_when_independent_verification_fails(tmp_path, monkeypatch):
    workspace = make_task_repo(tmp_path / "verify-project")
    init_workspace(workspace)
    save_task(workspace, {
        "objective": "Fix addition.",
        "acceptance_criteria": ["addition works"],
        "verification_commands": [["python", "-c", "raise SystemExit(1)"]],
    })
    patch = (
        "--- a/maths.py\\n"
        "+++ b/maths.py\\n"
        "@@ -1,2 +1,2 @@\\n"
        " def add(a, b):\\n"
        "-    return a - b\\n"
        "+    return a + b\\n"
    )
    monkeypatch.setattr("ade.agent.complete_json", lambda system, prompt: {
        "summary": "Fixes arithmetic.", "patch": patch, "tests": [["pytest", "-q"]],
    })
    result = run_loop(workspace, approved=True, iterations=1)
    try:
        assert result["status"] == "iteration_limit_reached"
        attempt = result["iterations"][0]
        assert attempt["tests_passed"] is True
        assert attempt["verification_passed"] is False
        assert attempt["passed"] is False
    finally:
        git(workspace, "worktree", "remove", "--force", result["worktree"])
        git(workspace, "worktree", "prune")

 
def test_agent_cleans_worktree_on_provider_exception(tmp_path, monkeypatch):
    workspace = make_task_repo(tmp_path / "exception-project")
    init_workspace(workspace)
    save_task(workspace, {
        "objective": "Fix addition.",
        "acceptance_criteria": ["addition works"],
        "verification_commands": [["pytest", "-q"]],
    })
    def fail_provider(system, prompt):
        raise RuntimeError("synthetic provider failure")
    monkeypatch.setattr("ade.agent.complete_json", fail_provider)
    with pytest.raises(RuntimeError, match="synthetic provider failure"):
        run_loop(workspace, approved=True, iterations=1)
    worktrees = git(workspace, "worktree", "list", "--porcelain").stdout
    assert str(workspace) in worktrees
    assert "ade-worktree-" not in worktrees
