import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {applyCommand,createGame,projectForActor} from '../src/index.ts';
import {RoomConnection,DEFAULT_RELAY} from '../../../apps/web/src/lib/network.ts';

// Run both real managed RoomConnection clients against disposable authoritative
// core state. One guest HTTPS request is deliberately held open for 4 seconds;
// subsequent requests are healthy. The wake channel contains no game data.
test('a stalled guest read cannot hold a fresh room wake for four seconds',async()=>{
 const original={fetch:globalThis.fetch,window:globalThis.window,WebSocket:globalThis.WebSocket};
 globalThis.window=Object.assign(new EventTarget(),{setTimeout,clearTimeout,setInterval,clearInterval});
 let state=createGame('sandbox','table-0123456789abcdef',false);
 state.players=[{id:'player_a',seat:0,name:'A',online:true},{id:'player_b',seat:1,name:'B',online:true}];
 state.objects=Array.from({length:120},(_,i)=>({id:'card-'+i,kind:'card',name:'Synthetic test card '+i,x:500+i,y:1000,rotation:0,faceUp:i<20,color:'#ffffff',zone:i<20?'TABLE':'HAND',order:i,owner:i<70?'player_a':'player_b',faceUrl:'https://example.test/private-'+i,backUrl:'https://example.test/back'}));
 let sockets=new Set(),revision=1,seen=[],motion=[],guestStallStarted=false,stalledAborted=false,resolveStall,guestActive=0,maxGuestActive=0,guestReads=0,holdManualSnapshot=false;
 const stalled=new Promise(r=>resolveStall=r);
 class WakeSocket {
  static OPEN=1;readyState=0;
  constructor(){sockets.add(this);setTimeout(()=>{if(this.readyState===3)return;this.readyState=1;this.onopen?.();},0);}
  send(raw){const m=JSON.parse(raw);if(m.event==='phx_join')setTimeout(()=>this.onmessage?.({data:JSON.stringify({topic:'realtime:synthetic',event:'phx_reply',ref:'1',payload:{status:'ok'}})}),0);}
  close(){this.readyState=3;sockets.delete(this);this.onclose?.();}
 }
 globalThis.WebSocket=WakeSocket;
 const wake=()=>{for(const ws of sockets)ws.onmessage?.({data:JSON.stringify({topic:'realtime:synthetic',event:'broadcast',payload:{event:'wake'}})});};
 globalThis.fetch=async(url,opt)=>{
  const path=url.split('/').at(-1),b=JSON.parse(opt.body);let delay=105,body={};
  if(path==='join')body={type:'joined',seat:b.actor==='player_a'?0:1,room:state.roomId,wakeTopic:'synthetic',wakeKey:'test',revision,state:projectForActor(state,b.actor),accepted:[]};
  if(path==='command'){state=applyCommand(state,b.command);revision++;seen.push(b.command.id);body={type:'snapshot',revision,state:projectForActor(state,b.actor),accepted:seen.slice()};setTimeout(wake,60);}
  if(path==='motion'){motion=[{...b.motion,actor:b.actor,seat:0,receivedAt:Date.now()}];setTimeout(wake,60);body={ok:true};}
  if(path==='sync'){
   body={type:'snapshot',revision,accepted:seen.slice(),motions:structuredClone(motion.filter(m=>m.actor!==b.actor)),...(b.since===revision?{}:{state:projectForActor(state,b.actor)})};
   if(b.actor==='player_b'){if(holdManualSnapshot&&b.since===undefined){holdManualSnapshot=false;delay=650;}guestActive++;maxGuestActive=Math.max(maxGuestActive,guestActive);guestReads++;if(!guestStallStarted){guestStallStarted=true;delay=4000;opt.signal.addEventListener('abort',()=>{stalledAborted=true;},{once:true});resolveStall();}}
  }
  body=structuredClone(body);
  try{await wait(delay,undefined,{signal:opt.signal});return new Response(JSON.stringify(body));}
  finally{if(path==='sync'&&b.actor==='player_b')guestActive--;}
 };
 let observed=0,local=0,start=0,latestGuest,latestMotion=0,secondStart=0,secondObserved=0,latestLocal;
 let guestSeen,guestSecond;const done=new Promise(r=>guestSeen=r),secondDone=new Promise(r=>guestSecond=r);
 const errors=[];
 const handlers=actor=>({onState(s){if(actor==='player_b'){latestGuest=s;if(s.seq===1&&!observed){observed=performance.now()-start;guestSeen();}if(s.seq===2&&!secondObserved){secondObserved=performance.now()-secondStart;guestSecond();}}else {latestLocal=s;if(s.seq===1&&!local)local=performance.now()-start;}},onEvent(){},onPlayers(){},onStatus(){},onError(e){errors.push(e);}});
 const a=new RoomConnection(DEFAULT_RELAY,state.roomId,'sandbox','player_a',0,'A','a'.repeat(64),handlers('player_a'),true);
 const b=new RoomConnection(DEFAULT_RELAY,state.roomId,'sandbox','player_b',1,'B','b'.repeat(64),handlers('player_b'));
 const motionSequences=[];const listen=e=>{for(const packet of e.detail.motions)if(packet.kind==='drag'){motionSequences.push(packet.seq);if(!latestMotion)latestMotion=performance.now()-start;}};
 window.addEventListener('seneternal:live-motion',listen);
 try{
  await Promise.race([stalled,wait(3000,undefined,{ref:false}).then(()=>{throw Error('guest sync never started');})]);start=performance.now();
  a.publishMotion({id:'d1',seq:1,kind:'drag',items:[{id:'card-0',x:710,y:1000}]});
  a.send({id:'move1',actor:'player_a',type:'MOVE',payload:{id:'card-0',x:710,y:1000}});
  await Promise.race([done,wait(6000,undefined,{ref:false}).then(()=>{throw Error('guest timeout');})]);
  assert.equal(latestGuest.objects.find(o=>o.id==='card-0').x,710);
  assert.ok(latestGuest.objects.filter(o=>o.zone==='HAND'&&o.owner==='player_a').every(o=>!o.faceUrl&&!o.faceUp));
  assert.ok(observed<1500,'guest move should not await stalled read: '+observed+'ms');
  assert.ok(latestMotion>0&&latestMotion<1500,'guest drag should not await stalled read: '+latestMotion+'ms');
  assert.ok(local>0&&local<1000,'authoritative prediction should remain immediate');
  assert.equal(maxGuestActive,2,'only one urgent read may overlap the regular poll');
  // A second action while the original four-second read would still be
  // stalled must also arrive promptly. The exact old request was cancelled.
  secondStart=performance.now();
  a.send({id:'move2',actor:'player_a',type:'MOVE',payload:{id:'card-0',x:810,y:1000}});
  await Promise.race([secondDone,wait(2500,undefined,{ref:false}).then(()=>{throw Error('second guest move timed out');})]);
  assert.ok(secondObserved<1500,'second wake must not await initial stall: '+secondObserved+'ms');
  assert.ok(stalledAborted,'the superseded stalled request must be aborted');
  await wait(200);
  assert.equal(latestGuest.seq,2);
  assert.equal(latestGuest.objects.find(o=>o.id==='card-0').x,810);
  assert.equal(latestLocal.seq,2,'acknowledged commands must not be predicted twice');
  // An explicitly requested snapshot may return older frames after a newer
  // regular wake read. It may acknowledge commands, but cannot replay motion.
  holdManualSnapshot=true;b.requestSnapshot();await wait(15);
  a.publishMotion({id:'d1',seq:2,kind:'drag',items:[{id:'card-0',x:820,y:1000}]});
  await wait(850);
  const freshIndex=motionSequences.indexOf(2);
  assert.ok(freshIndex>=0,'new drag frame should arrive');
  assert.ok(motionSequences.slice(freshIndex).every(seq=>seq>=2),'older frame returned after newer frame');
  assert.equal(latestGuest.seq,2);assert.equal(latestLocal.seq,2);
  // Closing the wake socket must recover it automatically without reconnecting
  // or rejoining users over HTTPS. No new room/user identity is created.
  for(const socket of [...sockets])socket.close();
  await wait(1300);
  assert.equal(sockets.size,2,'wake socket reconnection failed');
  assert.deepEqual(errors,[]);
  assert.ok(guestReads>=2);
  console.log('managed transport latency: sender '+Math.round(local)+'ms, guest drag '+Math.round(latestMotion)+'ms, guest move '+Math.round(observed)+'ms, second guest move '+Math.round(secondObserved)+'ms; max guest reads '+maxGuestActive);
 }finally{
  a.close();b.close();window.removeEventListener('seneternal:live-motion',listen);
  await wait(120);assert.equal(sockets.size,0);assert.equal(guestActive,0);
  for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
 }
});
