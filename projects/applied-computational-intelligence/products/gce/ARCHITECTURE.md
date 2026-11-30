# GCE Initial Architecture

## Vertical slice
Browser host → WebGPU adapter/device → storage buffers → compute pass → render pass → canvas.

CPU responsibilities: configuration, deterministic seed/reference, UI, device diagnostics, benchmark orchestration and export.
GPU responsibilities: particle state updates and drawing. Particle state remains GPU-resident between compute and render.

## Initial kernel
Particles hold position and velocity. Use a bounded timestep, deterministic initialization and a clearly specified interaction. Begin with naive O(N²) interactions at small sizes to establish a correctness baseline, then implement a spatial grid and compare scaling.

## Validation
- CPU reference starts from the same state and uses the same timestep.
- Small workloads permit controlled GPU/CPU comparisons.
- Numerical tolerance is documented; floating-point equality is not assumed.
- Timestamp queries are used only if supported. Otherwise report wall-clock timings with limitations.
- Capture device, browser, API limits, configuration and fallback details.

## Performance progression
1. Verify compute and render passes.
2. Benchmark N=256, 512, 1024, expanding cautiously.
3. Implement spatial acceleration.
4. Compare performance and scaling.
5. Tune workgroup sizes based on measurements.

## Safety and failure handling
Handle unavailable adapters, device creation failures, validation errors and device loss. Provide reset and conservative default workload limits. Never silently claim GPU execution if a CPU fallback is used.
