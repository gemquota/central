# GCE Phase 2 Status

## Objective
Demonstrate a real GPU-driven computational workload, with measured correctness and performance, before expanding into a reusable engine.

## Platform hypothesis
Use browser WebGPU as the first target. This provides compute and rendering together and allows direct testing on desktop and Android. This is provisional and must be validated by actual adapter/device results.

## MVP
- WebGPU capability probe and clear unsupported/error states.
- GPU-resident particle state.
- Compute update kernel and GPU render pass.
- CPU reference for correctness.
- Deterministic initialization.
- Controls for population, timestep, interaction, pause and reset.
- Benchmark and exported run metadata.
- Small naive interaction kernel followed by a spatial-grid implementation and scaling comparison.

## Gate
1. Confirm GPU compute is actually executing.
2. Avoid CPU readback in the render loop.
3. Compare CPU/GPU outputs on controlled cases within documented tolerance.
4. Record device/browser, limits, frame time and throughput at repeatable sizes.
5. Run a working demo on at least one real device.
6. Export reproducible experiment configuration and results.

## Risks and constraints
- WebGPU support varies by browser, operating system and device; report actual capability rather than assume.
- Avoid large workloads that trigger device loss/watchdog resets.
- No backend abstraction until a second backend is required.
- No ECS, plugin framework, or generalized engine architecture in the MVP.

## Status
Phase 2 has started. Scope and architecture are recorded. No implementation or hardware result is claimed yet.
