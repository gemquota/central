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


## 13. Platform integration surfaces: ChatGPT, Gemini, GitHub and Muse

The integration must distinguish four mechanisms that are often incorrectly collapsed into one:

- **Hooks/events** notify a runtime that something happened or enforce a policy at a lifecycle boundary.
- **MCP tools** expose typed, authorized capabilities to a model/runtime.
- **Skills** provide versioned procedural instructions and domain knowledge; they do not grant permissions or execute actions by themselves.
- **Provider APIs** generate model responses and propose tool calls; the host runtime remains responsible for authorization, execution, evidence and audit.

A single capability catalogue may describe these surfaces, but each adapter retains its native protocol and security model.

### 13.1 ChatGPT / OpenAI adapter

Integrate through supported OpenAI surfaces rather than assuming that a ChatGPT conversation is itself a deployable webhook endpoint.

- **MCP app:** expose a remote HTTPS MCP server for Muse/Central/Trio capabilities. Prefer typed tools for search/read, inspect status, create review, submit finding, request approval, and explicitly gated mutations. An MCP App may add a UI, but the server remains the authorization boundary.
- **Skills:** package reusable workflows as versioned plugin skills (Muse task execution, Central knowledge retrieval, adversarial review, and GitHub change review). Skills reference MCP tools by capability and must not embed credentials.
- **Hooks/events:** use supported ChatGPT app-event or scheduled-task triggers where available. Do not assume arbitrary inbound webhooks can wake any ChatGPT chat or agent. For general events, deliver to the bridge/Muse event receiver; ChatGPT can consume the resulting work through its MCP app or a supported automation trigger.
- **OpenAI model API:** where Muse needs a programmatic OpenAI reviewer, use the current Responses API/provider adapter and record model/version, request ID, tool policy and output provenance. Do not confuse API invocation with a ChatGPT UI session.
- **Availability:** app availability, custom MCP connection and publishing depend on account/workspace plan and admin policy. Keep a degraded path where the bridge and Muse operate without a ChatGPT app being installed.

### 13.2 Gemini / Google AI Studio adapter

Use the Gemini API as a provider integration and keep Google agent-runtime integrations distinct.

- **Google AI Studio / Gemini API:** manage the project and API credential in Google's supported secret/configuration system; the runtime obtains a server-side credential. Never put an API key in a browser bundle, GitHub repository, prompt, or Central file.
- **Function calling:** expose the same capability catalogue through Gemini function declarations. Gemini proposes a function call; the host validates schema, principal, scope, policy and approval requirement before invoking the underlying MCP/domain operation. Return a bounded structured function response and retain the full call/result audit reference.
- **MCP interoperability:** use a dedicated MCP client/adapter in the host runtime where the chosen Google surface does not directly consume the required MCP transport. Convert MCP tool schemas to the provider's supported function schema with a tested allowlist; reject unsupported schema constructs instead of silently dropping constraints. Keep MCP tool names and canonical schemas as the source contract.
- **Gemini CLI / Antigravity:** treat their supported MCP servers, hooks, skills, agents and workspace configuration as a separate runtime adapter. Invoke only through documented supported interfaces. Do not extract credentials, modify the harness, or turn a coding harness into a raw model proxy.
- **Review identity:** record provider google, exact model/model version returned, API surface, project/credential principal alias, adapter version, tool-call IDs, and response reference. A Gemini review is not an independent provider review if it was actually served by another provider.

### 13.3 GitHub adapter

GitHub is the source of truth for repository objects and repository-native automation state.

- Use a GitHub App installation or narrowly scoped OAuth connection for API access. Avoid broad personal access tokens where an app installation can provide repository-scoped permissions.
- Subscribe to relevant GitHub webhook events (pull request, review, check run/suite, push, release and repository dispatch as required). Verify webhook signatures, record delivery IDs, deduplicate deliveries and acknowledge quickly; enqueue work rather than running model calls inside the webhook request.
- Use GitHub Actions for deterministic CI, repository dispatch and controlled workflow execution. A workflow run is execution evidence, not automatic proof that the requested product outcome is correct.
- Publish review artefacts as PR reviews/comments/checks only after the review protocol has completed and policy allows publication. Keep model findings separate from GitHub's native required-review/check state.
- Store repository, ref, commit SHA, tree SHA, changed-file set and workflow run/job IDs as immutable review subject/evidence references. Any changed head SHA invalidates a prior review tied to the old snapshot.
- GitHub's own MCP server can be used by supported coding-agent surfaces. Muse should not depend on a particular assistant's GitHub MCP installation; it uses the GitHub API adapter and webhook receiver directly.

### 13.4 Muse adapter

Muse remains the orchestrator and execution authority.

- Expose a versioned, authenticated MCP server for approved Muse capabilities, with read-only tools separated from state-changing tools.
- Keep native Muse Space actions and ctx.agent.spawnTask as native runtime operations; wrap them in typed internal services so MCP, Gemini function calling, GitHub events and Trio all invoke the same authorization and lifecycle logic.
- Add an event producer at the actual work/message/review state transition. The source mutation and outbox append must be atomic. Do not emit events from a later polling guess or from a client-side callback.
- Add a receiver for authenticated inbound events with signature/audience validation, delivery deduplication, idempotency keys, bounded payloads and replay protection.
- Add capability manifests describing tool name, schema version, read/write classification, scopes, approval class, rate limit and owning service. The same manifest feeds MCP discovery and provider-specific function declarations.
- Keep executor status, observation evidence and independent verification as separate records. No model, webhook, MCP tool or skill can self-award VERIFIED.

### 13.5 Shared capability and skill catalogue

Central stores capability metadata and skill references, not executable credentials or a universal prompt blob.

Each capability entry contains: stable capability ID; owning system; tool/MCP name; schema version; read/write classification; required scopes; approval class; data classification; idempotency behavior; rate limits; supported provider adapters; and deprecation state.

Each skill entry contains: stable skill ID and version; purpose; prerequisites; allowed capability IDs; workflow steps; expected evidence; failure/rollback behavior; and evaluation fixtures. Skills are loaded on demand and are bound to a principal/session policy. A skill cannot widen the principal's permissions.

Initial skill packs:
1. Muse task lifecycle and verification.
2. Central knowledge search, provenance and decision capture.
3. Trio collaboration and review-room facilitation.
4. GitHub repository reconnaissance, PR review and CI triage.
5. Gemini provider review and function-call safety.
6. OpenAI provider review and MCP app workflows.
7. Harness² experiment design, isolated execution and result comparison.

### 13.6 Hook/event routing and policy gates

Canonical event route:

1. Source emits an event (Muse outbox, GitHub webhook, or supported provider/app trigger).
2. Bridge authenticates the source and validates the envelope.
3. Event is durably recorded and deduplicated.
4. Router selects the appropriate Muse task/agent and permitted skills.
5. Agent obtains capabilities through MCP or its native typed adapter.
6. Policy engine checks identity, scope, data class, action risk and approval.
7. Action executes; source returns an execution receipt.
8. Independent verification evaluates fresh evidence.
9. Central records the decision/provenance projection; Trio renders the collaboration state.

Hooks may block, warn, annotate or enqueue; they must not bypass the same policy engine. Event delivery is at-least-once. Tool invocation is not evidence of successful execution. An event acknowledgement is not an outcome verification.

### 13.7 Integration acceptance tests

| Test | Required result |
|---|---|
| Shared capability catalogue | MCP and Gemini declarations derive from one versioned schema |
| Schema conversion | Unsupported MCP schema constructs fail closed and are covered by fixtures |
| Tool authorization | Same scope and approval rules apply across MCP and function-calling adapters |
| Skill boundary | A skill cannot grant permissions or call undeclared capabilities |
| Hook authenticity | Invalid signature, audience or replay is rejected |
| GitHub delivery | Duplicate webhook delivery causes no duplicate task or side effect |
| Commit binding | Review result becomes stale when the reviewed commit/tree changes |
| Provider attribution | OpenAI and Gemini identity/model metadata remain distinct |
| Provider failure | Failed/unavailable provider is explicit; no silent substitution |
| Human gate | High-impact mutation waits for required approval |
| Verification | Tool result or executor success cannot set VERIFIED without independent evidence |
| Data minimization | Provider payload contains only fields allowed by the subject's data policy |
| Runtime portability | Muse can continue safely when ChatGPT/Gemini UI surfaces are disconnected |

### 13.8 Implementation order

1. Finalize the capability/event/skill manifest and threat model.
2. Wire Muse lifecycle events to the transactional outbox using atomic source transactions.
3. Implement the authenticated bridge and inbound GitHub webhook receiver.
4. Expose the read-only Muse/Central MCP surface and validate it from a development client.
5. Add Gemini function-calling adapter using the same capability schemas.
6. Add the ChatGPT MCP app and versioned skills; publish/connect only after workspace eligibility and admin permissions are confirmed.
7. Add review orchestration, sealed independent first-pass reviews and Trio review rooms.
8. Add write capabilities behind approval, CI evidence and independent verification.
9. Add supported Gemini CLI/Antigravity and GitHub Copilot hook/skill adapters where they provide distinct value; do not duplicate the same policy logic in each runtime.

The first operational milestone is a read-only end-to-end path: GitHub/Muse event → authenticated bridge → Muse task → MCP read tools → OpenAI/Gemini review proposal → Central audit record → Trio display. No production write action is enabled in that milestone.
