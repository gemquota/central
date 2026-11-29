# Application Product Briefs

## Simulated Society

**Objective:** Study multi-agent collective behaviour in a configurable environment.  
**Core model:** agents, internal state, goals/constraints, resources, communication, environment and interactions.  
**MVP:** small population, resource dynamics, agent interactions, scenario controls, observable metrics, run records.  
**Foundation use:** ADE develops/evaluates; GCE accelerates population/environment workloads; PIE retains research and run findings.  
**Risk:** overclaiming emergence, expensive agent cognition, opaque metrics.  
**Gate:** controlled scenarios demonstrate collective effects that differ from independent-agent baseline.

## Procedural Universe

**Objective:** Interactive procedural environments that support exploration and reproducible generation.  
**MVP:** seeded terrain/geometry generation, camera/navigation, level of detail, editable parameters and save/export.  
**Foundation use:** GCE for generation/compute; ADE for development and benchmarking.  
**Risk:** generation quality, infinite-world streaming complexity, rendering bottlenecks.  
**Gate:** responsive exploration with reproducible seeds and performance instrumentation.

## Software X-ray

**Objective:** Make unfamiliar repositories understandable through structural analysis and visual navigation.  
**MVP:** supported-language parsing, file/module graph, symbol index, dependency/call graph, search, change-impact view and evidence-linked explanations.  
**Foundation use:** PIE for repository knowledge/context; ADE for automated analysis and maintenance. GPU visualisation is optional.  
**Risk:** parser coverage, misleading inferred call/data flow, graph overload.  
**Gate:** accurate extraction on a declared benchmark set, explicit coverage gaps, useful navigation and tested impact analysis.

## Machine Invention

**Objective:** Automatically search for functional computational structures under a formal evaluation.  
**MVP:** one domain (choose program synthesis, circuits, or mechanisms), representation, candidate generation, sandboxed evaluation, search, archive and independent tests.  
**Foundation use:** ADE for experiment loops; GCE for parallel evaluation where suitable.  
**Risk:** reward hacking, trivial solutions, expensive search, novelty claims.  
**Gate:** discover a candidate passing independent validation and outperforming baseline search under a declared benchmark.

## Artificial Physics Discovery

**Objective:** Explore rule systems that produce specified measurable properties such as stable structures, pattern formation, persistence or information processing.  
**MVP:** bounded rule space, simulation, parameter/rule search, detection metrics, controls and reproducible results.  
**Foundation use:** GCE for simulation/search; ADE for automated experiments and analysis.  
**Risk:** objective inadvertently encodes target, selection bias, non-reproducibility, unfalsifiable interpretations.  
**Gate:** identify and reproduce a nontrivial behaviour with controls and transparent evidence.

## Autonomous Digital Organisms

**Objective:** Investigate persistent adaptive computational entities operating under constraints.  
**MVP:** agents with internal state, resource budgets, sensors, actions, memory, environment, survival/maintenance and adaptation; controlled baseline.  
**Foundation use:** GCE for large-scale environments; PIE for knowledge; ADE for design and experiments.  
**Risk:** anthropomorphic interpretation, uncontrolled complexity, circular metrics, excessive scope.  
**Gate:** demonstrate persistent operation and measurable adaptation to controlled environmental change, compared against non-adaptive baseline.
