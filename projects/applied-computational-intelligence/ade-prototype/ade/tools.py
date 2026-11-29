from __future__ import annotations
import subprocess, time
from pathlib import Path

# Deliberately conservative. Arbitrary shell execution is not enabled.
READ_COMMANDS = {"pwd", "ls", "find", "grep", "rg", "cat", "head", "tail", "git"}
WRITE_COMMANDS = {"python", "pytest", "cargo", "npm", "make"}
DEFAULT_ALLOWED = READ_COMMANDS | WRITE_COMMANDS

def classify(command: list[str]) -> str:
    if not command:
        raise ValueError("Empty command")
    name = Path(command[0]).name
    if name not in DEFAULT_ALLOWED:
        raise PermissionError(f"Command '{name}' is not on ADE's allowlist")
    if name in READ_COMMANDS:
        # git commands are restricted to observational subcommands.
        if name == "git" and (len(command) < 2 or command[1] not in {"status", "diff", "log", "show", "rev-parse", "branch"}):
            raise PermissionError("Git subcommand is not permitted in prototype")
        return "read"
    return "write"

def run(command: list[str], cwd: Path, timeout: int = 60, approved: bool = False) -> dict:
    category = classify(command)
    if category == "write" and not approved:
        return {"status": "approval_required", "command": command, "category": category}
    start = time.monotonic()
    try:
        p = subprocess.run(command, cwd=cwd, text=True, capture_output=True, timeout=timeout)
        return {"status": "completed" if p.returncode == 0 else "failed",
                "command": command, "category": category, "exit_code": p.returncode,
                "stdout": p.stdout[-20000:], "stderr": p.stderr[-20000:],
                "duration_seconds": round(time.monotonic()-start, 3)}
    except subprocess.TimeoutExpired as e:
        return {"status": "timeout", "command": command, "category": category,
                "stdout": str(e.stdout or "")[-20000:], "stderr": str(e.stderr or "")[-20000:],
                "duration_seconds": round(time.monotonic()-start, 3)}
