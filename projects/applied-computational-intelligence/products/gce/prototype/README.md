# GCE WebGPU Prototype

This is an initial GPU compute/render proof, not an engine.

## Run
Serve this folder over HTTPS or localhost (WebGPU generally requires a secure context). For example, from this directory:

```sh
python -m http.server 8000
```

Open `http://localhost:8000` in a browser with WebGPU enabled.

## What it tests
- Adapter and device creation
- GPU storage buffer for particle state
- Compute update pass (naive pairwise interactions)
- Render pass drawing particles directly from the GPU buffer
- Population and interaction-strength controls, pause and reset
- Basic adapter/limits diagnostics and frame-rate display

## Caveats
- It has not yet been validated on real hardware.
- The interaction kernel is O(N²); start with 256 or 512 particles.
- No CPU reference, robust benchmark, spatial grid, or export report yet.
- Device/browser support varies. The demo reports initialization failures rather than claiming fallback compute.
