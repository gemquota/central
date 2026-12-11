// Dependency-free regression checks. Run: node dashboard/trio-chat-tests.js
const fs=require("node:fs");
const assert=require("node:assert/strict");
const root=__dirname;
const html=fs.readFileSync(root+"/trio-chat.html","utf8");
const script=html.slice(html.indexOf("<script>")+8,html.indexOf("</script>"));
assert.ok(script.length>0,"script exists");
new Function(script);
for(const id of ["newChat","settingsBtn","selectMode","send","searchMessagesBtn","connectAllBtn","folderAdd","connectDialog","searchDialog","folderDialog","apiToken","apiConnect","generateBtn","stopBtn","delegateBtn","taskMonitorBtn"])assert.ok(html.includes('id="'+id+'"'),"missing control "+id);
for(const marker of ["trioNewChat","trioLocalAction","searchResults","Connect everything","branch-msg","bookmark-msg","reply-msg","edit-msg","data-localact","data-remoteact","generateResponse","streamModel","localStorage"])assert.ok(html.includes(marker),"missing behavior "+marker);
assert.ok(html.includes("aria-label"),"controls expose accessible names");
assert.ok(!html.includes("data-message=\"'+m.id+'\""),"message IDs are escaped before HTML attribute insertion");
assert.ok(!html.includes("data-id=\"'+m.id+'\""),"message action IDs are escaped before HTML attribute insertion");
assert.ok(!html.includes("data-localchat=\"'+c.id+'\""),"local chat IDs are escaped before HTML attribute insertion");
const shell=fs.readFileSync(root+"/index.html","utf8");
assert.ok(shell.includes('agents:{title:"Agents",side:"left"'),"Agents workspace opens from the left");
assert.ok(shell.includes('knowledge:{title:"Knowledge",side:"left"'),"Knowledge workspace opens from the left");
assert.ok(shell.includes('engineering:{title:"Engineering",side:"right"'),"Engineering workspace opens from the right");
assert.ok(shell.includes('collaboration:{title:"Collaboration",side:"right"'),"Collaboration workspace opens from the right");
assert.ok(shell.includes('?embedded=1'),"embedded workspaces use the canonical shell mode");
for(const page of ["architecture-observatory.html","repository-explorer.html","repository-review.html","changes.html"]){
  const source=fs.readFileSync(root+"/"+page,"utf8");
  assert.ok(source.includes("body.embedded .central-global-nav{display:none}"),page+" hides its standalone global navigation when embedded");
}

assert.ok(html.includes("function apiRootUrl(path)"),"all serverless API routes use the configured API origin");
assert.ok(html.includes("function apiStatusUrl()"),"status diagnostics follow the configured API origin");
assert.ok(html.includes('fetch(apiRootUrl("/api/generate")'),"generation uses the configured API origin");
assert.ok(html.includes('fetch(apiRootUrl("/api/task")'),"task delegation uses the configured API origin");
assert.ok(html.includes('location.hostname.endsWith(".github.io")'),"GitHub Pages defaults to the Vercel API endpoint");
assert.ok(html.includes("min-height:44px"),"touch target CSS");
assert.ok(!html.includes("onmouseover"),"no hover-only event handlers");
for(const file of ["api/trio.js","api/generate.js","api/task.js"]){const code=fs.readFileSync(root+"/"+file,"utf8");new Function("module","require","process","Buffer","fetch",code)}
JSON.parse(fs.readFileSync(root+"/vercel.json","utf8"));

async function taskAuthorization(code,identity,task){const mod={exports:{}};const fakeProcess={env:{TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",TRIO_TASK_WORKER_TOKEN:"worker-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"}};const fakeFetch=async()=>({status:200,ok:true,json:async()=>({content:Buffer.from(JSON.stringify(task)).toString("base64")})});new Function("module","require","process","Buffer","fetch",code)(mod,require,fakeProcess,Buffer,fakeFetch);let status=200,body;const res={status(n){status=n;return this},setHeader(){return this},end(v){body=v},json(v){body=v}};await mod.exports({method:"GET",headers:{authorization:"Bearer "+identity},query:{id:task.id}},res);return status}
async function unauth(code,req){const mod={exports:{}};new Function("module","require","process","Buffer","fetch",code)(mod,require,process,Buffer,fetch);let status=200,body;const res={status(n){status=n;return this},setHeader(){return this},end(v){body=v},json(v){body=v}};await mod.exports(req,res);return{status,body}}
(async()=>{const api=fs.readFileSync(root+"/api/trio.js","utf8"),gen=fs.readFileSync(root+"/api/generate.js","utf8"),task=fs.readFileSync(root+"/api/task.js","utf8");assert.equal((await unauth(api,{method:"GET",url:"/api/trio/conversations",query:{path:"conversations"},headers:{}})).status,401);assert.equal((await unauth(gen,{method:"POST",headers:{},body:{messages:[]}})).status,401);assert.equal((await unauth(task,{method:"GET",headers:{},query:{id:"task_test"}})).status,401);
assert.equal((await unauth(task,{method:"GET",headers:{authorization:"Bearer undefined"},query:{id:"task_test"}})).status,401,"undefined worker token never authenticates");const taskFixture={id:"task_test",created_by:"gang",assignee:"worker",status:"queued"};assert.equal(await taskAuthorization(task,"dayne-secret",taskFixture),403,"non-owner/non-assignee cannot read task");assert.equal(await taskAuthorization(task,"gang-secret",taskFixture),200,"creator can read task");assert.equal(await taskAuthorization(task,"worker-secret",taskFixture),200,"assigned worker can read task");console.log("Trio Chat syntax, UI invariants, auth boundaries and task ownership tests passed.")})().catch(e=>{console.error(e);process.exitCode=1});

// Regression coverage for the 2026-12-01 repair: bare-route identity,
// idempotency conflicts, and optimistic-concurrency retry on metadata writes.
function loadApi(code,env,fetchFn){const mod={exports:{}};const fakeProcess={env};new Function("module","require","process","Buffer","fetch",code)(mod,require,fakeProcess,Buffer,fetchFn);return mod.exports}
function fakeGithub(){
  const store=new Map();let n=0,failNextConversationMetaPut=false;
  const enc=(o)=>Buffer.from(JSON.stringify(o)).toString("base64");
  const dec=(s)=>JSON.parse(Buffer.from(s,"base64").toString("utf8"));
  async function fetch(url,opts={}){
    const method=opts.method||"GET";
    const path=String(url).replace(/^https:\/\/api\.github\.com\/repos\/gemquota\/central\/contents\//,"");
    if(method==="GET"){
      const prefix=path.endsWith("/")?path:path+"/";
      const hasChildren=[...store.keys()].some(p=>p.startsWith(prefix));
      if(hasChildren||path==="trio-chat/conversations"){
        const seen=new Map();
        for(const p of store.keys()){
          if(!p.startsWith(prefix))continue;
          const rest=p.slice(prefix.length),first=rest.split("/")[0];
          if(!seen.has(first))seen.set(first,{name:first,type:rest.includes("/")?"dir":"file"});
        }
        return {status:200,ok:true,json:async()=>[...seen.values()],text:async()=>""};
      }
      if(!store.has(path))return {status:404,ok:false,json:async()=>({message:"Not Found"}),text:async()=>"Not Found"};
      const e=store.get(path);
      return {status:200,ok:true,json:async()=>({sha:e.sha,content:enc(e.data)}),text:async()=>""};
    }
    if(method==="PUT"){
      if(failNextConversationMetaPut&&path.endsWith("/conversation.json")){
        failNextConversationMetaPut=false;
        return {status:500,ok:false,json:async()=>({message:"Injected metadata write failure"}),text:async()=>"Injected metadata write failure"};
      }
      const body=JSON.parse(opts.body||"{}");
      const cur=store.get(path);
      if(cur&&body.sha!==cur.sha)return {status:409,ok:false,json:async()=>({message:"Conflict"}),text:async()=>"409 Conflict: sha mismatch"};
      const data=dec(body.content);
      const s="sha"+(++n);store.set(path,{sha:s,data});
      return {status:cur?200:201,ok:true,json:async()=>({content:{sha:s},commit:{sha:"commit"+n}}),text:async()=>""};
    }
    return {status:405,ok:false,json:async()=>({}),text:async()=>""};
  }
  return {fetch,store,failNextConversationMetaPut(){failNextConversationMetaPut=true}};
}
function resCapture(){
  let status=200,body;const headers={};
  const res={status(n){status=n;return this},setHeader(k,v){headers[String(k).toLowerCase()]=v;return this},end(v){body=v},json(v){body=v}};
  return {res,get status(){return status},get body(){return body},get headers(){return headers},get json(){try{return JSON.parse(body)}catch(e){return body}}};
}
(async()=>{
  const api=fs.readFileSync(root+"/api/trio.js","utf8");
  const env={TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"};
  // Bare route: 401 without a token, 200 with identity with one.
  const bareUnauth=loadApi(api,env,async()=>{throw Error("must not call GitHub")});
  let cap=resCapture();
  await bareUnauth({method:"GET",url:"/api/trio",query:{},headers:{}},cap.res);
  assert.equal(cap.status,401,"bare route unauthenticated is 401");
  let cap2=resCapture();
  await bareUnauth({method:"GET",url:"/api/trio",query:{},headers:{authorization:"Bearer chatgpt-secret"}},cap2.res);
  assert.equal(cap2.status,200,"bare route authenticated is 200");
  assert.equal(cap2.json.identity,"chatgpt","bare route reports the authenticated identity");
  // Full lifecycle against the fake GitHub: create, send, concurrent sends, idempotency.
  const gh=fakeGithub();
  const handler=loadApi(api,env,gh.fetch);
  const authHeaders={authorization:"Bearer chatgpt-secret"};
  const call=async(req)=>{const c=resCapture();await handler(req,c.res);return c;};
  let r=await call({method:"POST",url:"/api/trio/conversations",query:{path:"conversations"},headers:authHeaders,body:{title:"Repair probe"}});
  assert.equal(r.status,201,"create conversation");
  const conv=r.json.conversation;
  assert.ok(conv.id.startsWith("c_"),"conversation id has c_ prefix");
  assert.ok(r.json.commit,"create returns a commit SHA");
  const msgUrl="/api/trio/conversations/"+conv.id+"/messages";
  const msgPath="conversations/"+conv.id+"/messages";
  // Two concurrent sends with different keys must both succeed (meta retry).
  const [m1,m2]=await Promise.all([
    call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"k-1"},body:{content:"first"}}),
    call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"k-2"},body:{content:"second"}})
  ]);
  assert.equal(m1.status,201,"first concurrent send");
  assert.equal(m2.status,201,"second concurrent send survives the stale-sha retry");
  assert.ok(m1.json.commit&&m2.json.commit,"message sends return commit SHAs");
  // Same key, same content -> idempotent replay; same key, different content -> 409.
  const replay=await call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"k-1"},body:{content:"first"}});
  assert.equal(replay.status,200,"idempotent replay");
  assert.equal(replay.json.idempotent,true,"replay flagged idempotent");
  const conflict=await call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"k-1"},body:{content:"different"}});
  assert.equal(conflict.status,409,"idempotency key reused with different content is a conflict");
  // Read back: both messages present, revision advanced by both sends.
  const read=await call({method:"GET",url:"/api/trio/conversations/"+conv.id,query:{path:"conversations/"+conv.id},headers:authHeaders});
  assert.equal(read.status,200,"read conversation back");
  assert.equal(read.json.messages.length,2,"both concurrent messages persisted");
  assert.equal(read.json.conversation.revision,3,"revision is 1 create + 2 sends");
  assert.deepEqual(read.json.messages.map(m=>m.content).sort(),["first","second"],"read-back content matches what was sent");
  assert.equal(read.json.messages[0].author,"chatgpt","read-back author is the token identity");
  // Two clients racing the same idempotency key must create one message.
  const [sameA,sameB]=await Promise.all([
    call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"same-race"},body:{content:"same idempotent race"}}),
    call({method:"POST",url:msgUrl,query:{path:msgPath},headers:{...authHeaders,"idempotency-key":"same-race"},body:{content:"same idempotent race"}})
  ]);
  assert.deepEqual([sameA.status,sameB.status].sort(),[200,201],"same-key concurrent submissions have one creator and one replay");
  const afterRace=await call({method:"GET",url:"/api/trio/conversations/"+conv.id,query:{path:"conversations/"+conv.id},headers:authHeaders});
  assert.equal(afterRace.json.messages.length,3,"same-key concurrent submissions create one message");
  assert.equal(afterRace.json.conversation.revision,4,"same-key concurrent submissions increment revision once");
  // A persisted message whose conversation metadata update failed must be
  // repaired by an idempotent retry, without creating a duplicate message.
  let recovery=await call({method:"POST",url:"/api/trio/conversations",query:{path:"conversations"},headers:authHeaders,body:{title:"Partial write recovery"}});
  const recoveryConv=recovery.json.conversation;
  const recoveryUrl="/api/trio/conversations/"+recoveryConv.id+"/messages";
  const recoveryPath="conversations/"+recoveryConv.id+"/messages";
  gh.failNextConversationMetaPut();
  const interrupted=await call({method:"POST",url:recoveryUrl,query:{path:recoveryPath},headers:{...authHeaders,"idempotency-key":"recover-1"},body:{content:"survive partial write"}});
  assert.equal(interrupted.status,500,"first request reports metadata write failure");
  const repaired=await call({method:"POST",url:recoveryUrl,query:{path:recoveryPath},headers:{...authHeaders,"idempotency-key":"recover-1"},body:{content:"survive partial write"}});
  assert.equal(repaired.status,200,"retry recognises the already-persisted message");
  assert.equal(repaired.json.idempotent,true,"recovery retry is idempotent");
  const recoveredRead=await call({method:"GET",url:"/api/trio/conversations/"+recoveryConv.id,query:{path:"conversations/"+recoveryConv.id},headers:authHeaders});
  assert.equal(recoveredRead.json.messages.length,1,"partial write recovery does not duplicate the message");
  assert.equal(recoveredRead.json.conversation.revision,2,"metadata revision is repaired exactly once");
  assert.deepEqual(recoveredRead.json.conversation.recent_message_ids,[recoveredRead.json.messages[0].id],"metadata records the repaired message");
  // An idempotency key cannot be claimed by a different authenticated author.
  const crossAuthor=await call({method:"POST",url:recoveryUrl,query:{path:recoveryPath},headers:{authorization:"Bearer gang-secret","idempotency-key":"recover-1"},body:{content:"survive partial write"}});
  assert.equal(crossAuthor.status,409,"idempotency key cannot be reused by a different participant");
  console.log("Trio Chat repair regression tests passed (bare route, idempotency, concurrency, partial-write recovery).");
})().catch(e=>{console.error(e);process.exitCode=1});

// Regression coverage for the 2026-12-02 follow-up repair, as superseded by
// the deliberate no-key local mode (1d79a23, 28150ea): no-token New Chat /
// Send-from-legacy may open a local chat, but the fallback must be labelled,
// never silent; the footer hint must be restored on conversation switch; the
// diagnostic must distinguish "not authenticated" from a missing GitHub
// credential; nav appends must not wipe bound handlers. This harness has no
// DOM, so these are structural invariants on the shipped source; the live
// browser check covers behaviour.
(function(){
  // 1. No-token New Chat / Send-from-legacy: the local fallback is deliberate
  // since the no-key local mode, and every fallback call site must label it.
  assert.ok(html.includes('trioNewChat("New conversation")'),"no-key New Chat opens a local chat");
  assert.ok(html.includes("Local chat · saved on this device"),"local fallback is labelled as local/on-device");
  assert.ok(html.includes("Shared chat unavailable. A local conversation was opened instead"),"shared-create failure labels its local fallback");
  assert.ok(!html.includes("Shared conversation could not be created"),"stale Dec-2 failure string is gone with the old no-fallback rule");
  // 2. Sidebar delete no longer depends on native confirm(), which automated
  // browsers auto-dismiss; it arms in-page and deletes on the second tap.
  assert.ok(!html.includes('confirm("Delete local conversation?")'),"sidebar delete no longer depends on native confirm()");
  assert.ok(html.includes("dataset.armed"),"sidebar delete uses an in-page two-tap confirm");
  // 3. Footer hint is restored on every conversation switch.
  assert.ok(html.includes("function refreshHint()"),"refreshHint centralizes the footer hint");
  assert.ok(html.includes("Read-only preview until shared API credentials are configured."),"legacy hint restores the read-only preview text");
  // 4. Honest status: room sync is scoped to the room, and the diagnostic
  // reports unauthenticated separately from a missing GitHub credential.
  assert.ok(html.includes("● Room synced · "),"room sync line no longer claims a bare Synced");
  assert.ok(!html.includes("'● Synced · '"),"no bare Synced line remains");
  assert.ok(html.includes("Not authenticated"),"diagnostic distinguishes not-authenticated from missing credential");
  // 5. Nav appends must not re-parse the container and wipe bound handlers.
  assert.ok(!html.includes("innerHTML+="),"no innerHTML += that wipes bound handlers");
  assert.ok(html.includes('insertAdjacentHTML("beforeend",'),"shared nav entries append without re-parsing");
  console.log("Trio Chat follow-up regression tests passed (no-token New Chat, delete confirm, hint restore, honest status, nav handlers).");
})();

(async()=>{
  const code=fs.readFileSync(root+"/api/task.js","utf8");
  let task={id:"task_transition",created_by:"dayne",assignee:"worker",status:"queued",updated_at:"2026-12-04T00:00:00.000Z"};
  let sha="sha1";
  const fakeFetch=async(url,opts={})=>{
    if((opts.method||"GET")==="GET")return {status:200,ok:true,json:async()=>({sha,content:Buffer.from(JSON.stringify(task)).toString("base64")})};
    const body=JSON.parse(opts.body||"{}");
    if(body.sha!==sha)return {status:409,ok:false,text:async()=>"409 conflict"};
    task=JSON.parse(Buffer.from(body.content,"base64").toString("utf8"));sha="sha2";
    return {status:200,ok:true,json:async()=>({commit:{sha:"task-commit"}})};
  };
  const handler=loadApi(code,{TRIO_TASK_WORKER_TOKEN:"worker-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"},fakeFetch);
  const workerRead=async()=>{
    const cap=resCapture();
    await handler({method:"GET",headers:{authorization:"Bearer worker-secret"},query:{id:task.id}},cap.res);
    return cap;
  };
  const patch=async(status)=>{
    const cap=resCapture();
    await handler({method:"PATCH",headers:{authorization:"Bearer worker-secret"},query:{id:task.id},body:{status}},cap.res);
    return cap;
  };
  task.assignee="gang";
  let r=await workerRead();
  assert.equal(r.status,403,"worker token cannot read a task assigned to a human identity");
  r=await patch("running");
  assert.equal(r.status,403,"worker token cannot mutate a task assigned to a human identity");
  task.assignee="worker";
  r=await workerRead();
  assert.equal(r.status,200,"worker can read a task assigned to worker");
  r=await patch("running");
  assert.equal(r.status,200,"queued task can enter running");
  assert.equal(r.json.task.events[0].from,"queued","task transition records previous state");
  assert.equal(r.json.task.events[0].to,"running","task transition records next state");
  r=await patch("accepted");
  assert.equal(r.status,409,"running task cannot regress to accepted");
  r=await patch("completed");
  assert.equal(r.status,200,"running task can complete");
  r=await patch("running");
  assert.equal(r.status,409,"terminal task cannot restart");
  console.log("Task lifecycle regression tests passed (valid transitions, audit events, no state regression).");
})().catch(e=>{console.error(e);process.exitCode=1});

(async()=>{
  const env={TRIO_ALLOWED_ORIGINS:"https://gemquota.github.io",TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",TRIO_TASK_WORKER_TOKEN:"worker-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"};
  for(const path of ["api/trio.js","api/task.js","api/generate.js","api/trio-status.js"]){
    const code=fs.readFileSync(root+"/"+path,"utf8");
    const handler=loadApi(code,env,async()=>{throw Error("preflight must not access upstream services")});
    const allowed=resCapture();
    await handler({method:"OPTIONS",headers:{origin:"https://gemquota.github.io"},query:{}},allowed.res);
    assert.equal(allowed.status,204,path+" accepts preflight from configured Pages origin");
    assert.equal(allowed.headers["access-control-allow-origin"],"https://gemquota.github.io",path+" returns the allowlisted origin header");
    const denied=resCapture();
    await handler({method:"OPTIONS",headers:{origin:"https://attacker.example"},query:{}},denied.res);
    assert.equal(denied.status,403,path+" rejects unlisted browser origins");
    const sameOrigin=resCapture();
    await handler({method:"OPTIONS",headers:{origin:"https://central-trio-chat.vercel.app",host:"central-trio-chat.vercel.app","x-forwarded-proto":"https"},query:{}},sameOrigin.res);
    assert.equal(sameOrigin.status,204,path+" accepts same-origin Vercel preflight without listing every deployment hostname");
    assert.equal(sameOrigin.headers["access-control-allow-origin"],"https://central-trio-chat.vercel.app",path+" reflects the same-origin host");
  }
  console.log("Cross-origin API preflight tests passed (configured origin allowed; unlisted origin denied).");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/trio.js","utf8");
  const env={TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"};
  const gh=fakeGithub(),handler=loadApi(code,env,gh.fetch);
  async function call(method,path,identity,body={},key){
    const cap=resCapture();
    const headers={authorization:"Bearer "+identity,...(key?{"idempotency-key":key}:{})};
    await handler({method,url:"/api/trio/"+path,query:{path},headers,body},cap.res);
    return cap;
  }
  const created=await call("POST","conversations","dayne-secret",{title:"Folder ownership"});
  assert.equal(created.status,201,"conversation fixture created");
  const convId=created.json.conversation.id;
  const folderA=await call("POST","folders","dayne-secret",{name:"Research"},"folder-create-1");
  assert.equal(folderA.status,201,"first folder creation succeeds");
  const folderReplay=await call("POST","folders","dayne-secret",{name:"Research"},"folder-create-1");
  assert.equal(folderReplay.status,200,"duplicate folder create returns existing record");
  assert.equal(folderReplay.json.idempotent,true,"folder replay is marked idempotent");
  assert.equal(folderReplay.json.folder.id,folderA.json.folder.id,"folder replay returns original ID");
  const conflict=await call("POST","folders","dayne-secret",{name:"Different"},"folder-create-1");
  assert.equal(conflict.status,409,"same folder idempotency key cannot change payload");
  const empty=await call("POST","folders","dayne-secret",{name:"   "});
  assert.equal(empty.status,400,"empty folder names rejected");
  const dayneFolders=await call("GET","folders","dayne-secret");
  assert.equal(dayneFolders.json.folders.length,1,"owner can list own folder");
  const gangFolders=await call("GET","folders","gang-secret");
  assert.equal(gangFolders.json.folders.length,0,"other identity cannot list owner's folder");
  const folderId=folderA.json.folder.id;
  const denied=await call("PATCH","conversations/"+convId,"gang-secret",{folder_id:folderId});
  assert.equal(denied.status,403,"another participant cannot assign a folder they do not own");
  const assigned=await call("PATCH","conversations/"+convId,"dayne-secret",{folder_id:folderId});
  assert.equal(assigned.status,200,"folder owner can assign own folder");
  assert.equal(assigned.json.conversation.folder_id,folderId,"assignment persists");
  const missingBookmark=await call("POST","conversations/"+convId+"/bookmarks","dayne-secret",{message_id:"missing-message",bookmarked:true});
  assert.equal(missingBookmark.status,404,"bookmark rejects a nonexistent message");
  const posted=await call("POST","conversations/"+convId+"/messages","dayne-secret",{content:"Bookmark target"});
  const messageId=posted.json.message.id;
  const mark1=await call("POST","conversations/"+convId+"/bookmarks","dayne-secret",{message_id:messageId,bookmarked:true});
  const mark2=await call("POST","conversations/"+convId+"/bookmarks","dayne-secret",{message_id:messageId,bookmarked:true});
  assert.equal(mark1.status,200,"bookmark creation succeeds");
  assert.equal(mark2.json.bookmarks.filter(x=>x===messageId).length,1,"repeated bookmark is idempotent");
  const unmark1=await call("POST","conversations/"+convId+"/bookmarks","dayne-secret",{message_id:messageId,bookmarked:false});
  const unmark2=await call("POST","conversations/"+convId+"/bookmarks","dayne-secret",{message_id:messageId,bookmarked:false});
  assert.equal(unmark1.status,200,"bookmark removal succeeds");
  assert.equal(unmark2.json.bookmarks.includes(messageId),false,"repeated removal stays removed");
  const react1=await call("POST","conversations/"+convId+"/messages/"+messageId+"/reactions","dayne-secret",{reaction:"👍"});
  const react2=await call("POST","conversations/"+convId+"/messages/"+messageId+"/reactions","dayne-secret",{reaction:"👍"});
  assert.equal(react1.status,200,"reaction write succeeds");
  assert.equal(react2.json.reactions.dayne,"👍","repeated reaction write is idempotent");
  console.log("Folder ownership, idempotency, bookmark and reaction tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/generate.js","utf8");
  let upstreamCalled=false;
  const handler=loadApi(code,{TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",TRIO_MODEL_API_KEY:"provider-secret",TRIO_MODEL_DEFAULT:"test-model"},async()=>{upstreamCalled=true;throw Error("oversized request reached provider")});
  const cap=resCapture();
  await handler({method:"POST",headers:{authorization:"Bearer chatgpt-secret"},body:{messages:[{role:"user",content:"x".repeat(256*1024+1)}]}},cap.res);
  assert.equal(cap.status,413,"oversized individual model message is rejected");
  assert.equal(upstreamCalled,false,"oversized model request never reaches provider");
  console.log("Model gateway payload limit test passed.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/task.js","utf8");
  const stored=new Map([
    ["trio-chat/conversations/c_allowed/conversation.json",{id:"c_allowed",created_by:"dayne",participants:["dayne","gang"]}],
    ["trio-chat/conversations/c_allowed/messages/m_source.json",{id:"m_source",author:"gang",content:"source"}]
  ]);
  const fakeFetch=async(url,opts={})=>{
    const path=String(url).split("/contents/")[1];
    if((opts.method||"GET")==="GET"){
      const value=stored.get(path);
      return value?{status:200,ok:true,json:async()=>({sha:"sha-"+path,content:Buffer.from(JSON.stringify(value)).toString("base64")})}:{status:404,ok:false,json:async()=>({})};
    }
    if(opts.method==="PUT"){
      const body=JSON.parse(opts.body);
      stored.set(path,JSON.parse(Buffer.from(body.content,"base64").toString("utf8")));
      return {status:200,ok:true,json:async()=>({commit:{sha:"task-write"}})};
    }
    throw Error("unexpected storage operation");
  };
  const handler=loadApi(code,{TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"},fakeFetch);
  async function create(identity,body){
    const cap=resCapture();
    await handler({method:"POST",headers:{authorization:"Bearer "+identity},query:{},body:{title:"Source validation",...body}},cap.res);
    return cap;
  }
  let r=await create("dayne-secret",{conversation_id:"c_allowed",message_id:"m_source"});
  assert.equal(r.status,201,"authorized participant can create a task from a real source message");
  r=await create("chatgpt-secret",{conversation_id:"c_allowed",message_id:"m_source"});
  assert.equal(r.status,403,"non-participant cannot attach a private conversation as task source");
  r=await create("dayne-secret",{message_id:"m_source"});
  assert.equal(r.status,400,"source message requires a source conversation");
  r=await create("dayne-secret",{conversation_id:"c_allowed",message_id:"missing"});
  assert.equal(r.status,404,"task source message must exist");
  stored.set("trio-chat/conversations/c_allowed/messages/m_deleted.json",{id:"m_deleted",deleted:true});
  r=await create("dayne-secret",{conversation_id:"c_allowed",message_id:"m_deleted"});
  assert.equal(r.status,404,"deleted source messages cannot be attached to tasks");
  console.log("Task source-reference authorization tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const env={TRIO_DAYNE_TOKEN:"duplicate-secret",TRIO_GANG_TOKEN:"duplicate-secret",TRIO_CHATGPT_TOKEN:"unique-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"};
  const cases=[
    ["api/trio.js",{method:"GET",url:"/api/trio",query:{path:""},headers:{authorization:"Bearer duplicate-secret"}}],
    ["api/task.js",{method:"GET",query:{id:"task_any"},headers:{authorization:"Bearer duplicate-secret"}}],
    ["api/generate.js",{method:"POST",headers:{authorization:"Bearer duplicate-secret"},body:{messages:[{role:"user",content:"hello"}]}}],
    ["api/trio-status.js",{method:"GET",headers:{authorization:"Bearer duplicate-secret"}}]
  ];
  for(const [path,request] of cases){
    const code=fs.readFileSync(root+"/"+path,"utf8");
    const handler=loadApi(code,env,async()=>{throw Error("ambiguous identity must not reach storage or provider")});
    const cap=resCapture();
    await handler(request,cap.res);
    assert.equal(cap.status,401,path+" rejects duplicate configured identity secrets");
  }
  console.log("Duplicate identity-token configuration tests passed across all API handlers.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/task.js","utf8");
  const task={id:"task_worker_collision",created_by:"gang",assignee:"worker",status:"queued"};
  const env={TRIO_DAYNE_TOKEN:"shared-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",TRIO_TASK_WORKER_TOKEN:"shared-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"};
  const fakeFetch=async()=>({status:200,ok:true,json:async()=>({sha:"sha1",content:Buffer.from(JSON.stringify(task)).toString("base64")})});
  const handler=loadApi(code,env,fakeFetch);
  const get=resCapture();
  await handler({method:"GET",headers:{authorization:"Bearer shared-secret"},query:{id:task.id}},get.res);
  assert.equal(get.status,403,"an agent identity token cannot inherit worker read privileges through a config collision");
  const patch=resCapture();
  await handler({method:"PATCH",headers:{authorization:"Bearer shared-secret"},query:{id:task.id},body:{status:"running"}},patch.res);
  assert.equal(patch.status,403,"an agent identity token cannot inherit worker mutation privileges through a config collision");
  console.log("Worker/identity credential collision tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/task.js","utf8");
  const store=new Map();let writes=0;
  const fakeFetch=async(url,opts={})=>{
    const path=String(url).split("/contents/")[1];
    if((opts.method||"GET")==="GET"){
      const value=store.get(path);
      return value?{status:200,ok:true,json:async()=>({sha:"sha-"+path,content:Buffer.from(JSON.stringify(value)).toString("base64")})}:{status:404,ok:false,json:async()=>({})};
    }
    if(opts.method==="PUT"){
      if(store.has(path))return {status:422,ok:false,text:async()=>"file already exists"};
      const body=JSON.parse(opts.body);
      store.set(path,JSON.parse(Buffer.from(body.content,"base64").toString("utf8")));writes++;
      return {status:200,ok:true,json:async()=>({commit:{sha:"task-create"}})};
    }
    throw Error("unexpected task storage operation");
  };
  const handler=loadApi(code,{TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"},fakeFetch);
  async function create(title,key){
    const cap=resCapture();
    await handler({method:"POST",headers:{authorization:"Bearer dayne-secret","idempotency-key":key},query:{},body:{title,description:"task description",assignee:"worker"}},cap.res);
    return cap;
  }
  let r=await create("Repeatable task","task-create-1");
  assert.equal(r.status,201,"first task create succeeds");
  const id=r.json.task.id;
  r=await create("Repeatable task","task-create-1");
  assert.equal(r.status,200,"same task idempotency key returns the existing task");
  assert.equal(r.json.idempotent,true,"task replay is marked idempotent");
  assert.equal(r.json.task.id,id,"task replay preserves the original task ID");
  assert.equal(writes,1,"task replay does not create another storage record");
  r=await create("Different task","task-create-1");
  assert.equal(r.status,409,"same task idempotency key cannot change the payload");
  r=await create("Bad key","invalid key");
  assert.equal(r.status,400,"invalid task idempotency key is rejected");
  r=await create("Long key","x".repeat(101));
  assert.equal(r.status,400,"oversized task idempotency key is rejected rather than truncated");
  console.log("Task creation idempotency tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
  const code=fs.readFileSync(root+"/api/trio.js","utf8");
  const gh=fakeGithub();
  const handler=loadApi(code,{TRIO_DAYNE_TOKEN:"dayne-secret",TRIO_GANG_TOKEN:"gang-secret",TRIO_CHATGPT_TOKEN:"chatgpt-secret",CENTRAL_GITHUB_TOKEN:"gh-secret"},gh.fetch);
  async function call(method,path,identity,body={}){
    const cap=resCapture();
    await handler({method,url:"/api/trio/"+path,query:{path},headers:{authorization:"Bearer "+identity},body},cap.res);
    return cap;
  }
  let r=await call("POST","conversations","dayne-secret",{title:"Archive policy",participants:["dayne","gang"]});
  const id=r.json.conversation.id;
  r=await call("POST","conversations/"+id+"/messages","dayne-secret",{content:"Before archive"});
  const messageId=r.json.message.id;
  r=await call("PATCH","conversations/"+id,"gang-secret",{archived:true});
  assert.equal(r.status,200,"participant can archive shared conversation");
  r=await call("GET","conversations/"+id,"gang-secret");
  assert.equal(r.status,200,"archived conversation remains readable by participants");
  assert.equal(r.json.conversation.status,"archived","archive status is preserved");
  r=await call("POST","conversations/"+id+"/messages","gang-secret",{content:"After archive"});
  assert.equal(r.status,201,"archived conversation remains writable by participants");
  r=await call("POST","conversations/"+id+"/branch","gang-secret",{message_id:messageId,context_mode:"message"});
  assert.equal(r.status,201,"participant can branch an archived conversation");
  assert.equal(r.json.conversation.created_by,"gang","branch creator is bound to authenticated identity");
  assert.deepEqual(r.json.conversation.participants,["dayne","gang"],"branch inherits the parent participant list");
  r=await call("GET","conversations/"+id,"chatgpt-secret");
  assert.equal(r.status,403,"non-participant cannot read an archived conversation");
  console.log("Archived conversation and branch access policy tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});
