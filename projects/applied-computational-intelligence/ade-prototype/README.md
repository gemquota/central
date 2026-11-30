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
