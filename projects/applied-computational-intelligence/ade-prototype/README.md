# ADE Prototype (Phase 1)

A deliberately small CLI proof of capability for the Autonomous Development Environment.

## Current scope
- Task specification in JSON.
- Task lifecycle persisted in a workspace.
- Bounded subprocess tool execution.
- Read-only inspection/search and test/build commands.
- Explicit command allowlist.
- Approval gates for write-capable commands.
- Evidence capture (stdout/stderr, exit code, duration, git diff/status).
- Independent verification command(s).
- OpenAI-compatible structured planning adapter (provider/model/base URL configured by environment variables).\n- Plans are schema-validated, command-allowlisted, persisted as reviewable JSON.\n- `apply-plan --approve` executes approved steps sequentially, stops on the first failure, and captures a Git diff.\n- Experimental `agent --approve` proposes patches, validates them with `git apply --check`, applies them, runs model-proposed allowlisted tests, and retries up to three iterations.\n- CI includes a deterministic mock-provider integration test that repairs an intentionally broken project in a detached worktree, runs its tests, and verifies the original checkout remains unchanged.

## Requirements
Python 3.11+, no third-party dependencies.

## Quick start
```sh
python -m ade --help
python -m ade init ./workspace
python -m ade run ./workspace task.json
python -m ade status ./workspace\n\n# Configure ADE_API_KEY, ADE_MODEL (and optionally ADE_BASE_URL), then:\npython -m ade plan ./workspace\n\n# Review the saved plan, then explicitly approve its commands:\npython -m ade apply-plan ./workspace --approve
```

Task schema example: `examples/task.json`.

## Security
This is a development prototype, not a hardened sandbox. Commands execute as the current user. The allowlist is a policy guard, not OS isolation. Use disposable repositories and never point it at secrets or production systems.

## Phase 1 gate
A real repository task must be completed with a reviewed patch, passing tests, and captured evidence. This initial prototype does not claim that gate has been passed.
