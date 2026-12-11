// Read-only Trio backend diagnostics. Requires a valid identity token and never returns secrets.
const identities={dayne:process.env.TRIO_DAYNE_TOKEN,gang:process.env.TRIO_GANG_TOKEN,chatgpt:process.env.TRIO_CHATGPT_TOKEN};
function applyCors(req,res){
 const origin=req.headers.origin,host=req.headers["x-forwarded-host"]||req.headers.host,protocol=req.headers["x-forwarded-proto"]||"https";
 const sameOrigin=!!origin&&!!host&&origin===protocol+"://"+host,allowed=(process.env.TRIO_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(origin&&!sameOrigin&&!allowed.includes(origin)){res.status(403).end("Origin denied");return false}
 if(origin&&(sameOrigin||allowed.includes(origin))){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin")}
 res.setHeader("Access-Control-Allow-Headers","Authorization,Content-Type,Idempotency-Key");res.setHeader("Access-Control-Allow-Methods","GET,OPTIONS");
 if(req.method==="OPTIONS"){res.status(204).end();return false}return true;
}
module.exports=async function(req,res){if(!applyCors(req,res))return;
 if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return}
 const bearer=(req.headers.authorization||"").replace(/^Bearer /,""),configured=Object.entries(identities).filter(([,v])=>typeof v==="string"&&v.length>0);
 if(new Set(configured.map(([,v])=>v)).size!==configured.length){res.status(401).json({error:"Identity token configuration is ambiguous"});return}
 const who=configured.find(([k,v])=>v===bearer)?.[0];if(!who){res.status(401).json({error:"Valid Trio identity token required"});return}
 const gatewayKey=!!process.env.AI_GATEWAY_API_KEY,modelKey=!!process.env.TRIO_MODEL_API_KEY;
 const provider=(process.env.TRIO_MODEL_PROVIDER|| (gatewayKey?"gateway":"openai")).toLowerCase();
 const result={identity:who,githubCredentialConfigured:!!process.env.CENTRAL_GITHUB_TOKEN,githubRead:"not-tested",modelCredentialConfigured:gatewayKey||modelKey,modelCredentialSource:gatewayKey?"AI_GATEWAY_API_KEY":modelKey?"TRIO_MODEL_API_KEY":null,modelProvider:provider,modelConfigured:!!(process.env["TRIO_MODEL_"+who.toUpperCase()]||process.env.TRIO_MODEL_DEFAULT),checkedAt:new Date().toISOString()};
 if(!result.githubCredentialConfigured){res.status(503).json(result);return}
 try{const r=await fetch("https://api.github.com/repos/gemquota/central",{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",Authorization:"Bearer "+process.env.CENTRAL_GITHUB_TOKEN}});
  result.githubRead=r.ok?"ok":"failed";result.githubStatus=r.status;if(!r.ok)result.githubError=(await r.text()).slice(0,180);res.status(r.ok?200:502).json(result)
 }catch(e){result.githubRead="failed";result.githubError=String(e.message||e).slice(0,180);res.status(502).json(result)}
};
