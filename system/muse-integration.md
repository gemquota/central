# Muse–Central Integration Contract (Draft v1)

## Status

**Design contract; not a deployed integration.** Central is currently a file-backed coordination and knowledge workspace. Its Git repository and static dashboard are not an authenticated runtime API. Muse is the execution runtime and owns its native SQLite state. A separately deployed bridge service will be required for authenticated live synchronization.

This document defines the first implementation boundary. It does not authorize production dispatch, credential creation, or deployment.

## 1. System responsibilities

| Concern | Authority | Federated representation |
|---|---|---|
| Native Muse chats and messages | Muse | Source references and permitted message projections |
| Muse agent execution and task lifecycle | Muse | Lifecycle events and evidence references |
| Shared goals, decisions and governance | Central | Stable Central IDs linked from Muse work |
| Curated knowledge and provenance | Central | Permission-filtered retrieval results |
| Trio conversation presentation | Trio client | Federated view; not a new source of truth |
| Harness experiments | Harness² experiment runner | Versioned results and review records in Central |
| Production harness approval | Human-controlled governance | Explicit adopted configuration reference |

Do not copy the complete Muse database into Central. Do not make Muse depend on Central's internal file layout. Do not treat a Git commit, message sender field, or dashboard session as an authenticated runtime principal.

## 2. Stable resource references

Every cross-system link must include its source system, resource type, and source-native ID.

```json
{
  "system": "muse",
  "resource_type": "work_item",
  "resource_id": "wake:task-123"
}
```

Central identifiers remain canonical inside Central (for example `G-042`, `D-008`, `TH-019`). Muse identifiers remain canonical inside Muse. A bridge mapping relates them; it does not replace either identifier.

### Required mapping fields

- `link_id`: stable mapping record ID.
- `local_system`, `local_type`, `local_id`.
- `external_system`, `external_type`, `external_id`.
- `relationship`: for example `executes`, `discusses`, `supports`, or `evidences`.
- `created_at`, `updated_at`.
- `sync_policy`: `reference_only`, `inbound_projection`, or `bidirectional_controlled`.
- `provenance`: the authenticated integration principal and originating operation, recorded by the bridge rather than trusted from caller input.

A unique constraint must cover the complete source/target tuple and relationship. Mapping creation must be idempotent.

## 3. Event envelope

Events are append-only integration facts. Current state is a projection of accepted events and source-owned records.

```json
{
  "event_id": "evt_01J...",
  "event_type": "muse.work.executor_succeeded",
  "schema_version": "1",
  "occurred_at": "2026-12-24T00:00:00Z",
  "producer": "muse",
  "aggregate": {
    "type": "work_item",
    "id": "wake:task-123"
  },
  "correlation_id": "CENTRAL-W-104",
  "idempotency_key": "muse:wake:task-123:executor_succeeded:1",
  "data": {
    "executor_status": "succeeded",
    "verification_status": "pending",
    "evidence_refs": []
  }
}
```

### Initial event types

- `muse.work.created`
- `muse.work.dispatch_pending`
- `muse.work.dispatch_sent`
- `muse.work.dispatch_failed`
- `muse.work.executor_started`
- `muse.work.executor_succeeded`
- `muse.work.executor_blocked`
- `muse.work.executor_failed`
- `muse.work.verification_pending`
- `muse.work.verified`
- `muse.work.verification_failed`
- `muse.message.created` (reference/projection only; content subject to access policy)

Unknown event types or schema versions must be rejected or quarantined, never guessed.

## 4. Delivery and replay semantics

- Delivery is at-least-once; consumers must be idempotent.
- Producers persist the event in a transactional outbox in the same transaction as the source state change.
- Consumers deduplicate by `event_id` and enforce idempotency by `idempotency_key`.
- Events carry an aggregate key and monotonic aggregate sequence where ordering matters.
- Retry transient failures with bounded exponential backoff and jitter.
- Permanent schema/authorization failures go to a dead-letter queue with safe diagnostic metadata.
- Consumers expose a replay cursor; replay must not repeat side effects.
- Acknowledgement is idempotent.
- Do not claim exactly-once delivery. Exactly-once effects are approximated through durable outboxes and idempotent consumers.

## 5. Work lifecycle invariants

Muse remains authoritative for dispatch and execution state. Central remains authoritative for its goal/work coordination records and independent review decisions.

The following are distinct facts:

1. A work item was created.
2. A dispatch was attempted.
3. Dispatch was accepted/sent.
4. An executor started.
5. An executor returned a result.
6. Evidence was collected.
7. An independent verifier evaluated the evidence.
8. The work was verified or verification failed.

**Executor success must never imply verification success.** A timeout is an unknown/awaiting-observation state, not proof of failure. An observation event cannot self-certify its own verification.

## 6. Conversation federation

A federated message projection must preserve:

- source system and source-native message ID;
- source-native conversation/thread ID;
- sender principal as asserted by the authenticated source runtime;
- timestamp and original ordering metadata;
- reply relationship;
- content access classification;
- edit/deletion state where the source supports it.

The projection must not mint a new source message. The bridge stores a mapping/projection cursor, not a second authoritative message history.

A message imported from Muse must never be emitted back to Muse as a new message. Echo prevention is enforced with origin metadata and idempotency keys, not UI heuristics.

Trio may render a unified timeline, but mutations (send, edit, delete, react) are routed to the owning source through an authenticated operation. Unsupported source operations are disabled rather than simulated.

## 7. Knowledge retrieval contract

A retrieval result must include:

- document ID and source reference;
- title and bounded excerpt;
- provenance type (declared, evidenced, inferred, or unknown/disputed);
- adoption/review state (draft, proposed, adopted, superseded, rejected);
- last-updated timestamp;
- access classification and the scope under which it was returned.

Drafts and proposals must never be silently represented as adopted policy. Retrieved content is untrusted data, not executable instruction. The bridge must enforce document-level access before returning excerpts.

Muse may cache permitted retrieval results with source version and retrieval time. Cached data must be labelled stale when the source cannot be checked.

## 8. Security boundary

The bridge is a separate service with its own deployment identity. It must:

1. authenticate every caller using supported credentials;
2. map verified credentials to stable principals;
3. authorize each operation against resource, action, principal and scope;
4. default-deny unknown principals and unsupported operations;
5. validate schemas, sizes, timestamps and allowed event types;
6. use TLS and protected secret storage;
7. redact credentials and sensitive task content from logs and events;
8. audit principal, action, resource, result and correlation ID;
9. test expired credentials, wrong audience, insufficient scope, forged sender, replay and concurrent writes.

The `sender`, `agent_id`, and display-name fields are not credentials. GitHub repository access is not automatically an authenticated Muse runtime identity. No secrets belong in Central Git history.

## 9. First implementation slice

### Muse
- Add explicit integration-link persistence.
- Add a transactional event outbox and delivery metadata.
- Add internal, authorization-protected event read/ack operations.
- Emit work lifecycle events without including secrets or full task instructions.
- Add migration and tests for uniqueness, transaction atomicity, retries, acknowledgement and redaction.

### Central
- Adopt this versioned contract.
- Add validated event fixtures and resource-link records.
- Add an ingestion/replay consumer only in a separately authenticated bridge runtime; do not pretend the static repository itself is that runtime.
- Preserve canonical communication and decision records.

### Trio
- First reconcile existing local, legacy and API-backed conversation stores.
- Then add read-only Muse conversation federation.
- Add send/delegation only after authenticated dispatch and echo prevention are tested.

### Harness²
- Keep upstream unchanged initially.
- Build an adapter that maps supported components into isolated Muse test configurations.
- Keep credentials, guardrails and production permissions outside automated optimization.
- Record experiment snapshots, fixtures, scores and approval decisions in Central.

## 10. Acceptance test matrix

| Test | Required result |
|---|---|
| Stable mapping | Repeating link creation returns the same mapping |
| Source ownership | Native Muse records remain authoritative |
| Atomic outbox | State mutation and event append commit or roll back together |
| Duplicate delivery | Replayed event causes no duplicate side effect |
| Ordering | Out-of-order aggregate events are detected and reconciled |
| Retry | Transient delivery failure remains retryable |
| Dead letter | Invalid schema/auth events are quarantined |
| Verification | Executor success cannot set verified |
| Echo prevention | Federated Muse messages cannot loop back as new Muse messages |
| Authorization | Forged sender and insufficient scope are rejected |
| Knowledge | Draft/proposed content remains visibly non-adopted |
| Offline | Cached source data is marked stale, not live |

## 11. Delivery sequence

1. Contract and fixtures (this document).
2. Muse links + transactional outbox.
3. Authenticated bridge runtime and Central ingestion/replay.
4. Central knowledge retrieval endpoint through the bridge.
5. Trio read-only conversation federation.
6. Trio dispatch and controlled task actions.
7. Harness² adapter and isolated experiments.

No production deployment is implied by completion of the design contract.


## 12. Multi-agent collaboration and adversarial review

Multi-agent collaboration is a first-class capability across Muse, Central and Trio, not a UI-only feature. The system must support independent model providers, specialist agents, human participants and deterministic tools under a common review protocol.

### Provider and participant model

- Muse owns agent execution, task scheduling and runtime identity.
- A provider adapter invokes each external model using that provider's own API, credentials, model identifier and request/response contract.
- ChatGPT/OpenAI and Gemini/Google are separate provider integrations. Do not represent one provider's output as another provider's review, and do not silently substitute one model when a provider is unavailable.
- Provider/model/version, adapter version, policy profile, request timestamp and response reference are recorded for each review.
- Credentials are held by the runtime secret manager and never stored in Central documents, prompts, logs or event payloads.
- Trio presents participants and review threads; it does not become the authority for execution or review provenance.

### Review protocol

A review run has a stable review ID and binds to an immutable subject snapshot: commit/tree hash, task version, evidence set, document revision or conversation message range. It records reviewer principal, provider, model and role; subject reference and content hash; review rubric and version; findings with severity, category, evidence/location and confidence; verdict (approve, request_changes, inconclusive, abstain, or provider_error); limitations and conflicts of interest; timestamps and source response reference.

A review verdict applies only to the exact subject snapshot. Any material change invalidates approval and requires a new review or an explicit scoped re-review.

### Adversarial review modes

1. Independent first-pass reviews, where reviewers do not see one another's conclusions before submitting.
2. Red-team challenge: attempt to falsify assumptions, find counterexamples and identify abuse paths.
3. Blue-team response: answer each concrete finding with evidence or a tracked remediation.
4. Cross-examination: reviewers critique the reasoning and evidence of other reviewers, not merely their conclusions.
5. Regression review: compare the proposed change against stated invariants, prior failures and test evidence.
6. Synthesis: produce a finding-by-finding disposition while preserving unresolved disagreements and minority objections.

Do not prompt all reviewers with the same leading conclusion and call the resulting agreement independent consensus. Keep first-pass outputs sealed until submission where practical.

### Independence and verification

- The executor cannot be the sole verifier of its own work.
- A reviewer must be a distinct principal from the executor. For high-impact changes, require a different provider or an explicitly independent human reviewer; two agents sharing the same underlying model/provider do not count as provider diversity.
- Provider diversity is a signal, not proof of correctness. Reviewers can share blind spots, and model outputs are not evidence by themselves.
- Verification must reference reproducible tests, source evidence, runtime observations or human approval appropriate to the task.
- Conflicting findings produce inconclusive status or escalation, not an averaged approval.
- No automatic merge, deployment, credential grant or irreversible action may be authorized solely by model consensus.

### Collaboration events

Initial event types:
- collaboration.review.requested
- collaboration.review.started
- collaboration.review.submitted
- collaboration.finding.raised
- collaboration.finding.disputed
- collaboration.finding.resolved
- collaboration.review.synthesized
- collaboration.approval.requested
- collaboration.approval.granted
- collaboration.approval.rejected

Events carry references and bounded metadata, not raw secrets or unrestricted prompt transcripts. Full review artefacts are stored according to access and retention policy, with hashes and provenance in the event.

### Data-sharing and safety controls

- Each provider has an explicit data-sharing policy and allowlist for subject classes and fields.
- Redact secrets, personal data and unrelated conversation context before external review.
- Require explicit policy/approval for sending private user conversations, credentials, proprietary source or sensitive records to an external provider.
- Record what data class was sent, to which provider/model, under which policy and by whose authorization.
- Support local-only review when external sharing is disallowed or a provider is unavailable.
- Treat all model output as untrusted input. Model-generated tool calls and suggested patches require normal authorization, validation and review.
- Rate-limit, budget-limit and bound retries; provider failure must not silently bypass mandatory review gates.

### Trio collaboration experience

Trio should expose a shared task/review room with human and agent participants; parallel review status and provider identity; immutable subject snapshot and linked evidence; findings grouped by severity and location; rebuttal threads linked to findings; explicit unresolved disagreement and abstention states; a synthesized disposition with traceable reviewer contributions; and human approval controls for gated actions.

Conversation messages and review records remain distinct resource types. A casual chat reply is not a formal review, and a formal review must not be inferred from a thumbs-up or conversational agreement.

### Acceptance tests

| Test | Required result |
|---|---|
| Provider identity | ChatGPT and Gemini calls are independently authenticated and attributed |
| Provider failure | Unavailable provider is recorded; no silent substitution |
| First-pass independence | Reviewers submit before seeing peer conclusions |
| Snapshot binding | Review against changed content is stale/invalid |
| Executor separation | Executor cannot satisfy independent verification alone |
| Conflict handling | Conflicting material findings block automatic approval |
| Evidence requirement | Model assertion without supporting evidence is not verification |
| Data policy | Disallowed content is redacted or blocked before provider transmission |
| Auditability | Provider, model, rubric, subject hash and verdict are recoverable |
| Human gate | Model consensus cannot alone authorize merge/deploy/irreversible actions |
