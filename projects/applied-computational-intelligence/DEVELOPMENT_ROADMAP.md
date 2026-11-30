# Development Roadmap

Roadmap gates are capability-based. Dates and percentage-complete estimates are intentionally omitted until task sizes and throughput are known.

## Phase 0 — Programme foundations
**Deliverables:** programme specification, product boundaries, architecture, interface contracts, engineering standards, experiment standards, product briefs.  
**Gate:** docs cross-reference consistently; initial ADRs and open questions are explicit.

## Phase 1 — ADE proof of capability
### MVP scope
- CLI-first task interface.
- One repository/workspace lifecycle.
- Inspect files, search, git status/diff, run commands and tests.
- Objective → plan → task graph.
- Agent/tool execution with bounded capabilities.
- Checkpointed task state.
- Independent verification stage.
- Evidence bundle and concise final report.
- User approval before pushing, publishing, destructive actions, or secrets access.

### Gate
Complete a bounded issue in a real repository: reproduce/understand, change, test, verify, produce patch and evidence. A human reviews the result.

**Current checkpoint (2026-12-01):** ADE mock-provider integration coverage includes repair in an isolated worktree, model-proposed tests plus independent verification, new-file diff capture, original-checkout isolation, rejected-patch retry, verification-failure gating, and exception cleanup. Patch traversal and symlink escape checks and offline provider contract tests are included. The cited CI run `46407595977` is confirmed successful (job and all steps completed). Live-model repair in a real repository remains untested pending user-supplied provider credentials. Successful/iteration-limited worktrees are retained for human review; unexpected-exception worktrees are cleaned up. ADE is not an OS sandbox.

## Phase 2 — GCE proof of capability
**Current checkpoint (2026-12-01):** Phase 2 has started. Browser WebGPU is the provisional target. An initial static prototype now contains a GPU-resident particle compute update and render pipeline using ping-pong buffers, basic controls, device diagnostics and FPS display. It is not yet shader-compiled or hardware-validated; correctness, performance and device compatibility are unproven.

### MVP scope
- Select a target platform and supported GPU path based on actual device tests.
- Minimal compute API and resident buffers.
- Particle state and simple interaction kernel.
- Spatial acceleration.
- Rendering bridge.
- Runtime parameter controls.
- Benchmark and CPU reference checks.
- Error console, profiler and exportable run metadata.

### Gate
A useful interactive simulation is demonstrably GPU-driven; correctness and performance comparisons are recorded. No unsupported claims of cross-device compatibility.

## Phase 3 — PIE proof of capability
### MVP scope
- Ingest Markdown, text and repository metadata.
- Stable source and chunk identifiers.
- Search (keyword plus optional embeddings).
- Typed entities and relationships.
- Provenance for returned claims.
- Persistent storage and update/supersession.
- Query CLI/API and inspectable records.

### Gate
Answer a set of held-out questions across multiple sources with traceable evidence; evaluate retrieval quality and false assertions.

## Phase 4 — Foundation integration
- ADE can query PIE for project/research context.
- ADE can create and execute GCE workloads where useful.
- Experiments produce standard records/artifacts.
- PIE ingests run reports and outcomes.
- Failure isolation and service-independent operation tested.

### Gate
Demonstrate an end-to-end workflow: research question → plan → experiment/code → execution → analysis → verified report → knowledge retention.

## Phase 5 — Software X-ray
- Repository indexing and language-aware parsing.
- Module/dependency graph.
- Symbol and call graph for supported languages.
- Data-flow views where supported.
- Change impact analysis.
- Interactive graph with search/filter.
- Evidence-linked AI explanation.
- Benchmarks on repositories of increasing size.

**Gate:** accurate structural extraction on declared supported languages; unsupported syntax is disclosed.

## Phase 6 — Procedural Universe
- Procedural terrain/geometry and deterministic generation.
- Infinite/streamed exploration or bounded world MVP.
- Level of detail and GPU generation.
- Seeded reproducibility and editable parameters.
- Visual performance metrics.

**Gate:** exploration remains responsive and world generation can be reproduced from saved seed/configuration.

## Phase 7 — Simulated Society
- Agent state, needs/goals, resource constraints, environment.
- Communication and interactions.
- Population and time progression.
- Observation and experiment controls.
- Metrics for collective outcomes.
- Saved scenarios and replayable experiments.

**Gate:** agents demonstrate non-scripted interaction effects; claims of emergence are supported by controlled scenarios and analysis.

## Phase 8 — Machine Invention
- Formal problem representation and evaluation harness.
- Candidate generation (programs, circuits or mechanisms).
- Search/variation operators.
- Sandboxed evaluation.
- Selection and archive.
- Baseline comparisons.
- Novelty and solution verification.

**Gate:** discovers a functional candidate that passes independently specified tests and beats or matches a baseline under a declared objective.

## Phase 9 — Artificial Physics Discovery
- Rule-space specification.
- Efficient simulation.
- Automated search/optimization.
- Pattern and structure detectors.
- Stability and complexity metrics.
- Controls and reproducibility.

**Gate:** finds a rule configuration producing a target phenomenon not explicitly encoded in the search objective, with reproducible evidence and appropriate controls.

## Phase 10 — Autonomous Digital Organisms
- Persistent agents with internal state.
- Resource constraints and maintenance.
- Sensors and actuators.
- Memory and adaptive strategies.
- Environment and interactions.
- Experiment logging and population analysis.

**Gate:** demonstrate persistent autonomous operation, adaptation to controlled changes, and clear comparison to non-adaptive baselines.

## Cross-phase requirements
Every phase has:
- scope and non-goals;
- testable acceptance criteria;
- design decisions;
- risk review;
- prototype before architecture expansion;
- measured performance;
- user-visible demo;
- limitations and evidence;
- release notes and reproducible setup.

## Reprioritization
A phase may be paused or reordered when a prototype exposes a prerequisite, a compelling independent opportunity, or a poor cost/value ratio. The roadmap is not a sacred scroll.
