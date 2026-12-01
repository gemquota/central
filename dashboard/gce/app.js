const canvas = document.querySelector("#canvas");
const status = document.querySelector("#status");
const countEl = document.querySelector("#count");
const strengthEl = document.querySelector("#strength");
const pauseBtn = document.querySelector("#pause");
const resetBtn = document.querySelector("#reset");

if (!navigator.gpu) {
  status.textContent = "WebGPU unavailable. Use a supported browser/device with WebGPU enabled.";
  throw new Error("WebGPU unavailable");
}

let adapter, device, context, format, renderPipeline, computePipeline;
let currentBuffer, nextBuffer, count = 512, paused = false;
let resetGeneration = 0;
let previousFrame = 0, reportAt = 0, frames = 0;

const computeWGSL = `
struct Particle { pos: vec2f, vel: vec2f };
struct Params { count: u32, dt: f32, strength: f32, pad: f32 };
@group(0) @binding(0) var<storage, read> src: array<Particle>;
@group(0) @binding(1) var<storage, read_write> dst: array<Particle>;
@group(0) @binding(2) var<uniform> params: Params;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= params.count) { return; }
  let p = src[i];
  var force = vec2f(0.0);
  for (var j = 0u; j < params.count; j++) {
    if (j == i) { continue; }
    let d = src[j].pos - p.pos;
    let r = sqrt(dot(d, d) + 0.001);
    if (r < 0.22) {
      force += normalize(d) * (0.22 - r) * 0.8;
    } else if (r < 0.65) {
      force += normalize(d) * params.strength * (r - 0.22) * 0.025;
    }
  }
  var v = (p.vel + force * params.dt) * 0.999;
  let speed = length(v);
  if (speed > 0.35) { v *= 0.35 / speed; }
  var pos = p.pos + v * params.dt;
  if (pos.x < -1.0 || pos.x > 1.0) { v.x = -v.x; pos.x = clamp(pos.x, -1.0, 1.0); }
  if (pos.y < -1.0 || pos.y > 1.0) { v.y = -v.y; pos.y = clamp(pos.y, -1.0, 1.0); }
  dst[i].pos = pos;
  dst[i].vel = v;
}
`;

const renderWGSL = `
struct Particle { pos: vec2f, vel: vec2f };
@group(0) @binding(0) var<storage, read> particles: array<Particle>;
struct Out { @builtin(position) pos: vec4f, @location(0) color: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Out {
  let p = particles[ii].pos;
  let corners = array<vec2f, 6>(
    vec2f(-1.,-1.), vec2f(1.,-1.), vec2f(-1.,1.),
    vec2f(-1.,1.), vec2f(1.,-1.), vec2f(1.,1.)
  );
  let c = corners[vi] * vec2f(0.006, 0.009);
  var o: Out;
  o.pos = vec4f(p + c, 0., 1.);
  let sp = clamp(length(particles[ii].vel) * 2.5, 0., 1.);
  o.color = vec4f(0.25 + sp * 0.55, 0.65 + sp * 0.25, 1.0, 1.);
  return o;
}
@fragment fn fs(i: Out) -> @location(0) vec4f { return i.color; }
`;



let paramsBuffer, paramsBytes, paramsU32, paramsF32;

function createParticles(n) {
  // Fixed seed makes reset/population comparisons reproducible.
  let state = 0x6d2b79f5;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.92;
    data[i * 4] = Math.cos(angle) * radius;
    data[i * 4 + 1] = Math.sin(angle) * radius;
    data[i * 4 + 2] = (random() - 0.5) * 0.12;
    data[i * 4 + 3] = (random() - 0.5) * 0.12;
  }
  const bytes = data.byteLength;
  currentBuffer?.destroy();
  nextBuffer?.destroy();
  currentBuffer = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  nextBuffer = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(currentBuffer, 0, data);
  device.queue.writeBuffer(nextBuffer, 0, data);
  count = n;
  resetGeneration++;
  previousFrame = 0;
}

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
  canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
}

function frame(now) {
  if (!paused) {
    const dt = previousFrame ? Math.min((now - previousFrame) / 1000, 0.033) : 0.016;
    previousFrame = now;
    paramsU32[0] = count;
    paramsF32[1] = dt;
    paramsF32[2] = Number(strengthEl.value) / 100;
    paramsF32[3] = 0;
    device.queue.writeBuffer(paramsBuffer, 0, paramsBytes);

    const encoder = device.createCommandEncoder();
    const compute = encoder.beginComputePass();
    compute.setPipeline(computePipeline);
    compute.setBindGroup(0, device.createBindGroup({
      layout: computePipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: currentBuffer } },
        { binding: 1, resource: { buffer: nextBuffer } },
        { binding: 2, resource: { buffer: paramsBuffer } }
      ]
    }));
    compute.dispatchWorkgroups(Math.ceil(count / 64));
    compute.end();

    const render = encoder.beginRenderPass({
      colorAttachments: [{
        view: context.getCurrentTexture().createView(),
        clearValue: { r: 0.025, g: 0.04, b: 0.065, a: 1 },
        loadOp: "clear", storeOp: "store"
      }]
    });
    render.setPipeline(renderPipeline);
    render.setBindGroup(0, device.createBindGroup({
      layout: renderPipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: nextBuffer } }]
    }));
    render.draw(6, count);
    render.end();
    device.queue.submit([encoder.finish()]);
    [currentBuffer, nextBuffer] = [nextBuffer, currentBuffer];
  }

  frames++;
  if (now - reportAt >= 1000) {
    status.textContent = "GPU compute + render active\nParticles: " + count +
      " | FPS: " + frames + " | Strength: " + strengthEl.value + "%" +
      " | Seed: 0x6d2b79f5 | Reset: " + resetGeneration +
      "\nAdapter: " + JSON.stringify(adapter.info ?? {});
    frames = 0;
    reportAt = now;
  }
  requestAnimationFrame(frame);
}

try {
  adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error("No WebGPU adapter returned");
  device = await adapter.requestDevice();
  device.lost.then(info => {
    status.textContent = "GPU device lost: " + info.message + "\nReload to initialize again.";
  });
  device.addEventListener("uncapturederror", event => {
    status.textContent = "GPU validation error: " + event.error.message;
  });
  context = canvas.getContext("webgpu");
  format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });

  const computeModule = device.createShaderModule({ label: "GCE particle compute", code: computeWGSL });
  const renderModule = device.createShaderModule({ label: "GCE particle render", code: renderWGSL });
  const shaderReports = await Promise.all([
    computeModule.getCompilationInfo(),
    renderModule.getCompilationInfo()
  ]);
  const shaderErrors = shaderReports.flatMap((report, shaderIndex) =>
    report.messages.filter(message => message.type === "error").map(message =>
      (shaderIndex === 0 ? "Compute" : "Render") + " WGSL line " + message.lineNum +
      ":" + message.linePos + " " + message.message
    )
  );
  if (shaderErrors.length) throw new Error("WGSL compilation failed:\\n" + shaderErrors.join("\\n"));

  device.pushErrorScope("validation");
  computePipeline = device.createComputePipeline({
    layout: "auto", compute: { module: computeModule, entryPoint: "main" }
  });
  renderPipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module: renderModule, entryPoint: "vs" },
    fragment: { module: renderModule, entryPoint: "fs", targets: [{ format }] },
    primitive: { topology: "triangle-list" }
  });
  const pipelineError = await device.popErrorScope();
  if (pipelineError) throw new Error("Pipeline validation failed: " + pipelineError.message);
  paramsBuffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  paramsBytes = new ArrayBuffer(16);
  paramsU32 = new Uint32Array(paramsBytes);
  paramsF32 = new Float32Array(paramsBytes);

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  createParticles(Number(countEl.value));
  pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? "Resume" : "Pause"; };
  resetBtn.onclick = () => createParticles(Number(countEl.value));
  countEl.onchange = () => createParticles(Number(countEl.value));
  reportAt = performance.now();
  status.textContent = "WGSL compiled; pipelines validated. Starting GPU compute/render. Fixed seed: 0x6d2b79f5.";
  requestAnimationFrame(frame);
} catch (error) {
  status.textContent = "WebGPU initialization failed: " + error.message + "\n" + error.stack;
  console.error(error);
}
