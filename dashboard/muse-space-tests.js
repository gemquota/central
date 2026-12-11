// Dependency-free regression checks for Muse Space. Run: node dashboard/muse-space-tests.js
const fs=require("node:fs");
const assert=require("node:assert/strict");
const root=__dirname;
const html=fs.readFileSync(root+"/muse-space.html","utf8");
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(s=>s.trim().length>0);
assert.equal(scripts.length,1,"exactly one inline script block");
const script=scripts[0];
assert.ok(!script.includes("</script"),"inline script contains no closing script tag");
assert.ok(!script.toLowerCase().includes("<script"),"inline script contains no nested script opener");
new Function(script);
for(const id of ["nav","navToggle","backdrop","localList","sharedList","refreshSharedBtn","sharedStatus","tokenStatus","identityLine","view","composer","draft","sendBtn","generateBtn","stopBtn","attachBtn","fileInput","mentionBtn","mentionMenu","toolsBtn","toolsMenu","toolsPanel","toolsBody","toolsClose","attachList","hint","genStatus","commitBar","commitSelect","commitBtn","selectBtn","bulkBar","bulkCopy","bulkExport","bulkShare","bulkHandoff","bulkDone","newChatBtn","navSearch","navNotes","navTasks","navCompare","navContext","contextBar","contextTitle","contextSource","contextClear","connStatus","pageTitle"])assert.ok(html.includes('id="'+id+'"'),"missing control "+id);
for(const marker of ["muse-space-v1","trio-api-prefs","apiRootUrl","apiStatusUrl","streamModel","loadSharedList","loadIdentity","renderNotes","renderTasks","renderContext","renderCompare","formatBody","idempotency_key","CentralContext","#/chat/","#/shared/","#/notes","#/tasks","#/context","#/compare","has('embedded')","body.embedded .central-global-nav{display:none}"])assert.ok(html.includes(marker),"missing behavior "+marker);
for(const route of ["#/chat/","#/shared/","#/notes","#/tasks","#/context","#/compare"])assert.ok(html.includes(route),"missing hash route "+route);
// Honest-capability invariants: never claim a capability that does not exist.
for(const banned of ["YOUR THOUGHTS","ChatGPT is online","model is connected","always available","live model","100% complete","AI is ready","connected to ChatGPT"])assert.ok(!html.includes(banned),"fake-capability string present: "+banned);
assert.ok(html.includes("No identity token is configured"),"no-token state is stated plainly");
assert.ok(html.includes("does not fake a model reply")||html.includes("never fakes a reply"),"local send honesty is stated");
assert.ok(html.includes("There is no task-list endpoint")||html.includes("no task-list endpoint"),"missing task-list endpoint is stated plainly");
assert.ok(html.includes("No direct ChatGPT connection"),"no direct ChatGPT connection is stated plainly");
assert.ok(html.includes("author \"gang\"")||html.includes("author <b>gang</b>"),"gang/muse identity mapping is stated");
assert.ok(html.includes("min-height:44px"),"touch target CSS");
assert.ok(!html.includes("onmouseover"),"no hover-only event handlers");
assert.ok(!html.includes("ghp_")&&!/sk-[A-Za-z0-9]{8,}/.test(html),"no hardcoded credential material");
assert.ok(html.includes("--accent:#a78bfa")||html.includes("--accent: #a78bfa"),"Muse violet accent is defined");
assert.ok(html.includes('src="./central-context.js"'),"CentralContext bridge is loaded");
// Shell integration: the ONLY shell change is the agents tab, pageRenderer entry, and names map.
const shell=fs.readFileSync(root+"/index.html","utf8");
assert.ok(shell.includes('["muse-space","Muse Space"]'),"shell agents tab lists Muse Space");
assert.ok(shell.includes('"muse-space":function(){return embeddedPage("Muse Space"'),"shell pageRenderer embeds Muse Space");
assert.ok(shell.includes('"muse-space":"Muse Space"'),"shell names map includes Muse Space");
assert.ok(shell.includes('data-workspace="agents"')&&shell.includes('data-workspace="knowledge"')&&shell.includes('data-workspace="engineering"')&&shell.includes('data-workspace="collaboration"'),"four bottom navigation tabs unchanged");
const trio=fs.readFileSync(root+"/trio-chat.html","utf8");
assert.ok(trio.includes('href="./muse-space.html"'),"Trio Chat rail links to Muse Space");
assert.ok(trio.includes('>Muse Space<'),"Trio Chat rail link is labelled Muse Space");
// Agent workspace: schema, goals, journals, collections.
const goals=JSON.parse(fs.readFileSync(root+"/../agents/muse/goals/goals.json","utf8"));
assert.equal(goals.schema_version,"1.0","goals schema version");
assert.equal(goals.agent_id,"muse","goals agent_id");
assert.deepEqual(goals.goals.map(g=>g.id),["M-001","M-002","M-003"],"Muse goals M-001..M-003");
for(const g of goals.goals){assert.ok(g.title&&g.title.trim(),"goal title");assert.ok(["immediate","short_term","medium_term","long_term","ongoing"].includes(g.horizon),"goal horizon");assert.ok(["proposed","active","blocked","deferred","achieved","abandoned","superseded"].includes(g.status),"goal status");assert.ok(typeof g.priority==="string"&&g.priority,"goal priority explicit")}
const events=fs.readFileSync(root+"/../agents/muse/history/events.jsonl","utf8").trim().split("\n").map(l=>JSON.parse(l));
assert.ok(events.length>=1&&events[0].id&&events[0].timestamp&&events[0].type,"history event record");
const decisions=fs.readFileSync(root+"/../agents/muse/history/decisions.jsonl","utf8").trim().split("\n").map(l=>JSON.parse(l));
assert.ok(decisions.length>=1&&decisions[0].id&&decisions[0].timestamp&&decisions[0].decision,"history decision record");
assert.equal(decisions[0].status,"proposed","Muse Space decision is proposed, not claimed done");
const inbox=fs.readFileSync(root+"/../agents/muse/inbox/messages.jsonl","utf8").trim().split("\n").filter(Boolean).map(l=>JSON.parse(l));
for(const m of inbox){assert.ok(m.message_id&&m.recipient&&m.status,"inbox record fields")}
const coll=JSON.parse(fs.readFileSync(root+"/../agents/muse/collections/index.json","utf8"));
assert.ok(Array.isArray(coll.collections)&&coll.collections.length>0,"collections index");
const identity=fs.readFileSync(root+"/../agents/muse/character/identity.md","utf8");
assert.ok(identity.includes("gang")&&identity.includes("muse"),"identity states the gang/muse mapping");
assert.ok(identity.includes("No direct connection to ChatGPT")||identity.includes("no direct connection to ChatGPT"),"identity states the ChatGPT limit");
console.log("Muse Space syntax, UI invariants, shell integration, honesty checks and agent workspace tests passed.");
