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

### Implemented
- Browser WebGPU adapter/device initialization with explicit unsupported-device and device-loss reporting.
- GPU-resident particle state with ping-pong storage buffers; compute output is rendered directly without per-frame CPU readback.
- Naive all-pairs interaction kernel and particle rendering pipeline.
- Fixed-seed initialization so reset and population comparisons are repeatable.
- Startup WGSL compilation diagnostics via `getCompilationInfo()` and explicit pipeline validation error-scope checks.
- Reset destroys replaced GPU buffers instead of leaking allocations.
- A CPU reference implements the same one-step interaction/update rule.
- An explicit **Validate CPU/GPU** action runs a 32-particle GPU step, copies only that test result to a MAP_READ staging buffer, and compares it against the CPU result (maximum absolute error tolerance: 2e-4). The normal animation/render loop still performs no readback.
- Dashboard preview mirrors the prototype; Pages workflow checks the GCE files and JavaScript syntax.

### Not yet verified
- The latest JavaScript CI validation has not yet been observed; the dashboard deployment workflow has not appeared in the recent Actions run list.
- WGSL compilation and pipeline creation have not been exercised on a real WebGPU implementation.
- No device/browser performance measurements exist.
- The CPU reference and interactive one-step comparison are implemented but have not yet been executed on a real WebGPU device. Benchmark export and spatial-grid acceleration remain outstanding.
- The published Pages preview is not yet confirmed live.

The implementation is therefore an early GPU probe, not a validated engine or a completed phase. The next gate is a successful CI run followed by a real-device shader/runtime check.
