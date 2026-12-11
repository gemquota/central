// Trio model gateway. Provider credentials remain server-side.
const TOKENS={dayne:process.env.TRIO_DAYNE_TOKEN,gang:process.env.TRIO_GANG_TOKEN,chatgpt:process.env.TRIO_CHATGPT_TOKEN};
function identify(req){const h=req.headers.authorization||'',t=h.startsWith('Bearer ')?h.slice(7):'',configured=Object.entries(TOKENS).filter(([,v])=>typeof v==="string"&&v.length>0);if(new Set(configured.map(([,v])=>v)).size!==configured.length)return null;for(const [id,v] of configured)if(t===v)return id;return null}
function applyCors(req,res){
 const origin=req.headers.origin,host=req.headers["x-forwarded-host"]||req.headers.host,protocol=req.headers["x-forwarded-proto"]||"https";
 const sameOrigin=!!origin&&!!host&&origin===protocol+"://"+host,allowed=(process.env.TRIO_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(origin&&!sameOrigin&&!allowed.includes(origin)){res.status(403).end("Origin denied");return false}
 if(origin&&(sameOrigin||allowed.includes(origin))){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin")}
 res.setHeader("Access-Control-Allow-Headers","Authorization,Content-Type,Idempotency-Key");res.setHeader("Access-Control-Allow-Methods","POST,OPTIONS");
 if(req.method==="OPTIONS"){res.status(204).end();return false}return true;
}
function sendError(res,status,error){if(!res.headersSent)res.status(status).json({error});else res.end()}
module.exports=async(req,res)=>{
 if(!applyCors(req,res))return;if(req.method!=="POST"){res.status(405).json({error:"Method not allowed"});return}
 const who=identify(req);if(!who){res.status(401).json({error:"Agent identity token required"});return}
 const gatewayKey=process.env.AI_GATEWAY_API_KEY,providerKey=process.env.TRIO_MODEL_API_KEY||gatewayKey;
 if(!providerKey){res.status(503).json({error:"No model provider credential configured. Set TRIO_MODEL_API_KEY or AI_GATEWAY_API_KEY in the Vercel project environment."});return}
 const b=req.body||{},messages=Array.isArray(b.messages)?b.messages.slice(-80):[];
 const totalChars=messages.reduce((n,m)=>n+(typeof m?.content==="string"?m.content.length:0),0);
 if(messages.some(m=>typeof m?.content==="string"&&m.content.length>256*1024)||totalChars>512*1024){res.status(413).json({error:"Message payload exceeds the 512 KB request limit"});return}
 if(!messages.length||messages.some(m=>!["user","assistant","system"].includes(m.role)||typeof m.content!=="string")){res.status(400).json({error:"Valid messages required"});return}
 const allowed=(process.env.TRIO_MODEL_CHOICES||"").split(",").map(x=>x.trim()).filter(Boolean);
 const model=(b.model&&allowed.includes(b.model)?b.model:null)||process.env["TRIO_MODEL_"+who.toUpperCase()]||process.env.TRIO_MODEL_DEFAULT;
 if(!model){res.status(503).json({error:"No model configured. Set TRIO_MODEL_DEFAULT (and optionally TRIO_MODEL_DAYNE, TRIO_MODEL_GANG, or TRIO_MODEL_CHATGPT)."});return}
 const configuredProvider=(process.env.TRIO_MODEL_PROVIDER||"").toLowerCase();
 const provider=configuredProvider||(gatewayKey?"gateway":"openai");
 const ctrl=new AbortController();res.on("close",()=>{if(!res.writableEnded)ctrl.abort()});
 try{
  let url,headers,payload;
  if(provider==="anthropic"){
   url=process.env.TRIO_MODEL_ENDPOINT||"https://api.anthropic.com/v1/messages";
   headers={"x-api-key":providerKey,"anthropic-version":"2023-06-01","content-type":"application/json"};
   const system=messages.filter(m=>m.role==="system").map(m=>m.content).join("\n");
   payload={model,max_tokens:Math.min(Number(b.max_tokens)||4096,8192),stream:true,system,messages:messages.filter(m=>m.role!=="system")};
  }else if(provider==="openai"||provider==="gateway"){
   url=process.env.TRIO_MODEL_ENDPOINT||(provider==="gateway"?"https://ai-gateway.vercel.sh/v1/chat/completions":"https://api.openai.com/v1/chat/completions");
   headers={"Authorization":"Bearer "+providerKey,"Content-Type":"application/json"};
   payload={model,messages,stream:true,max_tokens:Math.min(Number(b.max_tokens)||4096,8192)};
  }else{res.status(400).json({error:"Unsupported TRIO_MODEL_PROVIDER. Use gateway, openai, or anthropic."});return}
  const upstream=await fetch(url,{method:"POST",headers,body:JSON.stringify(payload),signal:ctrl.signal});
  if(!upstream.ok){const detail=(await upstream.text()).slice(0,500);sendError(res,upstream.status,"Model provider returned HTTP "+upstream.status+": "+detail);return}
  res.writeHead(200,{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-cache, no-transform","Connection":"keep-alive","X-Accel-Buffering":"no"});
  const reader=upstream.body.getReader(),decoder=new TextDecoder();let buf="";
  const emit=(line)=>{line=line.trim();if(!line.startsWith("data:"))return;const data=line.slice(5).trim();if(data==="[DONE]"){res.write("data: [DONE]\n\n");return}
   try{const j=JSON.parse(data);const text=provider==="anthropic"?(j.delta&&j.delta.text||""):(j.choices&&j.choices[0]&&j.choices[0].delta&&j.choices[0].delta.content||"");if(text)res.write("data: "+JSON.stringify({text})+"\n\n");if(j.type==="message_stop")res.write("data: [DONE]\n\n")}catch(e){}
  };
  while(true){const {done,value}=await reader.read();if(done)break;buf+=decoder.decode(value,{stream:true});let cut;while((cut=buf.indexOf("\n"))>=0){const line=buf.slice(0,cut);buf=buf.slice(cut+1);emit(line)}}
  if(buf.trim())emit(buf);res.end();
 }catch(e){if(e.name==="AbortError"){if(!res.writableEnded)res.end();return}sendError(res,500,e.message||"Model generation failed")}
};
