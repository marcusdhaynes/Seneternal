import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {randomUUID} from 'node:crypto';
import {RoomConnection,DEFAULT_RELAY} from '../../../apps/web/src/lib/network.ts';
import {tcgMatCells} from '../src/index.ts';
test('actual relay burst, immediate neutral feedback, lost-response refresh and peer convergence',async()=>{
 const original={fetch:globalThis.fetch,window:globalThis.window,WebSocket:globalThis.WebSocket,sessionStorage:globalThis.sessionStorage};
 const data=await mkdtemp(join(tmpdir(),'sen-net-')),port=19000+Math.floor(Math.random()*10000),url='http://127.0.0.1:'+port;
 const server=spawn(process.execPath,['--experimental-strip-types','apps/server/src/index.ts'],{env:{...process.env,PORT:String(port),SENETERNAL_DATA_DIR:data},stdio:'ignore'});
 const realFetch=original.fetch,room='transport-'+randomUUID().slice(0,8);
 let actorState,guestState,localFeedback=0,peerFeedback=0,start=0,pendingCount=0,joinedA=false,joinedB=false,dropNextBatch=false,dropObserved=false,firstJoinAbort=true,requests=0;
 const errors=[],stored=new Map(),sockets=new Set();
 globalThis.window=Object.assign(new EventTarget(),{setTimeout,clearTimeout,setInterval,clearInterval});
 globalThis.sessionStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 class WakeSocket{
  static OPEN=1;readyState=0;
  constructor(){sockets.add(this);setTimeout(()=>{if(this.readyState!==3){this.readyState=1;this.onopen?.();}},0);}
  send(raw){const m=JSON.parse(raw);if(m.event==='phx_join')setTimeout(()=>this.onmessage?.({data:JSON.stringify({topic:'realtime:synthetic',event:'phx_reply',ref:'1',payload:{status:'ok'}})}),0);}
  close(){this.readyState=3;sockets.delete(this);this.onclose?.();}
 }
 globalThis.WebSocket=WakeSocket;
 const wake=()=>{for(const s of sockets)s.onmessage?.({data:JSON.stringify({topic:'realtime:synthetic',event:'broadcast',payload:{event:'wake'}})});};
 globalThis.fetch=async(remote,opt)=>{
  const path=String(remote).split('/').at(-1),body=JSON.parse(opt.body);
  if(path==='join'&&body.actor==='player_a'&&firstJoinAbort){firstJoinAbort=false;throw new DOMException('Signal aborted without reason','AbortError');}
  if(path==='commands'&&body.actor==='player_a')requests++;
  await wait(105,undefined,{signal:opt.signal});
  const r=await realFetch(url+'/api/room/'+path,opt),payload=await r.json();
  if(path==='join')Object.assign(payload,{wakeTopic:'synthetic',wakeKey:'test-key'});
  if(['command','commands','history'].includes(path))setTimeout(wake,5);
  if(path==='commands'&&dropNextBatch){dropNextBatch=false;dropObserved=true;throw Error('Synthetic committed response lost');}
  return new Response(JSON.stringify(payload),{status:r.status});
 };
 const handlers=(actor)=>({onState(s){if(actor==='a')actorState=s;else{guestState=s;if(start&&!peerFeedback&&s.objects.filter(o=>o.zone==='HAND'&&o.owner==='player_a').length===8)peerFeedback=performance.now()-start;}},onJoined(){if(actor==='a')joinedA=true;else joinedB=true;},onStatus(){},onPlayers(){},onEvent(){},onPendingDraws(count){if(actor==='a'){pendingCount=count;if(start&&count&&!localFeedback)localFeedback=performance.now()-start;}},onError(e){errors.push(e);}});
 let a,b;
 const until=async(predicate,timeout=8000)=>{const deadline=Date.now()+timeout;while(Date.now()<deadline){if(predicate())return;await wait(15);}throw Error('Timed out waiting for actual room state');};
 try{
  for(let i=0;i<100;i++){try{if((await realFetch(url+'/health')).ok)break;}catch{}await wait(30);}
  const host=()=>new RoomConnection(DEFAULT_RELAY,room,'tcg','player_a',0,'A','a'.repeat(64),handlers('a'),true);
  a=host();b=new RoomConnection(DEFAULT_RELAY,room,'tcg','player_b',5,'B','b'.repeat(64),handlers('b'));
  await until(()=>joinedA&&joinedB&&actorState&&guestState);
  assert.deepEqual(errors,[],'expected join AbortError must never become raw popup');
  const spot=tcgMatCells(0).find(c=>c.row===1&&c.column===2);
  const cards=Array.from({length:12},(_,i)=>({id:'d-'+String(i).padStart(2,'0'),kind:'card',name:'PRIVATE_CARD_'+i,x:spot.x,y:spot.y,faceUrl:'https://example.invalid/PRIVATE_'+i,backUrl:'https://example.invalid/back',zone:'DECK',faceUp:false,matSeat:0,rotation:0,color:'#abcdef',order:11-i}));
  a.send({id:'add',type:'ADD_MANY',actor:'player_a',payload:{objects:cards}});
  await until(()=>actorState.objects.filter(o=>o.zone==='DECK').length===12&&guestState.objects.filter(o=>o.zone==='DECK').length===12);
  const waitCommit=()=>until(()=>actorState.seq===guestState.seq&&pendingCount===0);
  await waitCommit();await wait(200);
  requests=0;start=performance.now();
  for(let i=0;i<8;i++)a.send({id:'draw-'+i,type:'DRAW',actor:'player_a',payload:{matSeat:0,anchorId:'d-11',play00:true}});
  assert.equal(pendingCount,8);assert.equal(actorState.objects.filter(o=>o.zone==='HAND').length,0,'no fabricated card identity');
  await until(()=>pendingCount===0&&actorState.objects.filter(o=>o.zone==='HAND').length===8&&guestState.objects.filter(o=>o.zone==='HAND').length===8);
  assert.equal(requests,1,'one ordered batch for eight rapid clicks');
  assert.ok(localFeedback<30);assert.ok(peerFeedback>0&&peerFeedback<1500);
  assert.ok(actorState.objects.filter(o=>o.zone==='HAND').every(o=>o.name.startsWith('PRIVATE_CARD_')&&Number(o.name.split('_').at(-1))>=4));
  assert.ok(!JSON.stringify(guestState).includes('PRIVATE_'));
  console.log('actual client + relay, controlled RTT105ms: immediate pending feedback '+Math.round(localFeedback)+'ms; peer eight-draw count '+Math.round(peerFeedback)+'ms; one batch');
  // Commit a second burst, lose response, and simulate ordinary refresh.
  dropNextBatch=true;for(let i=8;i<12;i++)a.send({id:'draw-'+i,type:'DRAW',actor:'player_a',payload:{matSeat:0,anchorId:'d-11',play00:true}});
  await until(()=>dropObserved);a.close(true);a=host();await until(()=>actorState.objects.filter(o=>o.zone==='HAND').length===12&&pendingCount===0);
  assert.equal(actorState.objects.filter(o=>o.zone==='DECK').length,0);assert.equal(new Set(actorState.objects.map(o=>o.id)).size,12);
  assert.ok(![...stored.values()].some(v=>v.includes('draw-11')),'acknowledged queue removed after refresh');
  assert.deepEqual(errors,[]);
 }finally{a?.close();b?.close();await wait(180);server.kill('SIGTERM');await rm(data,{recursive:true,force:true});for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
