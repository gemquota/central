# Experiment Standards

## Purpose

Make computational experiments interpretable, reproducible and resistant to self-deception.

## Required run record

Every formal run should record:
- unique run ID;
- experiment and hypothesis;
- software revision;
- configuration and parameter values;
- seed, if applicable;
- environment and hardware;
- start/end time;
- outcome/status;
- metrics;
- artifacts;
- errors and deviations;
- verification method.

## Hypotheses

A hypothesis must specify:
- claim;
- measurable outcome;
- conditions;
- comparison/baseline;
- falsification or failure condition.

Exploratory runs may be hypothesis-free but must be labelled exploratory.

## Baselines and controls

Use baseline comparisons appropriate to the claim. Controls should isolate the factor being tested. Include negative controls when feasible. Do not select only successful runs for reporting.

## Reproducibility

- Preserve exact configurations.
- Pin software revisions and important dependencies.
- Record seeds but do not assume they guarantee deterministic execution.
- Define tolerances for floating-point or hardware-dependent results.
- Preserve failed runs and explain deviations.
- Provide rerun instructions.

## Metrics

Metrics must be operationally defined, units stated, and their limitations documented. Avoid collapsing complex outcomes into a single scalar without justification. Use multiple measures where trade-offs exist.

## Analysis

- Separate observations from interpretations.
- Report sample size and uncertainty where relevant.
- Avoid causal claims without an appropriate design.
- Identify confounders and measurement bias.
- Keep raw outputs or traceable summaries.
- Automated analysis must be inspectable.

## Discovery claims

A discovery claim requires:
1. the phenomenon is not directly encoded as the expected outcome;
2. the candidate is independently validated;
3. the result can be reproduced or its stochastic reliability characterised;
4. appropriate controls and comparisons exist;
5. limitations and alternative explanations are disclosed.

## Run lifecycle

queued → running → completed / failed / cancelled / interrupted. Partial results remain accessible and are not represented as complete. Restarted runs must identify whether they resumed or restarted from scratch.
