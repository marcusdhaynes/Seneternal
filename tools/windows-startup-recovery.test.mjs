import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const code=readFileSync('apps/web/src-tauri/src/windows_startup_recovery.js','utf8');
function fixture({before,after,elapsed=500,duplicate=false}={}){
  let time=0,count=0;const timers=[];
  const window={};window.top=window;
  const document={readyState:'complete',body:{childElementCount:0,textContent:''},scripts:[],getElementById:()=>null};
  const location={href:'http://tauri.localhost/',origin:'http://tauri.localhost',reload(){count++;}};
  const ctx={window,document,location,performance:{now:()=>time},setTimeout:(fn,delay)=>{assert.equal(delay,500);timers.push(fn)},console:{info(){}}};
  before?.(ctx);runInNewContext(code,ctx);after?.(ctx);time=elapsed;
  for(const fn of timers){fn();if(duplicate)fn();}
  return count;
}
assert.equal(fixture({duplicate:true}),1);
assert.equal(fixture({elapsed:3001}),0);assert.equal(fixture({elapsed:449}),0);assert.equal(fixture({elapsed:NaN}),0);
for(const change of [c=>c.location.href+='?x',c=>c.location.href+='#!',c=>c.location.href='https://external.example/',c=>c.location.origin='null',c=>c.window.top={},c=>c.document.readyState='loading',c=>c.document.body=null,c=>c.document.body.childElementCount=1,c=>c.document.body.textContent='normal content',c=>c.document.getElementById=()=>({}),c=>c.document.scripts.push({}),c=>delete c.document.scripts]){
  assert.equal(fixture({before:change}),0);assert.equal(fixture({after:change}),0);
}
console.log('PASS fixed local blank guard: once only, deadline, normal content, root/scripts, origin, frame, readiness and missing-check negatives');
