// Dependency-free regression checks for Central Next. Run: node dashboard/central-next-tests.js
const fs=require("node:fs");
const assert=require("node:assert/strict");
const root=__dirname;
const html=fs.readFileSync(root+"/central-next.html","utf8");
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(s=>s.trim().length>0);
assert.equal(scripts.length,1,"exactly one inline script block");
const script=scripts[0];
assert.ok(!script.includes("</script"),"inline script contains no closing script tag");
assert.ok(!script.toLowerCase().includes("<script"),"inline script contains no nested script opener");
new Function(script);
for(const id of ["nav","navToggle","backdrop","commandInput","commandBtn","convList","sharedStatus","tokenStatus","identityLine","view","composer","draft","sendBtn","generateBtn","stopBtn","attachBtn","fileInput","mentionBtn","mentionMenu","toolsBtn","toolsMenu","toolsPanel","toolsBody","toolsClose","hint","genStatus","commitBar","commitSelect","commitBtn","selectBtn","bulkBar","bulkCopy","bulkExport","bulkShare","bulkHandoff","bulkDone","newChatBtn","navSearch","navStream","navTasks","navNotes","navActivity","navCompare","navContext","navAbout","connStatus","pageTitle","agentStrip","bottomNav"])assert.ok(html.includes('id="'+id+'"'),"missing control "+id);
for(const marker of ["central-next-v1","trio-api-prefs","apiRootUrl","apiStatusUrl","streamModel","loadSharedList","loadIdentity","loadAgents","loadStream","renderStream","renderTasks","renderNotes","renderActivity","renderContext","renderCompare","renderSearch","renderAbout","logActivity","formatBody","idempotency_key","CentralContext","#/stream","#/chat/","#/shared/","#/notes","#/tasks","#/context","#/activity","#/compare","#/search","#/about","has('embedded')","One store","one stream","one search","one identity"])assert.ok(html.includes(marker),"missing behavior "+marker);
for(const route of ["#/stream","#/chat/","#/tasks","#/notes","#/context","#/activity","#/compare"])assert.ok(html.includes(route),"missing hash route "+route);
// One store: a single localStorage key holds chats, notes, tasks, decisions and activity.
assert.ok(html.includes("store={chats:[],notes:[],tasks:[],decisions:[],activity:[]}"),"single store shape");
assert.ok((html.match(/localStorage\.getItem\(LS_KEY\)/g)||[]).length>=1,"store loads from one key");
assert.ok((html.match(/localStorage\.setItem\(LS_KEY/g)||[]).length>=1,"store saves to one key");
assert.ok(!html.includes("muse-space-v1"),"must not reuse the Muse Space store key");
// Honest-capability invariants: never claim a capability that does not exist.
for(const banned of ["YOUR THOUGHTS","ChatGPT is online","model is connected","always available","live model","100% complete","AI is ready","connected to ChatGPT"])assert.ok(!html.includes(banned),"fake-capability string present: "+banned);
assert.ok(html.includes("No identity token is configured"),"no-token state is stated plainly");
assert.ok(html.includes("does not fake a model reply")||html.includes("never fakes a reply"),"local send honesty is stated");
assert.ok(html.includes("There is no task-list endpoint")||html.includes("no task-list endpoint"),"missing task-list endpoint is stated plainly");
assert.ok(html.includes("No direct ChatGPT connection"),"no direct ChatGPT connection is stated plainly");
assert.ok(html.includes("author \"gang\"")||html.includes("author <b>gang</b>"),"gang/muse identity mapping is stated");
assert.ok(html.includes("min-height:44px"),"touch target CSS");
assert.ok(html.includes(".topbar{flex-wrap:wrap}"),"mobile topbar must wrap so the diagnostics status cannot cover the search box");
assert.ok(!html.includes("onmouseover"),"no hover-only event handlers");
assert.ok(!html.includes("ghp_")&&!/sk-[A-Za-z0-9]{8,}/.test(html),"no hardcoded credential material");
assert.ok(html.includes("--accent:#ff8f7d"),"Central Next ember accent is defined");
assert.ok(!html.includes("--accent:#a78bfa"),"must not reuse the Muse violet accent");
assert.ok(!html.includes("--accent:#8bf0c6"),"must not reuse the Central mint accent");
assert.ok(html.includes('src="./central-context.js"'),"CentralContext bridge is loaded");
// Bottom nav: four zones, rethought as views of one surface.
for(const zone of ["#/stream","#/tasks","#/activity","#/context"])assert.ok(html.includes('data-route="'+zone+'"'),"missing bottom-nav zone "+zone);
assert.ok(html.includes('class="bottomnav"'),"bottom navigation is present");
// New files only: the existing shell and apps must not reference Central Next.
for(const f of ["index.html","trio-chat.html","muse-space.html"]){
 const src=fs.readFileSync(root+"/"+f,"utf8");
 assert.ok(!src.includes("central-next"),f+" must be untouched by the Central Next build");
}
const shell=fs.readFileSync(root+"/index.html","utf8");
assert.ok(shell.includes('data-workspace="agents"')&&shell.includes('data-workspace="knowledge"')&&shell.includes('data-workspace="engineering"')&&shell.includes('data-workspace="collaboration"'),"four bottom navigation tabs unchanged");
console.log("Central Next syntax, UI invariants, one-store/one-stream/one-search/one-identity checks and no-touch constraints passed.");
