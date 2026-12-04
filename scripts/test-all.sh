#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v python3 >/dev/null || { echo "python3 is required" >&2; exit 1; }
command -v node >/dev/null || { echo "Node.js is required" >&2; exit 1; }

echo "== Dashboard, API and UI regression checks =="
python3 scripts/validate_dashboard.py

echo "== Agent workspace validation =="
python3 scripts/agent_workspace.py validate

echo "== Semantic repository validation =="
python3 scripts/semantic_validate.py --check-git

echo "== Security hygiene =="
python3 scripts/security_audit.py

echo "== Documentation checks =="
python3 scripts/docs_check.py

echo "== Goal graph inspection =="
python3 scripts/agent_workspace.py goals

echo "== Coordination routing dry-run =="
python3 scripts/agent_workspace.py route --dry-run

echo "All Central checks passed."
