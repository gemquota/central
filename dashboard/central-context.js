/* Central cross-workspace context bridge.
 * Same-origin only. Carries references and small excerpts, never credentials or whole documents.
 */
(function () {
  'use strict';
  var VERSION = 1, CHANNEL = 'central:context', current = null, listeners = new Set();
  var isChild = window.parent !== window, allowedOrigin = window.location.origin;
  function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max || 500) : ''; }
  function normalize(input) {
    if (!input || typeof input !== 'object') return null;
    var kind = clean(input.kind, 40), id = clean(input.id, 500);
    if (!kind || !id) return null;
    return { kind:kind, id:id, title:clean(input.title,180), workspace:clean(input.workspace,40),
      agent:clean(input.agent,100), repository:clean(input.repository,120), revision:clean(input.revision,80),
      url:clean(input.url,1000), excerpt:clean(input.excerpt,1200), createdAt:new Date().toISOString() };
  }
  function emit(context) {
    current = context;
    listeners.forEach(function (fn) { try { fn(context); } catch (error) { console.error('Central context listener failed',error); } });
    window.dispatchEvent(new CustomEvent('central:context',{detail:context}));
  }
  function send(target,message) {
    if (target && target.postMessage) target.postMessage(Object.assign({channel:CHANNEL,version:VERSION},message),allowedOrigin);
  }
  function frame() { var el=document.getElementById('chatWorkspace'); return el && el.contentWindow; }
  function publish(input) {
    var context=normalize(input); if (!context) return false; emit(context);
    if (isChild) send(window.parent,{type:'context:publish',context:context});
    else send(frame(),{type:'context:set',context:context});
    return true;
  }
  function clear() {
    emit(null);
    if (isChild) send(window.parent,{type:'context:clear'}); else send(frame(),{type:'context:clear'});
  }
  function request() { if (isChild) send(window.parent,{type:'context:request'}); }
  function subscribe(fn) {
    if (typeof fn!=='function') return function(){};
    listeners.add(fn); fn(current); return function(){listeners.delete(fn);};
  }
  window.addEventListener('message',function(event){
    if(event.origin!==allowedOrigin || !event.data || event.data.channel!==CHANNEL || event.data.version!==VERSION) return;
    var message=event.data;
    if(message.type==='context:request' && !isChild) send(frame(),{type:'context:set',context:current});
    else if(message.type==='context:publish' && !isChild){
      var context=normalize(message.context);
      if(context){emit(context);if(event.source!==frame())send(frame(),{type:'context:set',context:context});}
    } else if(message.type==='context:set') emit(normalize(message.context));
    else if(message.type==='context:clear') emit(null);
  });
  window.CentralContext={version:VERSION,publish:publish,clear:clear,request:request,subscribe:subscribe,getCurrent:function(){return current;}};
  if(isChild){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',request,{once:true});else request();}
})();