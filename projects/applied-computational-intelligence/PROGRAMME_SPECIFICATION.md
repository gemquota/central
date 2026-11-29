# Programme Specification

## 1. Mission

Develop a coordinated suite of demonstrable systems spanning autonomous software engineering, computational infrastructure, persistent intelligence, and ambitious simulation/discovery applications. The portfolio should generate concrete evidence of technical capability and produce tools that are useful independently.

## 2. Outcomes

### Foundation outcomes
- ADE can complete bounded real engineering tasks with auditable evidence and human approval gates.
- GCE can run interactive GPU workloads with measurable performance, correctness checks, and stable APIs.
- PIE can retain and retrieve useful knowledge with provenance and explicit uncertainty.

### Application outcomes
Each application must have a defined research or user objective, a standalone MVP, quantitative or observable acceptance criteria, and a reproducible demonstration.

## 3. Product boundaries

### ADE
Owns task orchestration, agent execution, workspace lifecycle, tool access, verification, task history, and delivery. It does not own the canonical knowledge store or GPU implementation.

### GCE
Owns compute abstractions, simulation primitives, GPU kernels, scheduling of compute workloads, diagnostics, and rendering integration where needed. It is not a universal application framework.

### PIE
Owns ingestion, canonical knowledge records, retrieval, relationship/provenance tracking, temporal updates, and knowledge APIs. It is not an autonomous executor and does not execute arbitrary tools.

### Applications
Own their domain model, user experience, experiments, and acceptance criteria. They consume foundations through optional interfaces and can operate with reduced capabilities if a service is unavailable.

## 4. Users and modes

Primary user: a technically curious developer/researcher building and evaluating systems.

Modes:
- interactive work, with user steering and approvals;
- unattended bounded tasks, with policy limits, checkpoints and stop conditions;
- research runs, where parameters and evidence are recorded;
- exploratory simulation, where visualization and rapid iteration are prioritized.

## 5. System-wide requirements

1. Each product must build, test, release, and run independently.
2. Shared interfaces must be versioned and documented.
3. Execution must have explicit resource, time, filesystem, network, and permission limits.
4. Every task/run must have an ID, inputs, configuration, version information, and outcome.
5. Evidence must distinguish generated, executed, tested, reviewed, and manually verified states.
6. Failures and incomplete runs must be retained in appropriate logs, not silently converted to success.
7. Reproducibility must be defined per workload; record seed, versions, configuration and hardware where relevant.
8. Observability must expose status, progress, errors, resource usage, and useful diagnostic context.
9. UI must remain responsive and provide actionable feedback.
10. Data export and migration paths must exist before lock-in to proprietary formats.
11. Security controls must be enforced by execution/service boundaries, not UI conventions.
12. A product may adopt a shared service only if its absence does not unnecessarily prevent its core standalone capability.

## 6. Non-goals

- One monolithic platform containing all applications.
- A universal ontology or universal agent framework.
- Autonomous unrestricted access to personal accounts or production systems.
- Self-modifying production code without review and rollback.
- Claims of scientific discovery without reproducible evidence.
- Maximizing agent count as a proxy for capability.
- Building infrastructure before a real use case validates it.

## 7. Success criteria

Programme success is cumulative, not measured by repository count.

- ADE produces verified work on real repositories.
- GCE demonstrates workload-specific performance gains and correctness.
- PIE retrieves relevant, source-grounded knowledge across projects.
- At least two downstream applications demonstrate meaningful foundation reuse without forced coupling.
- Interfaces, tests, releases, and operational documentation allow each product to be used independently.
- Portfolio demos show the actual software running and disclose limitations.

## 8. Governance and decision process

Decisions are recorded as ADRs with context, options, decision, consequences, and revisit triggers. Proposed choices are not considered permanent until validated by a prototype or explicitly accepted. High-impact actions require user approval.

## 9. Status vocabulary

- proposed
- active
- blocked
- deferred
- achieved
- abandoned
- superseded

Use these labels consistently in plans and reports.
