from __future__ import annotations
import json
from pathlib import Path
from datetime import datetime, timezone

def now() -> str:
    return datetime.now(timezone.utc).isoformat()

def root(workspace: Path) -> Path:
    return workspace / ".ade"

def task_path(workspace: Path) -> Path:
    return root(workspace) / "task.json"

def events_path(workspace: Path) -> Path:
    return root(workspace) / "events.jsonl"

def save_task(workspace: Path, task: dict) -> None:
    root(workspace).mkdir(parents=True, exist_ok=True)
    tmp = task_path(workspace).with_suffix(".tmp")
    tmp.write_text(json.dumps(task, indent=2) + "\n", encoding="utf-8")
    tmp.replace(task_path(workspace))

def load_task(workspace: Path) -> dict:
    return json.loads(task_path(workspace).read_text(encoding="utf-8"))

def event(workspace: Path, kind: str, message: str, **details) -> dict:
    record = {"timestamp": now(), "type": kind, "message": message, **details}
    root(workspace).mkdir(parents=True, exist_ok=True)
    with events_path(workspace).open("a", encoding="utf-8") as f:
        f.write(json.dumps(record, sort_keys=True) + "\n")
    return record
