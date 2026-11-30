# ADE Phase 1 Status

## Implemented

- Python 3.11+ CLI and persisted workspace/task lifecycle.
- Append-only JSONL event log and captured command artifacts.
- Conservative command allowlist, read/write classification, explicit approval for write-capable commands, subprocess timeouts and bounded output.
- Verification command runner and structured plan generation/application.
- OpenAI-compatible structured provider adapter configured only through environment variables.
- Experimental autonomous patch loop with bounded iterations, patch validation, allowlisted tests, retry after rejected patches, and a detached Git worktree.
- Review diff captures modified and newly created files without staging file contents.
- Deterministic integration tests reproduce a failure, repair it in the isolated worktree, run model-proposed and task-defined checks, verify the original checkout remains unchanged, exercise rejected-patch retry, and prove that failing independent verification blocks success.
- Offline provider contract tests cover missing credentials, request construction and malformed response handling.

## Known limitations and remaining work

- **Not a security sandbox.** Child processes run with the current user's OS permissions. The command allowlist and approval flag are policy controls, not isolation. Do not use against secrets, production systems or untrusted repositories.
- Agent success now requires both model-proposed tests and task-defined verification commands to pass. This is stronger than self-selected tests, but still does not independently evaluate natural-language acceptance criteria.
- Unexpected exceptions trigger worktree cleanup and pruning. Successful runs and ordinary iteration-limit failures intentionally retain the worktree for human review; the caller must remove it after review.
- No live-model repair has yet been demonstrated against a real repository.
- No independent human review evidence bundle or polished end-to-end report has been demonstrated.
- The prototype remains inside the Central programme repository. It should move to a dedicated ADE repository when repository creation is available.

## Verification

Latest verified CI checkpoint (2026-11-30): 24 ADE tests passed, including deterministic agent integration, independent-verification failure gating, exception cleanup, patch path traversal/symlink escape protection, and offline provider contract coverage. Central semantic workspace checks also passed.

- ADE test workflow: https://github.com/gemquota/central/actions/runs/46407595977
- Central semantic checks: https://github.com/gemquota/central/actions/runs/46341790145

## Phase 1 gate

**Not passed.** Remaining acceptance gate:

1. Configure a real OpenAI-compatible provider through environment variables.
2. Run ADE against a disposable, real Git repository with a bounded reproducible issue.
3. Capture the pre-change failure, proposed patch, test output, final diff and event/evidence records.
4. Confirm the original checkout is unchanged and inspect the resulting worktree.
5. Independently review the patch and verification evidence.
6. Fix lifecycle/safety defects found during the run, then repeat the test successfully.

No credentials are stored in the repository or task files. A live-provider run requires user-supplied configuration.
