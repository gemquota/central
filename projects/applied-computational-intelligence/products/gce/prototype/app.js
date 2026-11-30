const canvas=document.querySelector("#canvas"), status=document.querySelector("#status");
const countEl=document.querySelector("#count"), strengthEl=document.querySelector("#strength");
const pauseBtn=document.querySelector("#pause"), resetBtn=document.querySelector("#reset");
const log=(s)=>status.textContent=s;
if(!navigator.gpu){log("WebGPU unavailable. Use a supported browser/device with WebGPU enabled.");throw new Error("WebGPU unavailable")}
let adapter,device,context,format,pipeline,computePipeline,buffer,nextBuffer,count=512,paused=false,last=0,frames=0,fps=0,reportAt=0;
const computeWGSL=`
struct Particle { pos: vec2f, vel: vec2f };
struct Params { count:u32, dt:f32, strength:f32, pad:f32 };
@group(0) @binding(0) var<storage,read_write> particles:array<Particle>;
@group(0) @binding(1) var<uniform> params:Params;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3u){
 let i=id.x; if(i>=params.count){return;}
 let p=src[i]; var force=vec2f(0.0);
 for(var j=0u;j<params.count;j++){
  if(j==i){continue;}
  let d=src[j].pos-p.pos; let r2=dot(d,d)+0.001;
  let r=sqrt(r2);
  if(r<0.22){force+=normalize(d)*(0.22-r)*0.8;}
  else if(r<0.65){force+=normalize(d)*params.strength*(r-0.22)*0.025;}
 }
 var v=p.vel+force*params.dt;
 v*=0.999;
 let speed=length(v); if(speed>0.35){v=v*0.35/speed;}
 var pos=p.pos+v*params.dt;
 if(pos.x< -1.0 || pos.x>1.0){v.x=-v.x;pos.x=clamp(pos.x,-1.0,1.0);}
 if(pos.y< -1.0 || pos.y>1.0){v.y=-v.y;pos.y=clamp(pos.y,-1.0,1.0);}
 dst[i].pos=pos;dst[i].vel=v;
}`;
const renderWGSL=`
struct Particle { pos:vec2f, vel:vec2f };
@group(0) @binding(0) var<storage,read> src:array<Particle>;
struct Out{@builtin(position) pos:vec4f,@location(0) color:vec4f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->Out{
 let p=src[ii].pos;
 let corners=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.));
 let c=corners[vi]*vec2f(0.006,0.009);
 var o:Out;o.pos=vec4f(p+c,0.,1.);
 let sp=clamp(length(src[ii].vel)*2.5,0.,1.);
 o.color=vec4f(0.25+sp*0.55,0.65+sp*0.25,1.0,1.);return o;
}
@fragment fn fs(i:Out)->@location(0) vec4f{return i.color;}
`;
function initParticles(n){
 const data=new Float32Array(n*4);
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*.92;
 data[i*4]=Math.cos(a)*r;data[i*4+1]=Math.sin(a)*r;
 data[i*4+2]=(Math.random()-.5)*.12;data[i*4+3]=(Math.random()-.5)*.12;}
 buffer=device.createBuffer({size:data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
 device.queue.writeBuffer(buffer,0,data);count=n;createPipelines();
}
function createPipelines(){
 const cmod=device.createShaderModule({code:computeWGSL});
 const rmod=device.createShaderModule({code:renderWGSL});
 computePipeline=device.createComputePipeline({layout:"auto",compute:{module:cmod,entryPoint:"main"}});
 pipeline=device.createRenderPipeline({layout:"auto",vertex:{module:rmod,entryPoint:"vs"},fragment:{module:rmod,entryPoint:"fs",targets:[{format}]},primitive:{topology:"triangle-list"}});
}
const paramsBuffer=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});\nconst paramsBytes=new ArrayBuffer(16),paramsU32=new Uint32Array(paramsBytes),paramsF32=new Float32Array(paramsBytes);
function frame(now){
 if(!paused){
  const dt=Math.min((now-last)/1000||0.016,0.033);last=now;
  paramsU32[0]=count;paramsF32[1]=dt;paramsF32[2]=Number(strengthEl.value)/100;paramsF32[3]=0;device.queue.writeBuffer(paramsBuffer,0,paramsBytes);
  const encoder=device.createCommandEncoder();const cpass=encoder.beginComputePass();
  cpass.setPipeline(computePipeline);cpass.setBindGroup(0,device.createBindGroup({layout:computePipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}},{binding:1,resource:{buffer:nextBuffer}},{binding:2,resource:{buffer:paramsBuffer}}]}));
  cpass.dispatchWorkgroups(Math.ceil(count/64));cpass.end();
  const view=context.getCurrentTexture().createView();const rpass=encoder.beginRenderPass({colorAttachments:[{view,clearValue:{r:.025,g:.04,b:.065,a:1},loadOp:"clear",storeOp:"store"}]});
  rpass.setPipeline(pipeline);rpass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]}));
  rpass.draw(6,count);rpass.end();device.queue.submit([encoder.finish()]);
 }
 frames++;if(now-reportAt>=1000){fps=frames;frames=0;reportAt=now;status.textContent=`GPU compute+render active\\nParticles: ${count} | FPS: ${fps} | Strength: ${strengthEl.value}%\\nAdapter: ${JSON.stringify(adapter.info??{})}`;}
 requestAnimationFrame(frame);
}
function resize(){const dpr=Math.min(device.limits.maxTextureDimension2D,window.devicePixelRatio||1);canvas.width=Math.max(1,Math.floor(canvas.clientWidth*dpr));canvas.height=Math.max(1,Math.floor(canvas.clientHeight*dpr));}
try{
 adapter=await navigator.gpu.requestAdapter();if(!adapter)throw Error("No WebGPU adapter returned");
 device=await adapter.requestDevice();device.lost.then(info=>log("GPU device lost: "+info.message+"\nReload to reinitialize."));
 context=canvas.getContext("webgpu");format=navigator.gpu.getPreferredCanvasFormat();
 context.configure({device,format,alphaMode:"opaque"});
 resize();window.addEventListener("resize",resize);initParticles(count);
 device.addEventListener("uncapturederror",e=>log("GPU validation error: "+e.error.message));
 pauseBtn.onclick=()=>{paused=!paused;pauseBtn.textContent=paused?"Resume":"Pause"};
 resetBtn.onclick=()=>initParticles(Number(countEl.value));countEl.onchange=()=>initParticles(Number(countEl.value));
 log("GPU device created. Adapter: "+JSON.stringify(adapter.info??{})+"\nLimits: "+JSON.stringify({maxBufferSize:device.limits.maxBufferSize,maxComputeWorkgroupsPerDimension:device.limits.maxComputeWorkgroupsPerDimension})+"\nParticle count: "+count+"\nCompute and render pipelines initialized. No CPU readback in frame loop.");
 requestAnimationFrame(frame);
}catch(e){log("WebGPU initialization failed: "+e.message+"\n"+e.stack);console.error(e)}
