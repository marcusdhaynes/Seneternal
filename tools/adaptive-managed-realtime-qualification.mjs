// Exact current RoomConnection client + real core reducer against a synthetic in-memory protocol fixture.
// All managed fetches and WebSockets are local in-process stubs; NEVER contact Supabase.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {RoomConnection,DEFAULT_RELAY} from '../apps/web/src/lib/network.ts';
import {createGame,applyCommand,projectForActor} from '../packages/core/src/index.ts';
const original={fetch:globalThis.fetch,WebSocket:globalThis.WebSocket,window:globalThis.window};
const bytes=x=>Buffer.byteLength(typeof x==='string'?x:JSON.stringify(x),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
const wait=async(fn,ms=10000)=>{const end=Date.now()+ms;do{let x=fn();if(x)return x;await sleep(20)}while(Date.now()<end);throw Error('condition timeout')};
const root=DEFAULT_RELAY.replace(/^wss:/,'https:');
const candidate=process.env.CADENCE_VARIANT==='adaptive'; const observations={};
let silenceWake=false;
let active=[],rooms=new Map(),wakes=new Set(),ledger=[],phase='join',wakeEnabled=true,failActor=null,lossId=null,lossInjected=false;
globalThis.window={setTimeout,clearTimeout,setInterval,clearInterval,dispatchEvent:()=>true};
class FakeWake {
 static OPEN=1;
 readyState=0;
 constructor(url){
  if(!wakeEnabled)throw Error('Synthetic disabled wake transport');
  const u=new URL(url);assert.equal(u.origin,'wss://'+new URL(root).host);assert.equal(u.pathname,'/realtime/v1/websocket');assert.equal(u.searchParams.get('apikey'),'synthetic-test-key');
  wakes.add(this);queueMicrotask(()=>{if(this.readyState===0){this.readyState=1;this.onopen?.()}});
 }
 send(raw){
  const m=JSON.parse(raw);ledger.push({phase,actor:'wake',action:'wake-send:'+m.event,req:bytes(raw),res:0});
  if(m.event==='phx_join'){this.topic=m.topic;queueMicrotask(()=>this.deliver({topic:this.topic,event:'phx_reply',payload:{status:'ok'},ref:'1'}))}
 }
 deliver(m){if(this.readyState!==1)return;const raw=JSON.stringify(m);ledger.push({phase,actor:'wake',action:'wake-recv:'+m.event,req:0,res:bytes(raw)});this.onmessage?.({data:raw})}
 close(){this.readyState=3;wakes.delete(this);this.onclose?.();}
}
globalThis.WebSocket=FakeWake;
function wake(r){if(silenceWake)return;for(let w of wakes)if(w.topic==='realtime:'+r.topic)queueMicrotask(()=>w.deliver({topic:w.topic,event:'broadcast',payload:{event:'wake',payload:{wake:true}}}));}
const snapshot=(r,b,action,dirty)=>{
 const state=projectForActor(r.state,b.actor);
 const social={chat:[],participants:state.players.map(p=>({id:p.id,seat:p.seat,name:p.name,online:p.online})),owner:r.owner===b.actor,extras:{pause:null,reveals:[],voicePeers:[],signals:[]}};
 const accepted=(b.pending||[]).filter(id=>r.seen.has(id));
 const motions=[...r.motions.values()].filter(m=>m.actor!==b.actor&&Date.now()-m.at<2000).map(({at,...m})=>({...m,receivedAt:Date.now()}));
 if(action==='sync'&&typeof b.since==='number'&&b.heartbeat!==true&&b.since===r.revision)return {type:'snapshot',room:b.room,revision:r.revision,accepted,motions};
 return {type:action==='join'?'joined':'snapshot',room:b.room,seat:state.players.find(p=>p.id===b.actor)?.seat??null,state:clone(state),revision:r.revision,accepted,...social,wakeTopic:r.topic,...(action==='join'?{wakeKey:'synthetic-test-key'}:{}),changed:dirty,...(action==='sync'?{motions}:{})};
};
globalThis.fetch=async(url,options)=>{
 assert.ok(typeof url==='string'&&url.startsWith(root+'/'),'Unexpected network URL');
 assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store');
 const action=url.slice(root.length+1);assert.ok(['join','sync','command','motion','leave'].includes(action),action);
 const b=JSON.parse(options.body);assert.match(b.room,/^table-[a-f0-9]{16}$/);assert.match(b.actor,/^fixture_[ab]$/);assert.match(b.token,/^[a-f0-9]{64}$/);
 const row={phase,at:performance.now(),actor:b.actor,action,req:bytes(options.body),res:0,heartbeat:b.heartbeat===true,full:false};ledger.push(row);
 await sleep(12); // fixed synthetic service delay, not internet latency.
 if(failActor===b.actor&&action!=='leave'){row.failure=true;throw Error('Synthetic network break');}
 let r=rooms.get(b.room);
 if(!r){assert.equal(action,'join');assert.equal(b.create,true);r={state:createGame(b.kind,b.room,false),owner:b.actor,topic:'fixture-'+b.room,revision:0,seen:new Set(),identities:new Map(),presence:new Map(),motions:new Map()};rooms.set(b.room,r)}
 let dirty=false;const now=Date.now();const known=r.identities.has(b.actor);
 if(!known){assert.equal(action,'join');const seat=[0,1].find(n=>!r.state.players.some(p=>p.seat===n));assert.notEqual(seat,undefined);r.identities.set(b.actor,b.token);r.state.players.push({id:b.actor,seat,name:b.name,online:true});dirty=true}
 assert.equal(r.identities.get(b.actor),b.token);
 if(action==='leave'){dirty=r.presence.delete(b.actor)||dirty;r.motions.delete(b.actor);}
 else if(action!=='motion'&&(action!=='sync'||b.heartbeat===true||typeof b.since!=='number')&&(!r.presence.has(b.actor)||now-r.presence.get(b.actor)>4000)){r.presence.set(b.actor,now);dirty=true;}
 if(action!=='motion'&&(action!=='sync'||b.heartbeat===true||typeof b.since!=='number')){
  for(const p of r.state.players){const online=r.presence.has(p.id)&&now-r.presence.get(p.id)<20000;if(online!==p.online){p.online=online;dirty=true}}
 }
 if(action==='command'&&!r.seen.has(b.command.id)){assert.equal(b.command.actor,b.actor);r.state=applyCommand(r.state,b.command);r.seen.add(b.command.id);dirty=true;}
 if(action==='motion'){
  const m=b.motion,prior=r.motions.get(b.actor);
  if(!prior||prior.id!==m.id||prior.seq<m.seq)r.motions.set(b.actor,{...m,actor:b.actor,seat:r.state.players.find(p=>p.id===b.actor).seat,at:now});
  wake(r);const result={ok:true};row.res=bytes(result);return new Response(JSON.stringify(result));
 }
 if(dirty)r.revision++;
 const result=snapshot(r,b,action,dirty);row.full=!!result.state;row.res=bytes(result);
 if(dirty&&action!=='sync')wake(r);
 if(action==='command'&&b.command.id===lossId&&!lossInjected){lossInjected=true;row.lostResponse=true;throw Error('Synthetic lost response after accepted command')}
 return new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json'}});
};
const connect=(id,room,create)=>{
 let v={actor:'fixture_'+id,seat:null,state:null,status:[],errors:[]};
 const token=(id==='a'?'a':'b').repeat(64);
 v.c=new RoomConnection(DEFAULT_RELAY,room,'sandbox',v.actor,0,id,token,{onState:s=>v.state=clone(s),onEvent:()=>{},onPlayers:()=>{},onStatus:s=>v.status.push(s),onError:e=>v.errors.push(e),onJoined:seat=>v.seat=seat},create);
 active.push(v);return v;
};
const report=phaseName=>{
 const entries=ledger.filter(x=>x.phase===phaseName),sync=entries.filter(x=>x.action==='sync'),byActor={};
 for(const a of ['fixture_a','fixture_b']){const e=sync.filter(x=>x.actor===a);byActor[a]={sync:e.length,heartbeats:e.filter(x=>x.heartbeat).length,fullSnapshots:e.filter(x=>x.full).length,bodyBytes:e.reduce((n,x)=>n+x.req+x.res,0),meanGapMs:e.length>1?Math.round((e.at(-1).at-e[0].at)/(e.length-1)):null};}
 const out={phase:phaseName,requests:entries.filter(x=>x.actor!=='wake').length,sync:sync.length,motions:entries.filter(x=>x.action==='motion').length,commands:entries.filter(x=>x.action==='command').length,wakeFrames:entries.filter(x=>x.actor==='wake').length,payloadBytes:entries.reduce((n,x)=>n+x.req+x.res,0),clients:byActor};
 observations[phaseName]=out;console.log('CADENCE '+JSON.stringify(out));return out;
};
async function closeBoth(a,b){a.c.close();b.c.close();await sleep(80);}
try{
 phase='join';const room='table-1111111111111111';const a=connect('a',room,true);await wait(()=>a.state&&a.seat===0);
 const b=connect('b',room,false);await wait(()=>a.state?.players.length===2&&b.state?.players.length===2&&b.seat===1);
 const r=rooms.get(room);await sleep(2300);
 phase='two_online_idle_6s';await sleep(6000);const idle=report(phase);assert.ok(candidate ? idle.sync>=6&&idle.sync<=12 : idle.clients.fixture_a.sync>=12&&idle.clients.fixture_b.sync>=12,'Unexpected two-online wake-ready idle cadence');
 phase='idle_action_latency';let t=performance.now();a.c.send({id:'turn-idle',actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>b.state?.seq===1);observations.idleActionMs=Math.round(performance.now()-t);assert.ok(observations.idleActionMs<=250);await wait(()=>a.state?.seq===1);report(phase);
 phase='busy_motion_and_turns_3s';
 for(let i=0;i<100;i++){a.c.publishMotion({id:'f17e-a07',seq:i,kind:'dice',dice:[{sides:6,frame:[0,1200+i,1400,45,0,0,0,1]}]});if(i===20){t=performance.now();a.c.send({id:'turn-1',actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>b.state?.seq===2);observations.busyActionMs=Math.round(performance.now()-t);}if(i===70)b.c.send({id:'turn-2',actor:b.actor,type:'NEXT_TURN',payload:{}});await sleep(30);}
 await wait(()=>a.state?.seq===3&&b.state?.seq===3);await sleep(120);
 const busy=report(phase);assert.ok(busy.motions<=55&&busy.motions>10,'Motion coalescing bounded');assert.equal(r.seen.size,3);assert.ok(observations.busyActionMs<=250);assert.equal(a.state.turnSeat,b.state.turnSeat);
 phase='lost_response_retry';lossId='turn-loss';a.c.send({id:lossId,actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>a.state?.seq===4&&b.state?.seq===4&&lossInjected);await sleep(400);
 assert.equal(r.state.seq,4);assert.equal(r.seen.size,4);assert.equal(ledger.filter(x=>x.phase===phase&&x.action==='command').length,2);report(phase);
 phase='reconnect';failActor=b.actor;await wait(()=>b.status.some(s=>s.includes('Reconnecting')));a.c.send({id:'turn-while-away',actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>r.state.seq===5);await sleep(300);failActor=null;await wait(()=>b.state?.seq===5&&b.seat===1);assert.equal(a.state?.turnSeat,b.state?.turnSeat);report(phase);
 phase='missed_broadcast';await sleep(2300);silenceWake=true;t=performance.now();a.c.send({id:'turn-missed-wake',actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>b.state?.seq===6);observations.missedWakeMs=Math.round(performance.now()-t);assert.ok(observations.missedWakeMs<1800,'Bounded recovery without wake');silenceWake=false;report(phase);
 phase='wake_socket_closed';await sleep(2300);const bWake=[...wakes].at(-1);bWake.close();await sleep(700);const outage=report(phase);assert.ok(outage.clients.fixture_b.sync>=3,'Fallback must resume quickly after wake closes');t=performance.now();a.c.send({id:'turn-wake-down',actor:a.actor,type:'NEXT_TURN',payload:{}});await wait(()=>b.state?.seq===7);observations.wakeClosedActionMs=Math.round(performance.now()-t);assert.ok(observations.wakeClosedActionMs<=300);assert.equal(r.state.seq,7);assert.equal(r.seen.size,7);
 phase='one_left_idle_6s';b.c.close();await wait(()=>a.state?.players.filter(p=>p.online).length===1);await sleep(6000);const one=report(phase);assert.ok(one.clients.fixture_a.sync>=5);assert.equal(one.clients.fixture_b.sync,0);
 phase='closed_2s';a.c.close();await sleep(2000);const closed=report(phase);assert.equal(closed.sync,0);assert.equal(closed.requests,1,'One intentional leave only');assert.equal(wakes.size,0);
 console.log('PASS: same managed client, authoritative reducer, two seats, commands, coalesced motion, deduplicated response-loss retry, reconnect and final leave; mock managed transport only');
 // Wake-disabled fallback, two online idle (current 125ms interval).
 wakeEnabled=false;phase='fallback_join';const room2='table-2222222222222222',c=connect('a',room2,true);await wait(()=>c.state);
 const d=connect('b',room2,false);await wait(()=>d.state&&c.state?.players.length===2);await sleep(200);
 phase='two_no_wake_idle_5s';await sleep(5000);const fallback=report(phase);assert.ok(fallback.clients.fixture_a.sync>idle.clients.fixture_a.sync&&fallback.clients.fixture_b.sync>idle.clients.fixture_b.sync);
 phase='fallback_closed_2s';await closeBoth(c,d);await sleep(2000);const fallbackClosed=report(phase);assert.equal(fallbackClosed.sync,0);assert.equal(fallbackClosed.requests,2);
 console.log('COMPARISON '+JSON.stringify(observations));
 console.log('PASS: wake-disabled managed HTTPS fallback; payload bytes only, no headers/TLS/physical network; two-online idle is not zero-data.');
}finally{for(const v of active)v.c.close();await sleep(100);globalThis.fetch=original.fetch;globalThis.WebSocket=original.WebSocket;globalThis.window=original.window;}
