// Durable delegation task records and optional external worker dispatch.
const TOKENS={dayne:process.env.TRIO_DAYNE_TOKEN,gang:process.env.TRIO_GANG_TOKEN,chatgpt:process.env.TRIO_CHATGPT_TOKEN},ROOT="https://api.github.com/repos/gemquota/central/contents/trio-chat/tasks/";
function who(req){const h=req.headers.authorization||'',t=h.startsWith('Bearer ')?h.slice(7):'';for(const [n,v] of Object.entries(TOKENS))if(v&&t===v)return n;return null}
async function repo(path,method="GET",body){const key=process.env.CENTRAL_GITHUB_TOKEN;if(!key)throw Object.assign(Error("GitHub storage credential unavailable"),{status:503});const r=await fetch(ROOT+path,{method,headers:{"Authorization":"Bearer "+key,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});if(r.status===404)return null;if(!r.ok){const e=Error("Storage API "+r.status);e.status=r.status;throw e}return r.json()}
async function read(id){const x=await repo(id+".json");return x?JSON.parse(Buffer.from(x.content,"base64").toString("utf8")):null}
async function save(t){const cur=await repo(t.id+".json");const body={message:"Trio task "+t.id,content:Buffer.from(JSON.stringify(t,null,2)).toString("base64")};if(cur&&cur.sha)body.sha=cur.sha;return repo(t.id+".json","PUT",body)}
async function updateTask(id,mutate){
  for(let attempt=0;attempt<3;attempt++){
    const cur=await repo(id+".json");
    if(!cur)throw Object.assign(Error("Task not found"),{status:404});
    const current=JSON.parse(Buffer.from(cur.content,"base64").toString("utf8"));
    const next=mutate(current);
    const body={message:"Update Trio task "+id,content:Buffer.from(JSON.stringify(next,null,2)).toString("base64"),sha:cur.sha};
    try{
      const saved=await repo(id+".json","PUT",body);
      return {task:next,commit:saved&&saved.commit&&saved.commit.sha};
    }catch(e){
      if(e.status===409&&attempt<2)continue;
      throw e;
    }
  }
  throw Object.assign(Error("Task update conflicted repeatedly"),{status:409});
}
function applyCors(req,res){
 const origin=req.headers.origin;
 const host=req.headers["x-forwarded-host"]||req.headers.host;
 const protocol=req.headers["x-forwarded-proto"]||"https";
 const sameOrigin=!!origin&&!!host&&origin===protocol+"://"+host;
 const allowed=(process.env.TRIO_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(origin&&!sameOrigin&&!allowed.includes(origin)){res.status(403).end("Origin denied");return false}
 if(origin&&(sameOrigin||allowed.includes(origin))){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin")}
 res.setHeader("Access-Control-Allow-Headers","Authorization,Content-Type,Idempotency-Key");
 res.setHeader("Access-Control-Allow-Methods","GET,POST,PATCH,OPTIONS");
 if(req.method==="OPTIONS"){res.status(204).end();return false}
 return true;
}
module.exports=async(req,res)=>{if(!applyCors(req,res))return;const actor=who(req);if(req.method==="GET"){const worker=!!process.env.TRIO_TASK_WORKER_TOKEN&&req.headers.authorization==="Bearer "+process.env.TRIO_TASK_WORKER_TOKEN;if(!actor&&!worker){res.status(401).json({error:"Identity required"});return}const id=req.query.id;if(!id||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)){res.status(400).json({error:"Task id required"});return}try{const t=await read(id);if(!t){res.status(404).json({error:"Task not found"});return}if(worker&&t.assignee!=="worker"){res.status(403).json({error:"Worker is not the assignee for this task"});return}if(actor&&actor!==t.created_by&&actor!==t.assignee){res.status(403).json({error:"Task access denied"});return}res.status(200).json({task:t})}catch(e){res.status(e.status||500).json({error:e.message})}return}
if(req.method==="PATCH"){try{
  const worker=process.env.TRIO_TASK_WORKER_TOKEN&&req.headers.authorization==="Bearer "+process.env.TRIO_TASK_WORKER_TOKEN;
  if(!worker){res.status(403).json({error:"Worker token required"});return}
  const id=req.query.id;
  if(!id||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)){res.status(400).json({error:"Valid task id required"});return}
  const b=req.body||{};
  if(!["accepted","running","completed","failed","cancelled"].includes(b.status)){res.status(400).json({error:"Invalid task status"});return}
  const transitions={queued:["accepted","running","completed","failed","cancelled"],accepted:["running","completed","failed","cancelled"],running:["completed","failed","cancelled"],completed:[],failed:[],cancelled:[]};
  const updated=await updateTask(id,t=>{
    if(t.assignee!=="worker")throw Object.assign(Error("Worker is not the assignee for this task"),{status:403});
    if(t.status!==b.status&&!(transitions[t.status]||[]).includes(b.status))
      throw Object.assign(Error("Invalid task status transition: "+t.status+" -> "+b.status),{status:409});
    if(t.status!==b.status){
      t.events=Array.isArray(t.events)?t.events:[];
      t.events.push({type:"status_changed",from:t.status,to:b.status,actor:"worker",timestamp:new Date().toISOString()});
      t.events=t.events.slice(-100);
      t.status=b.status;
    }
    t.updated_at=new Date().toISOString();
    if(b.result!==undefined)t.result=String(b.result).slice(0,20000);
    if(b.error!==undefined)t.error=String(b.error).slice(0,5000);
    return t;
  });
  res.status(200).json({task:updated.task,commit:updated.commit});return;
}catch(e){res.status(e.status||500).json({error:e.message});return}}if(req.method!=="POST"||!actor){res.status(actor?405:401).json({error:"Authenticated POST required"});return}const b=req.body||{};if(!String(b.title||"").trim()){res.status(400).json({error:"Task title required"});return}const t={id:"task_"+require("crypto").randomUUID().replace(/-/g,""),title:String(b.title).slice(0,200),description:String(b.description||"").slice(0,20000),assignee:["dayne","gang","chatgpt","worker"].includes(b.assignee)?b.assignee:"worker",created_by:actor,created_at:new Date().toISOString(),status:"queued",priority:["low","normal","high"].includes(b.priority)?b.priority:"normal",context:Array.isArray(b.context)?b.context.slice(-12).map(x=>({author:String(x.author||"").slice(0,40),content:String(x.content||"").slice(0,4000),created_at:String(x.created_at||"").slice(0,40)})):[],source_conversation:/^[a-zA-Z0-9_-]{1,80}$/.test(String(b.conversation_id||""))?b.conversation_id:null,source_message:/^[a-zA-Z0-9_-]{1,80}$/.test(String(b.message_id||""))?b.message_id:null};try{await save(t);if(process.env.TRIO_TASK_WORKER_URL){if(!process.env.TRIO_TASK_WORKER_TOKEN){const detail="Worker URL configured but worker token is missing";const updated=await updateTask(t.id,fresh=>{fresh.dispatch_error=detail;fresh.updated_at=new Date().toISOString();return fresh});Object.assign(t,updated.task)}else{const r=await fetch(process.env.TRIO_TASK_WORKER_URL,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+process.env.TRIO_TASK_WORKER_TOKEN},body:JSON.stringify({task:t})});if(r.ok){const workerResponse=await r.json().catch(()=>({}));const updated=await updateTask(t.id,fresh=>{if(fresh.status==="queued")fresh.status="accepted";fresh.worker_response=workerResponse;fresh.updated_at=new Date().toISOString();return fresh});Object.assign(t,updated.task)}else{const detail="Worker returned HTTP "+r.status;const updated=await updateTask(t.id,fresh=>{fresh.dispatch_error=detail;fresh.updated_at=new Date().toISOString();return fresh});Object.assign(t,updated.task)}}}res.status(201).json({task:t})}catch(e){res.status(e.status||500).json({error:e.message})}};
