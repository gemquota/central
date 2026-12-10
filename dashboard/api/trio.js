// Central Trio API. Credentials are server-only environment variables.
const REPO="gemquota/central",BASE="https://api.github.com/repos/"+REPO+"/contents/";
const AUTHOR_TOKENS={dayne:process.env.TRIO_DAYNE_TOKEN,gang:process.env.TRIO_GANG_TOKEN,chatgpt:process.env.TRIO_CHATGPT_TOKEN};
const MAX_BODY=256*1024;
const headers={"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
function json(res,status,data){res.status(status).setHeader("Content-Type","application/json; charset=utf-8");res.end(JSON.stringify(data))}
function auth(req){const h=req.headers.authorization||'';const token=h.startsWith('Bearer ')?h.slice(7):'';const configured=Object.entries(AUTHOR_TOKENS).filter(([,value])=>typeof value==="string"&&value.length>0);if(new Set(configured.map(([,value])=>value)).size!==configured.length)return null;for(const [name,value] of configured){if(token===value)return name}return null}
async function gh(path,method="GET",body){if(!process.env.CENTRAL_GITHUB_TOKEN)throw Object.assign(Error("Server GitHub credential is not configured"),{status:503});const r=await fetch(BASE+path,{method,headers:{...headers,"Authorization":"Bearer "+process.env.CENTRAL_GITHUB_TOKEN,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});if(r.status===404)return null;if(!r.ok){const e=Error("GitHub API "+r.status+": "+(await r.text()).slice(0,300));e.status=r.status;throw e}return r.json()}
async function readFile(path){const x=await gh(path);if(!x)return null;return JSON.parse(Buffer.from(x.content,'base64').toString('utf8'))}
async function putFile(path,data,sha){const body={message:'Trio API: '+path.split('/').pop(),content:Buffer.from(JSON.stringify(data,null,2)).toString('base64')};if(sha)body.sha=sha;return gh(path,'PUT',body)}
async function listDir(path){return (await gh(path))||[]}
async function messagesFor(id){const files=await listDir("trio-chat/conversations/"+id+"/messages");const out=[];for(const f of files.filter(x=>x.name.endsWith(".json")).sort((a,b)=>a.name.localeCompare(b.name))){const m=await readFile("trio-chat/conversations/"+id+"/messages/"+f.name);if(m&&!m.deleted)out.push(m)}return out}
function validId(id){return /^[a-zA-Z0-9_-]{1,80}$/.test(id)}
function cleanTitle(t){return String(t||"New conversation").trim().slice(0,160)||"New conversation"}
async function ensureDirCommit(path){/* GitHub Contents API creates directories implicitly when writing files. */}
function errWithStatus(message,status){const e=Error(message);e.status=status;return e}
// Write a JSON file with optimistic-concurrency retry. On a 409 (stale sha)
// the current file is re-read, the mutation re-applied, and the PUT retried
// (up to 3 attempts). mutate(current) receives the freshly-read JSON (null
// when the file does not exist yet) and returns the JSON to store. Returns
// {data, commit} where commit is the GitHub commit SHA of the write.
async function putJsonWithRetry(path,mutate,attempts){
  attempts=attempts||3;
  let lastErr=null;
  for(let i=0;i<attempts;i++){
    const cur=await gh(path);
    let data=null;
    if(cur){
      try{data=JSON.parse(Buffer.from(cur.content,'base64').toString('utf8'))}
      catch(e){throw errWithStatus('Stored data is corrupt: '+path,502)}
    }
    const next=mutate(data,!!cur);
    try{
      const r=await putFile(path,next,cur&&cur.sha);
      return {data:next,commit:r&&r.commit&&r.commit.sha};
    }catch(e){
      lastErr=e;
      if(e.status===409&&i<attempts-1)continue;
      throw e;
    }
  }
  throw lastErr;
}
module.exports=async function(req,res){
 const origin=req.headers.origin;
 const host=req.headers["x-forwarded-host"]||req.headers.host;
 const protocol=req.headers["x-forwarded-proto"]||"https";
 const sameOrigin=!!origin&&!!host&&origin===protocol+"://"+host;
 const allowed=(process.env.TRIO_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(origin&&!sameOrigin&&!allowed.includes(origin)){res.status(403).end("Origin denied");return}
 if(origin&&(sameOrigin||allowed.includes(origin))){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin")}
 res.setHeader("Access-Control-Allow-Headers","Authorization,Content-Type,Idempotency-Key");
 res.setHeader("Access-Control-Allow-Methods","GET,POST,PATCH,DELETE,OPTIONS");
 if(req.method==="OPTIONS"){res.status(204).end();return}
 const who=auth(req);
 const route=(req.query&&req.query.path)||((req.url||'').split('?')[0].split('/').slice(3).join('/'));
 const path=Array.isArray(route)?route.join('/'):route;
 const parts=path.split('/').filter(Boolean);
 try{
  // Bare route: identifies the API and the authenticated identity, so a
  // probe of the API root reports auth state instead of a misleading 404.
  if(parts.length===0){
    if(!who)return json(res,401,{error:"Authentication required"});
    return json(res,200,{status:"ok",identity:who,routes:["conversations","search","folders"]});
  }
  if(parts[0]==="search"&&parts.length===1&&req.method==="GET"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const q=String(req.query.q||"").toLowerCase().slice(0,200);
    if(!q)return json(res,200,{results:[]});
    const dirs=await listDir("trio-chat/conversations"),results=[];
    for(const d of dirs.filter(x=>x.type==="dir")){
      const c=await readFile("trio-chat/conversations/"+d.name+"/conversation.json");
      if(!c||!(c.created_by===who||(c.participants||[]).includes(who)))continue;
      if(c.title.toLowerCase().includes(q))results.push({conversation:c,message:null});
      for(const m of await messagesFor(c.id))if((m.content||"").toLowerCase().includes(q))results.push({conversation:c,message:{id:m.id,author:m.author,content:m.content.slice(0,300),created_at:m.created_at}});
    }
    return json(res,200,{results:results.slice(0,100)});
  }
  if(parts[0]==="folders"&&parts.length===1&&req.method==="GET"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const f=await readFile("trio-chat/folders.json");
    // Folder metadata is user-owned even though the backing repository is shared.
    return json(res,200,{folders:(f||[]).filter(folder=>folder.created_by===who)});
  }
  if(parts[0]==="folders"&&parts.length===1&&req.method==="POST"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const name=String(req.body?.name||"").trim().slice(0,80);
    if(!name)return json(res,400,{error:"Folder name is required"});
    const idem=String(req.headers["idempotency-key"]||req.body?.idempotency_key||"").slice(0,100);
    if(idem&&!/^[a-zA-Z0-9_-]{1,100}$/.test(idem))return json(res,400,{error:"Invalid idempotency key"});
    const idemHash=idem?require("crypto").createHash("sha256").update(who+":"+idem).digest("hex"):null;
    const folder={id:"f_"+require("crypto").randomUUID().replace(/-/g,""),name,created_by:who,created_at:new Date().toISOString(),...(idemHash?{idempotency_hash:idemHash}:{})};
    const saved=await putJsonWithRetry("trio-chat/folders.json",(old)=>{
      const folders=old||[];
      if(idemHash){
        const existing=folders.find(x=>x.created_by===who&&x.idempotency_hash===idemHash);
        if(existing){
          if(existing.name!==name)throw errWithStatus("Idempotency key already used with a different folder name",409);
          return folders;
        }
      }
      folders.push(folder);return folders;
    });
    const result=saved.data.find(x=>x.id===folder.id)||saved.data.find(x=>idemHash&&x.created_by===who&&x.idempotency_hash===idemHash);
    return json(res,result.id===folder.id?201:200,{folder:result,idempotent:result.id!==folder.id,commit:saved.commit});
  }
  if(req.method==="GET"&&parts[0]==="conversations"&&parts.length===1){
    if(!who)return json(res,401,{error:"Authentication required"});
    const dirs=await listDir("trio-chat/conversations");
    const conversations=[];
    for(const d of dirs.filter(x=>x.type==="dir")){
      const c=await readFile("trio-chat/conversations/"+d.name+"/conversation.json");
      if(c&&(c.created_by===who||(c.participants||[]).includes(who)))conversations.push(c);
    }
    return json(res,200,{conversations:conversations.sort((a,b)=>(b.updated_at||"").localeCompare(a.updated_at||"")),revision:null});
  }
  if(req.method==="POST"&&parts[0]==="conversations"&&parts.length===1){
    if(!who)return json(res,401,{error:"Valid Trio identity token required"});
    const b=req.body||{};
    const id="c_"+require("crypto").randomUUID().replace(/-/g,"");
    const now=new Date().toISOString();
    const c={id,title:cleanTitle(b.title),created_at:now,updated_at:now,created_by:who,participants:Array.isArray(b.participants)?[...new Set([who,...b.participants.filter(x=>["dayne","gang","chatgpt"].includes(x))])]:["dayne","gang","chatgpt"],status:"active",instructions:String(b.instructions||"").slice(0,10000),revision:1};
    const saved=await putFile("trio-chat/conversations/"+id+"/conversation.json",c);
    return json(res,201,{conversation:c,commit:saved&&saved.commit&&saved.commit.sha});
  }
  if(parts[0]!=="conversations"||!validId(parts[1]))return json(res,404,{error:"Route not found"});
  const id=parts[1];
  if(!who)return json(res,401,{error:"Authentication required"});
  const metaPath="trio-chat/conversations/"+id+"/conversation.json",c=await readFile(metaPath);
  if(!c)return json(res,404,{error:"Conversation not found"});
  if(c.created_by!==who&&!(c.participants||[]).includes(who))return json(res,403,{error:"Access denied"});
  if(req.method==="GET"&&parts.length===2)return json(res,200,{conversation:c,messages:await messagesFor(id)});
  if(req.method==="PATCH"&&parts.length===2){
    if(!who)return json(res,401,{error:"Authentication required"});
    const b=req.body||{};
    const requestedFolderId=b.folder_id===undefined?"":String(b.folder_id||"");
    const ownedFolders=requestedFolderId?((await readFile("trio-chat/folders.json"))||[]):[];
    const saved=await putJsonWithRetry(metaPath,(fresh)=>{
      if(!fresh)throw errWithStatus("Conversation not found",404);
      if(b.title)fresh.title=cleanTitle(b.title);
      if(typeof b.archived==="boolean")fresh.status=b.archived?"archived":"active";
      if(typeof b.pinned==="boolean")fresh.pinned=b.pinned;
      if(b.folder_id!==undefined){
        const folderId=String(b.folder_id||"");
        if(folderId&&!/^f_[a-zA-Z0-9_-]{1,80}$/.test(folderId))throw errWithStatus("Invalid folder ID",400);
        if(folderId&&!ownedFolders.some(folder=>folder.id===folderId&&folder.created_by===who))
          throw errWithStatus("Folder not found or access denied",403);
        fresh.folder_id=folderId||null;
      }
      fresh.updated_at=new Date().toISOString();
      fresh.revision=(fresh.revision||0)+1;
      return fresh;
    });
    return json(res,200,{conversation:saved.data,commit:saved.commit});
  }
  if(req.method==="DELETE"&&parts.length===2){
    if(!who)return json(res,401,{error:"Authentication required"});
    const saved=await putJsonWithRetry(metaPath,(fresh)=>{
      if(!fresh)throw errWithStatus("Conversation not found",404);
      fresh.status="archived";fresh.updated_at=new Date().toISOString();return fresh;
    });
    return json(res,200,{conversation:saved.data,archived:true,commit:saved.commit});
  }
  if(parts[2]==="messages"&&parts.length===3&&req.method==="GET")return json(res,200,{messages:await messagesFor(id)});
  if(parts[2]==="messages"&&parts.length===3&&req.method==="POST"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const b=req.body||{},content=String(b.content||"");
    if(!content.trim()||content.length>MAX_BODY)return json(res,400,{error:"Message must be non-empty and <=256 KB"});
    const idem=(req.headers["idempotency-key"]||b.idempotency_key||"").toString().slice(0,100);
    const mid=idem?idem.replace(/[^a-zA-Z0-9_-]/g,"_"):"m_"+require("crypto").randomUUID().replace(/-/g,"");
    if(!validId(mid))return json(res,400,{error:"Invalid idempotency key"});
    const m={id:mid,author:who,created_at:new Date().toISOString(),content,reply_to:b.reply_to||null};
    const mp="trio-chat/conversations/"+id+"/messages/"+mid+".json";
    // The message file is the source of truth. The conversation metadata update
    // is a recoverable index touch: a retry after a partial failure repairs it.
    // Keep a bounded deduplication window so idempotent replays do not inflate
    // the conversation revision while avoiding unbounded metadata growth.
    const existing=await readFile(mp);
    let created=false;
    let savedMsg={data:existing,commit:null};
    const validateReplay=(fresh)=>{
      if(fresh.author!==who||fresh.content!==content||(fresh.reply_to||null)!==(m.reply_to||null))
        throw errWithStatus("Idempotency key already used with a different message",409);
    };
    if(existing){
      validateReplay(existing);
    }else{
      savedMsg=await putJsonWithRetry(mp,(fresh)=>{
        if(fresh){validateReplay(fresh);created=false;return fresh;}
        created=true;return m;
      });
    }
    const message=savedMsg.data;
    const savedMeta=await putJsonWithRetry(metaPath,(fresh)=>{
      if(!fresh)throw errWithStatus("Conversation not found",404);
      const recent=Array.isArray(fresh.recent_message_ids)?fresh.recent_message_ids:[];
      if(!recent.includes(message.id)){
        fresh.recent_message_ids=[...recent,message.id].slice(-256);
        if(!fresh.updated_at||message.created_at>fresh.updated_at)fresh.updated_at=message.created_at;
        fresh.revision=(fresh.revision||0)+1;
      }
      return fresh;
    });
    return json(res,created?201:200,{message,idempotent:!created,revision:savedMeta.data.revision,commit:savedMsg.commit||savedMeta.commit});
  }
  if(parts[2]==="bookmarks"&&parts.length===3&&req.method==="POST"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const b=req.body||{},message_id=String(b.message_id||"");
    if(!validId(message_id))return json(res,400,{error:"Valid message ID required"});
    const targetMessage=await readFile("trio-chat/conversations/"+id+"/messages/"+message_id+".json");
    if(!targetMessage||targetMessage.deleted)return json(res,404,{error:"Message not found"});
    const saved=await putJsonWithRetry(metaPath,(fresh)=>{
      if(!fresh)throw errWithStatus("Conversation not found",404);
      fresh.bookmarks=fresh.bookmarks||{};fresh.bookmarks[who]=fresh.bookmarks[who]||[];
      if(b.bookmarked)fresh.bookmarks[who]=[...new Set([...fresh.bookmarks[who],message_id])];
      else fresh.bookmarks[who]=fresh.bookmarks[who].filter(x=>x!==message_id);
      return fresh;
    });
    return json(res,200,{bookmarks:saved.data.bookmarks[who],commit:saved.commit});
  }
  if(parts[2]==="messages"&&parts.length===4&&(req.method==="PATCH"||req.method==="DELETE")){
    if(!validId(parts[3]))return json(res,400,{error:"Invalid message ID"});
    if(!who)return json(res,401,{error:"Authentication required"});
    const mp="trio-chat/conversations/"+id+"/messages/"+parts[3]+".json",m=await readFile(mp);
    if(!m)return json(res,404,{error:"Message not found"});
    if(m.author!==who)return json(res,403,{error:"Only the author can edit or delete this message"});
    let newContent=null;
    if(req.method==="PATCH"){
      newContent=String(req.body?.content||"");
      if(!newContent.trim()||newContent.length>MAX_BODY)return json(res,400,{error:"Content must be non-empty and <=256 KB"});
    }
    const savedMsg=await putJsonWithRetry(mp,(fresh)=>{
      if(!fresh)throw errWithStatus("Message not found",404);
      if(fresh.author!==who)throw errWithStatus("Only the author can edit or delete this message",403);
      if(req.method==="PATCH"){
        fresh.revisions=fresh.revisions||[];
        fresh.revisions.push({edited_at:new Date().toISOString(),content:fresh.content});
        fresh.content=newContent;fresh.updated_at=new Date().toISOString();
      }else{
        fresh.deleted=true;fresh.deleted_at=new Date().toISOString();
      }
      return fresh;
    });
    const savedMeta=await putJsonWithRetry(metaPath,(fresh)=>{
      if(!fresh)throw errWithStatus("Conversation not found",404);
      fresh.updated_at=new Date().toISOString();return fresh;
    });
    return json(res,200,{message:savedMsg.data,commit:savedMsg.commit});
  }
  if(parts[2]==="messages"&&parts.length===5&&parts[4]==="reactions"&&req.method==="POST"){
    if(!validId(parts[3]))return json(res,400,{error:"Invalid message ID"});
    if(!who)return json(res,401,{error:"Authentication required"});
    const mp="trio-chat/conversations/"+id+"/messages/"+parts[3]+".json",m=await readFile(mp);
    if(!m)return json(res,404,{error:"Message not found"});
    const reaction=String(req.body?.reaction||"").slice(0,16);
    if(!reaction)return json(res,400,{error:"Reaction required"});
    const saved=await putJsonWithRetry(mp,(fresh)=>{
      if(!fresh)throw errWithStatus("Message not found",404);
      fresh.reactions=fresh.reactions||{};fresh.reactions[who]=reaction;return fresh;
    });
    return json(res,200,{reactions:saved.data.reactions,commit:saved.commit});
  }
  if(parts[2]==="branch"&&parts.length===3&&req.method==="POST"){
    if(!who)return json(res,401,{error:"Authentication required"});
    const b=req.body||{},all=await messagesFor(id),idx=all.findIndex(m=>m.id===b.message_id);
    if(idx<0)return json(res,404,{error:"Branch source message not found"});
    const mode=["message","context","full"].includes(b.context_mode)?b.context_mode:"context";
    const context=mode==="message"?[all[idx]]:mode==="full"?all:all.slice(0,idx+1);
    if(context.length>120)return json(res,413,{error:"Branch context exceeds 120 messages; choose a smaller context mode"});
    const now=new Date().toISOString(),childId="c_"+require("crypto").randomUUID().replace(/-/g,"");
    const child={id:childId,title:cleanTitle(b.title||"Branch: "+all[idx].content.slice(0,50)),created_at:now,updated_at:now,created_by:who,participants:c.participants,status:"active",parent_conversation_id:id,parent_message_id:all[idx].id,branch_context_mode:mode,revision:1};
    // Copy context messages first, then write the child conversation record
    // last, so a mid-branch failure leaves orphaned message files (invisible
    // to the list) instead of a visible half-populated conversation.
    for(const source of context){
      const copy={...source,id:"ctx_"+require("crypto").randomUUID().replace(/-/g,""),source_message_id:source.id,branch_context:true};
      await putFile("trio-chat/conversations/"+childId+"/messages/"+copy.id+".json",copy);
    }
    const savedChild=await putFile("trio-chat/conversations/"+childId+"/conversation.json",child);
    return json(res,201,{conversation:child,context_messages:context.length,commit:savedChild&&savedChild.commit&&savedChild.commit.sha});
  }
  return json(res,405,{error:"Method not allowed"});
 }catch(e){return json(res,e.status||500,{error:e.message||"Internal error"})}
};
