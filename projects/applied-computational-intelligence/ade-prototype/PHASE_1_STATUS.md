# ADE Phase 1 Status

## Prototype implemented
- CLI workspace/task initialization.
- Persisted task record and append-only JSONL events.
- Command allowlist with read/write classification.
- Approval required for write-capable commands.
- Subprocess timeout and bounded captured output.
- Verification command runner.
- Tests for persistence, execution, allowlist and verification.

## Known limitations / blockers
- This is not a security sandbox: subprocesses run as the current user.
- No LLM/model provider or autonomous planner.
- No task graph, checkpoints/resume, git worktree isolation, patch management or independent review agent yet.
- The current verification logic is intentionally simple and assumes explicit commands.
- This code is committed in the programme documentation repository because the GitHub connector available in this session cannot create a new repository. It should be moved into a dedicated ADE repo when repository creation is available.

## Gate status
**Not passed.** No real issue has yet been autonomously fixed and independently reviewed.
