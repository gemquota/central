# Interface Contracts

These contracts are intentionally technology-neutral at Phase 0. Concrete schemas and versioning rules will be created with each prototype.

## 1. Common requirements

- Interfaces are documented and versioned.
- IDs are stable within their scope.
- Requests have explicit inputs and bounded execution.
- Responses distinguish success, partial success, failure, and cancellation.
- Errors have machine-readable codes plus human-readable context.
- Long operations expose task/run IDs and status.
- Cancellation and timeouts are supported.
- Data formats are portable and exportable.
- Secrets and sensitive data are excluded from logs/artifacts.
- Compatibility changes require a version bump or explicit migration.

## 2. Agent/tool contract

A tool descriptor includes:
- stable tool ID and version;
- name and purpose;
- input/output schema;
- required capabilities/permissions;
- side-effect classification;
- resource/time limits;
- cancellation behaviour;
- error taxonomy.

Tool execution records include invocation ID, task ID, arguments (redacted if sensitive), timestamps, outcome, output/artifact references, and verification status.

## 3. Task contract (ADE)

Task fields:
- task ID;
- objective;
- acceptance criteria;
- dependencies;
- state;
- assigned agent/role;
- workspace reference;
- budget and deadline;
- checkpoint reference;
- artifacts;
- verification evidence;
- failure/retry information.

States: queued, ready, running, waiting_approval, blocked, succeeded, failed, cancelled. State transitions must be validated.

## 4. Project/workspace contract

A workspace records repository identity, revision, branch/worktree, working directory, environment descriptor, isolation policy, and cleanup status. Workspace operations must not implicitly affect the user's main checkout.

## 5. Artifact contract

Artifacts have ID, type, URI/path, content hash, producing task/run, creation time, size, metadata, and retention policy. Artifact references must be validated before being presented as available.

## 6. Experiment contract

An experiment run includes:
- run ID and experiment definition ID;
- software revision;
- input/configuration;
- seed (if applicable);
- environment/hardware metadata;
- start/end time;
- status;
- metrics;
- output artifacts;
- errors;
- verification.

A run is not considered reproducible merely because a seed exists. Determinism scope and tolerances are workload-specific.

## 7. PIE knowledge contract

A query returns claims/records with:
- content;
- record type;
- source/evidence references;
- provenance class (declared, observed/evidenced, inferred, disputed/unknown);
- timestamps and temporal status;
- retrieval explanation or relevance signals where useful;
- limitations.

Knowledge writes support create, update, supersede, retract and source deletion workflows. Contradictory records should be surfaced rather than silently merged.

## 8. Compute contract (GCE)

A workload descriptor specifies:
- workload/kernel identity and version;
- input buffers and layouts;
- parameters;
- device/backend requirements;
- resource bounds;
- synchronization and readback requirements;
- expected outputs and validation method.

Compute requests return execution state, diagnostics, timing/metrics, and result/artifact references. Device loss, unsupported features and validation errors are explicit outcomes.

## 9. Event contract

Events are append-oriented diagnostics/operational facts, not arbitrary mutable status blobs. Minimum fields:
- event ID;
- timestamp;
- source;
- type;
- severity;
- task/run ID when applicable;
- message;
- structured details;
- redaction metadata.

Consumers must tolerate unknown event types and schema versions.

## 10. Integration patterns

Prefer local IPC or in-process APIs for initial MVPs. HTTP/JSON is the first cross-process interface where needed. MCP is an agent-facing capability adapter, not the canonical internal data model. Avoid adding queues/brokers until measured requirements justify them.

## 11. Compatibility

- Semantic versioning for published APIs where practical.
- Breaking changes require migration notes.
- Contract tests are maintained by producers and consumers.
- Optional capability discovery is explicit.
- No interface assumes every product is installed.
