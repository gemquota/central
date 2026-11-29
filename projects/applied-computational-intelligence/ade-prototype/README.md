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
- No model provider wired in yet: this prototype validates the execution and evidence loop before adding autonomous planning.

## Requirements
Python 3.11+, no third-party dependencies.

## Quick start
```sh
python -m ade --help
python -m ade init ./workspace
python -m ade run ./workspace task.json
python -m ade status ./workspace
```

Task schema example: `examples/task.json`.

## Security
This is a development prototype, not a hardened sandbox. Commands execute as the current user. The allowlist is a policy guard, not OS isolation. Use disposable repositories and never point it at secrets or production systems.

## Phase 1 gate
A real repository task must be completed with a reviewed patch, passing tests, and captured evidence. This initial prototype does not claim that gate has been passed.
