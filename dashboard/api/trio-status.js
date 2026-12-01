// Read-only Trio backend diagnostics. Requires a valid identity token and never returns secrets.
const identities={dayne:process.env.TRIO_DAYNE_TOKEN,gang:process.env.TRIO_GANG_TOKEN,chatgpt:process.env.TRIO_CHATGPT_TOKEN};
module.exports=async function(req,res){
 if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return}
 const bearer=(req.headers.authorization||"").replace(/^Bearer /,"");
 const who=Object.entries(identities).find(([k,v])=>v&&v===bearer)?.[0];
 if(!who){res.status(401).json({error:"Valid Trio identity token required"});return}
 const result={identity:who,githubCredentialConfigured:!!process.env.CENTRAL_GITHUB_TOKEN,githubRead:"not-tested",checkedAt:new Date().toISOString()};
 if(!result.githubCredentialConfigured){res.status(503).json(result);return}
 try{
  const r=await fetch("https://api.github.com/repos/gemquota/central",{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",Authorization:"Bearer "+process.env.CENTRAL_GITHUB_TOKEN}});
  result.githubRead=r.ok?"ok":"failed";
  result.githubStatus=r.status;
  if(!r.ok)result.githubError=(await r.text()).slice(0,180);
  res.status(r.ok?200:502).json(result);
 }catch(e){result.githubRead="failed";result.githubError=String(e.message||e).slice(0,180);res.status(502).json(result)}
};
