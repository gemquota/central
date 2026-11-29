# Foundation Product Briefs

## ADE — Autonomous Development Environment

**Problem:** Engineering agents often produce unverified changes, lose context, or lack durable execution/recovery.

**Product:** An agentic development workspace capable of researching, planning, implementing, executing, testing, debugging, and delivering bounded work.

**MVP:** CLI-first; one repository; task graph; tool execution; workspace isolation; bounded agent loop; independent verification; evidence bundle; patch delivery.

**Non-goals initially:** full IDE, unrestricted autonomous production deployment, distributed agent cluster, marketplace, universal workflow DSL.

**Key measures:** task completion rate on benchmark tasks; test pass rate; regression rate; cost/time; human correction burden; evidence completeness; recovery success.

**Primary risks:** unsafe tool execution, false success, flaky evaluations, prompt injection from repositories, excessive retries/cost.

**Gate:** deliver a reviewed patch for a real bounded task with tests and reproducible logs.

---

## GCE — GPU Computational Engine

**Problem:** GPU experimentation is often fragmented, difficult to instrument, and prone to CPU bottlenecks or device-specific failure.

**Product:** Reusable compute and simulation infrastructure with resident data, kernels, diagnostics, profiling and visualisation adapters.

**MVP:** GPU particle workload, spatial neighbour structure, parameter control, renderer, benchmark, CPU reference or invariant tests, exportable run record.

**Non-goals initially:** universal physics engine, multi-GPU cluster, general-purpose rendering engine, exhaustive device compatibility.

**Key measures:** frame/step rate, throughput, memory use, CPU/GPU transfer volume, correctness, stability, device coverage.

**Primary risks:** hardware/browser support, numeric instability, shader complexity, data readback overhead, scope creep.

**Gate:** demonstrate stable interactive workload and documented comparison against a reference/baseline.

---

## PIE — Personal Intelligence Engine

**Problem:** Research and project knowledge is fragmented and difficult to retrieve with provenance across time and sources.

**Product:** Persistent knowledge service with ingestion, structured relationships, temporal records, retrieval and evidence references.

**MVP:** Markdown/text/repository ingestion; keyword retrieval; optional embedding retrieval; stable source/chunk IDs; typed relations; source-grounded answers; update/supersession; export.

**Non-goals initially:** autonomous actions, universal ontology, ingesting every personal account, opaque memory, claims of perfect recall.

**Key measures:** retrieval precision/recall on curated queries, citation accuracy, update correctness, contradiction detection, latency, storage.

**Primary risks:** stale/conflicting facts, privacy, false connections, ingestion noise, overconfident synthesis.

**Gate:** answer held-out cross-source queries with citations and measurable retrieval quality.
