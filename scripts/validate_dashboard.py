#!/usr/bin/env python3
"""Validate Central dashboard HTML and every inline JavaScript block."""

from __future__ import annotations

import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DASHBOARD = ROOT / "dashboard"
SCRIPT_ELEMENT = re.compile(r"<script\b[^>]*>(.*?)</script\s*>", re.IGNORECASE | re.DOTALL)


def run(command: list[str]) -> None:
    subprocess.run(command, cwd=ROOT, check=True)


def main() -> None:
    node = shutil.which("node")
    if not node:
        raise SystemExit("Node.js is required for dashboard validation")

    pages = sorted(DASHBOARD.glob("*.html"))
    if not pages:
        raise SystemExit("No dashboard HTML pages found")

    checked = 0
    with tempfile.TemporaryDirectory(prefix="central-dashboard-") as temp:
        temp_dir = Path(temp)
        for page in pages:
            source = page.read_text(encoding="utf-8")
            for index, match in enumerate(SCRIPT_ELEMENT.finditer(source)):
                body = match.group(1)
                if not body.strip():
                    continue
                if body.lstrip().lower().startswith("<script"):
                    raise SystemExit(
                        f"{page.relative_to(ROOT)} contains a nested <script> opener "
                        f"in inline script block {index}"
                    )
                target = temp_dir / f"{page.stem}-{index}.js"
                target.write_text(body, encoding="utf-8")
                run([node, "--check", str(target)])
                checked += 1

    required = [
        DASHBOARD / "gce" / "index.html",
        DASHBOARD / "gce" / "app.js",
        DASHBOARD / "operations.js",
    ]
    for path in required:
        if not path.is_file() or path.stat().st_size == 0:
            raise SystemExit(f"Required dashboard asset missing or empty: {path.relative_to(ROOT)}")

    gce_html = (DASHBOARD / "gce" / "index.html").read_text(encoding="utf-8")
    if 'src="./app.js"' not in gce_html:
        raise SystemExit("GCE page does not load its app.js entry point")

    run([node, "--check", str(DASHBOARD / "gce" / "app.js")])
    run([node, "--check", str(DASHBOARD / "operations.js")])
    run([node, "--check", str(DASHBOARD / "central-context.js")])
    dashboard_source = (DASHBOARD / "index.html").read_text(encoding="utf-8")
    if 'var O="gemquota",R="central",B="main"' not in dashboard_source:
        raise SystemExit("Central dashboard repository source must match gemquota/central")

    chat_source = (DASHBOARD / "trio-chat.html").read_text(encoding="utf-8")
    if "function apiRootUrl(path)" not in chat_source:
        raise SystemExit("Trio Chat must route API calls through its configured API origin")
    for route in ('/api/task', '/api/generate'):
        if f'fetch("{route}' in chat_source:
            raise SystemExit(f"Trio Chat contains a same-origin-only call to {route}")
    for api_file in ("trio.js", "task.js", "generate.js", "trio-status.js"):
        api_source = (DASHBOARD / "api" / api_file).read_text(encoding="utf-8")
        if "TRIO_ALLOWED_ORIGINS" not in api_source or "Access-Control-Allow-Origin" not in api_source:
            raise SystemExit(f"{api_file} is missing the configured CORS policy")

    run([node, "--test", "tests/js/operations.test.mjs"])
    run([node, "dashboard/trio-chat-tests.js"])
    print(f"Dashboard validation passed: {len(pages)} HTML pages, {checked} inline script blocks.")


if __name__ == "__main__":
    main()
