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
- OpenAI-compatible structured planning adapter (provider/model/base URL configured by environment variables).
- Plans are schema-validated, command-allowlisted, persisted as reviewable JSON.
- `apply-plan --approve` executes approved steps sequentially, stops on the first failure, and captures a Git diff.
- Experimental `agent --approve` proposes patches, validates them with `git apply --check`, applies them in a detached worktree, runs model-proposed allowlisted tests **and** task-defined verification commands, retries up to three iterations, and preserves the result worktree for review. Unexpected exceptions trigger worktree cleanup.
- CI includes deterministic agent-loop tests: reproduce a failing project, repair it in a detached worktree, run tests and independent task verification, capture newly created files in the review diff, verify the original checkout is unchanged, retry after a rejected patch, reject success when independent verification fails, and clean up worktrees on provider exceptions. Provider request/response contract tests run without network access.

## Requirements
Python 3.11+, no third-party dependencies.

## Quick start
```sh
python -m ade --help
python -m pip install -e .
ade init ./workspace
ade run ./workspace task.json
ade status ./workspace

# Configure ADE_API_KEY, ADE_MODEL (and optionally ADE_BASE_URL), then:
ade plan ./workspace

# Review the saved plan, then explicitly approve its commands:
ade apply-plan ./workspace --approve

# Experimental autonomous patch/test loop, in a detached review worktree:
ade agent ./workspace --approve --iterations 3
```

Task schema example: `examples/task.json`. Include `verification_commands` in the task file; ADE requires those independent checks to pass in addition to tests proposed by the model.

Provider setup example (replace values locally; never commit secrets):
```sh
export ADE_API_KEY='your-provider-key'
export ADE_MODEL='your-model-name'
# Optional OpenAI-compatible endpoint override:
export ADE_BASE_URL='https://api.openai.com/v1'
```

## Security
This is a development prototype, not a hardened sandbox. Commands execute as the current user. The allowlist is a policy guard, not OS isolation. Use disposable repositories and never point it at secrets or production systems.

## Phase 1 gate
A real repository task must be completed with a reviewed patch, passing tests, and captured evidence. This initial prototype does not claim that gate has been passed.

## Live-model smoke test

A tiny deliberately broken Python project is included at `examples/live-smoke/`. Use a disposable clone/copy and configure your provider locally.

```sh
# From the ADE prototype directory
python -m pip install -e .

# Prepare a clean, throwaway Git repo with the fixture
mkdir -p /tmp/ade-live-smoke
cp examples/live-smoke/* /tmp/ade-live-smoke/
cd /tmp/ade-live-smoke
git init
git config user.name "ADE Smoke Test"
git config user.email "ade-smoke@example.invalid"
printf '.ade/\n.pytest_cache/\n__pycache__/\n*.pyc\n' > .gitignore
git add .
git commit -m "Create reproducible arithmetic bug"

# Confirm the bug exists before starting
pytest -q  # expected to fail

# Configure provider settings in this shell only (do not save them to files or commit)
export ADE_API_KEY='your-provider-key'
export ADE_MODEL='your-model'
# Optional: export ADE_BASE_URL='https://api.openai.com/v1'

ade init .
ade run . /path/to/ade-prototype/examples/live-smoke/task.json
ade agent . --approve --iterations 3
```

The agent operates in a detached worktree. Inspect the returned `worktree` path and `final_diff`; the original checkout should remain unchanged. Run the independent verification again in that worktree. Remove the worktree after review using `git worktree remove --force <path>`, then `git worktree prune`.

**Caution:** this prototype is not a security sandbox. It executes child processes as your current user. Only run on a disposable test repository with no secrets or production access.
