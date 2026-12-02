// Real production relay integration smoke check. Runs on GitHub-hosted CI.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
const endpoint='https://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer';
const origin='https://seneternal.com';
const room='table-'+randomBytes(8).toString('hex');
const a={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')};
const b={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')};
async function call(path,identity,extra={},expected=200){
 const r=await fetch(endpoint+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({room,kind:'sandbox',seat:0,name:'CI relay check',...identity,...extra}),signal:AbortSignal.timeout(25000)});
 const data=await r.json();
 assert.equal(r.status,expected,path+': '+JSON.stringify(data).slice(0,250));
 assert.equal(r.headers.get('access-control-allow-origin'),origin);
 return data;
}
const health=await fetch(endpoint+'/health',{headers:{Origin:origin},signal:AbortSignal.timeout(25000)});
assert.equal(health.status,200);
assert.equal((await health.json()).version,'supabase-1');
const preflight=await fetch(endpoint+'/join',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'},signal:AbortSignal.timeout(15000)});
assert.equal(preflight.status,204);
assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
await call('join',b,{},400); // no silent recreation of missing legacy tables
const first=await call('join',a,{create:true});
assert.equal(first.seat,0);
try{
 const second=await call('join',b);
 assert.equal(second.seat,1);
 assert.equal(second.state.players.length,2);
 const command={id:randomUUID(),actor:a.actor,type:'NEXT_TURN',payload:{}};
 const changed=await call('command',a,{command});
 assert.equal(changed.state.seq,1);
 assert.equal((await call('sync',b)).state.seq,1);
 assert.equal((await call('command',a,{command})).state.seq,1); // retry deduplicated
 await call('sync',{...a,token:randomBytes(32).toString('hex')},{},400);
 await call('leave',b);
 const revived=await call('join',b);
 assert.equal(revived.seat,1);
 assert.equal(revived.state.seq,1);
 const next=await call('command',b,{command:{id:randomUUID(),actor:b.actor,type:'NEXT_TURN',payload:{}}});
 assert.equal(next.state.seq,2);
 assert.equal((await call('sync',a)).state.seq,2);
 console.log('PASS: production HTTPS health, CORS, two players, shared moves, duplicate protection, identity rejection and reconnect');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}
