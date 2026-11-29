# Architecture

## 1. Top-level view

Three independent foundation products with thin, explicit integration:

```
                 Human / CLI / UI
                       |
           Autonomous Development Environment
             /          |           \
       Project API   Agent tools   Verification
             |          |           |
             +---- Task / Artifact records ----+
                       |
               optional service clients
                  /                 \
       Personal Intelligence     GPU Compute
          Engine (PIE)       Engine (GCE)
                  \                 /
                   Application products
```

This is a logical architecture, not a mandate for microservices. Early implementations may run as local processes or libraries. Network boundaries should be introduced only where independent lifecycle or security requires them.

## 2. ADE internal components

- **Workspace manager:** repository checkout, isolated workspaces, branch/patch lifecycle.
- **Task graph:** typed tasks, prerequisites, state, deadlines, retry policies, checkpoints.
- **Planner:** turns objectives into bounded plans with acceptance criteria.
- **Agent runtime:** invokes model providers and tools under capability policies.
- **Tool registry:** versioned tool descriptions and schemas.
- **Execution sandbox:** commands, tests, scripts and builds with resource controls.
- **Verification engine:** independent checks, test execution, static analysis and acceptance evaluation.
- **Artifact store/index:** patches, logs, reports, test outputs and references.
- **Event stream:** task progress, decisions, tool calls, outcomes and errors.
- **Human approval:** gates for risky operations and final delivery.

Avoid initially implementing multi-agent distributed scheduling, workflow DSLs, Kubernetes, custom model serving, or a universal plugin marketplace.

## 3. GCE internal components

- API and workload descriptors.
- Device/backend capability detection.
- Resource and buffer lifecycle.
- Compute pipeline/kernel registry.
- Workload execution and synchronization.
- Spatial data structures.
- Numeric validation and diagnostic readback.
- Profiling, counters, timing and benchmark harness.
- Visualization adapters, not tightly coupled rendering.
- CPU reference implementations for correctness comparisons where practical.

GPU memory should remain resident for iterative workloads; avoid CPU/GPU round-trips in hot paths. Backends and shader language choices remain subject to device/browser capability tests.

## 4. PIE internal components

- Source connectors and ingestion queue.
- Document and chunk identity.
- Metadata and temporal model.
- Entity/concept records.
- Typed relationship records.
- Provenance/evidence references.
- Retrieval and ranking.
- Query API.
- Conflict/contradiction surfacing.
- Update, supersession, deletion and export.

Knowledge may include declared facts, observed evidence, inference, uncertainty and conflicting claims. These categories must not be flattened into a single confidence score.

## 5. Applications

Applications own domain-specific state and UI. They may call foundations:
- ADE for development and automated investigation.
- PIE for research context and retained results.
- GCE for compute-heavy simulation or search.

No application should be forced to use every foundation.

## 6. Deployment topologies

Start local-first:
- CLI/UI on the user's machine.
- ADE task runtime locally or on a user-controlled remote host.
- PIE local database/service.
- GCE in the browser or native compute process, depending workload.
- Shared data via documented APIs and portable exports.

Later, remote deployment can be added for long-running or collaborative work. Authentication, authorization, secret management and network policy must be designed before exposure.

## 7. Reliability and failure isolation

- Each service has health and readiness states.
- Client timeouts and cancellation are mandatory.
- Service failure degrades optional features rather than crashing the application.
- Tasks can resume from explicit checkpoints.
- Retries are bounded and distinguish transient from deterministic failure.
- Data writes are atomic where possible.
- Long-running workloads expose cancellation and resource limits.

## 8. Observability

Structured records should include timestamp, subsystem, severity, event type, run/task ID, message, and optional structured details. Sensitive values must be redacted. UI logs are views of canonical diagnostics, not the only storage.

## 9. Architecture evolution

Start with libraries and local processes. Split into network services only when independent deployment, concurrency, security, or scale is demonstrated to require it. All major abstractions must have at least one real consumer and tests.
