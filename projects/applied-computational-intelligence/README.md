# Applied Computational Intelligence

**Status:** Phase 1 underway, ADE proof-of-capability  
**Owner:** gemquota  
**Purpose:** Build a coherent portfolio of independently useful AI engineering, computational, intelligence, and simulation systems that reinforce one another through stable interfaces.

## Thesis

Build the tools that can build, investigate, and improve other tools. The programme comprises three independent foundations and a portfolio of applications. Shared infrastructure is deliberately small; products remain independently testable and deployable.

## Foundations

1. **Autonomous Development Environment (ADE):** research, plan, execute, test, evaluate, debug, and deliver software and experiments with evidence.
2. **GPU Computational Engine (GCE):** reusable GPU compute, simulation, numerical, spatial, and visualisation infrastructure.
3. **Personal Intelligence Engine (PIE):** persistent knowledge, retrieval, relationships, provenance, and cross-project context.

## Applications

- **Simulated Society:** multi-agent environment for studying collective behaviour, institutions, cooperation, communication, and resource dynamics.
- **Procedural Universe:** exploratory procedural world and geometry generation.
- **Software X-ray:** repository structure, dependency/call/data-flow analysis, change impact, and interactive exploration.
- **Machine Invention:** search and automated construction of functional programs, mechanisms, circuits, or computational structures.
- **Artificial Physics Discovery:** controlled search for rule systems that produce stable structures, complexity, and information processing.
- **Autonomous Digital Organisms:** persistent computational agents with internal state, resources, sensors, actuators, memory, and adaptive strategies.

## Principles

- Build and verify working capability before adding architecture.
- Products must demonstrate standalone value before downstream dependencies form.
- Shared interfaces are versioned and minimal.
- No agent may self-certify success without independent evidence.
- Preserve provenance, reproducibility, and failure records.
- Prefer reversible decisions and measured engineering.
- Avoid premature distributed systems, abstractions, frameworks, and dependency accumulation.
- Human oversight is required for destructive actions, secrets, permissions, external publication, and consequential changes.

## Development sequence

Phase 0: Programme specification and contracts.  
Phase 1: ADE proof of capability.  
Phase 2: GCE proof of capability.  
Phase 3: PIE proof of capability.  
Phase 4: Foundation integration.  
Phase 5: Software X-ray.  
Phase 6: Procedural Universe.  
Phase 7: Simulated Society.  
Phase 8: Machine Invention.  
Phase 9: Artificial Physics Discovery.  
Phase 10: Autonomous Digital Organisms.

See [programme specification](PROGRAMME_SPECIFICATION.md), [architecture](ARCHITECTURE.md), [roadmap](DEVELOPMENT_ROADMAP.md), [contracts](INTERFACE_CONTRACTS.md), [engineering standards](ENGINEERING_STANDARDS.md), and [experiment standards](EXPERIMENT_STANDARDS.md).

## Repository strategy

This programme documentation lives in Central under `projects/applied-computational-intelligence/`. Implementation repositories are separate and will be created as each foundation is approved for implementation. This avoids prematurely creating empty repositories and keeps the coordination documentation in its existing home.

## Current phase

**Phase 1: ADE proof-of-capability.** Programme documentation and architecture are established. ADE has a CLI prototype with task/plan execution, an approval-gated patch loop, isolated Git worktrees, provider contract tests, and CI-tested mock repair/retry flows. The real-task gate remains open: a live model must repair a bounded repository issue with reviewed patch and evidence. Existing projects may be evaluated as reusable prior art, but reuse must be justified by inspection and compatibility, not assumed.
