// Explicit synthetic room only. Baseline reproduces the exact old stale-anchor
// failure. Candidate tests ordered partial acceptance, stable pile, privacy and
// idempotency, with optional artificial RTT for a controlled comparison.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {tcgMatCells,drawPileFor} from '../packages/core/src/index.ts';
const endpoint=process.env.SENETERNAL_BURST_RELAY;
if(!endpoint)throw Error('Set SENETERNAL_BURST_RELAY to an authorized synthetic test relay');
const baseline=process.env.SENETERNAL_BURST_MODE==='baseline',delay=Number(process.env.SENETERNAL_TEST_RTT||0);
const room='table-'+randomBytes(8).toString('hex'),a={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex'),seat:0},b={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex'),seat:5};
const calls=[];
async function request(path,player,extra={}){
 const start=performance.now();if(delay)await wait(delay);
 const r=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://seneternal.com'},body:JSON.stringify({room,kind:'tcg',name:'Synthetic burst qualification',...player,...extra}),signal:AbortSignal.timeout(30000)});
 const data=await r.json();calls.push({path,status:r.status,ms:performance.now()-start,bytes:JSON.stringify(data).length});return {status:r.status,data};
}
async function ok(path,p,extra={}){const r=await request(path,p,extra);assert.equal(r.status,200,JSON.stringify(r.data).slice(0,160));return r.data;}
const command=(actor,type,payload,id=randomUUID())=>({id,actor:actor.actor,type,payload});
const send=(p,type,payload)=>ok('command',p,{command:command(p,type,payload)});
const loc=tcgMatCells(0).find(c=>c.row===1&&c.column===2),other=tcgMatCells(5).find(c=>c.row===1&&c.column===2);
const cards=(prefix,n,spot,seat)=>Array.from({length:n},(_,i)=>({id:prefix+String(i).padStart(2,'0'),kind:'card',name:'PRIVATE_'+prefix+i,x:spot.x,y:spot.y,matSeat:seat,faceUrl:'https://example.invalid/PRIVATE_'+prefix+i+'.png',backUrl:'https://example.invalid/back.png',zone:'DECK',faceUp:false,rotation:0,color:'#abcdee',order:i}));
await (async()=>{try{
 const joined=await ok('join',a,{create:true});await ok('join',b);
 let state=(await send(a,'ADD_MANY',{objects:cards('a-',12,loc,0)})).state;
 await send(b,'ADD_MANY',{objects:cards('b-',4,other,5)});
 const anchor='a-00',pile=drawPileFor(state,anchor),start=performance.now(),callStart=calls.length;
 if(baseline){
  const results=[];for(let i=0;i<8;i++)results.push(await request('command',a,{command:command(a,'DRAW',{matSeat:0,anchorId:anchor,play00:true})}));
  state=(await ok('sync',a)).state;
  console.log(JSON.stringify({mode:'baseline',elapsedMs:Math.round(performance.now()-start),requestCount:8,accepted:results.filter(r=>r.status===200).length,rejected:results.filter(r=>r.status!==200).map(r=>r.data.error),actualHand:state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor).length,measuredRTT:calls.slice(callStart,callStart+8).map(c=>Math.round(c.ms))}));
  return;
 }
 assert.equal(joined.capabilities?.orderedCommands,1);
 const burst=Array.from({length:8},()=>command(a,'DRAW',{matSeat:0,anchorId:anchor,pile,play00:true}));
 burst.push(command(a,'PLAYER_SCORE',{seat:0,action:'adjust',direction:1}));
 const response=await ok('commands',a,{commands:burst,pending:burst.map(c=>c.id)});
 const duration=performance.now()-start,actionCalls=calls.length-callStart;assert.equal(response.accepted.length,burst.length);assert.equal(response.rejected?.length??0,0);
 assert.equal(response.state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor).length,8);
 const duplicate=await ok('commands',a,{commands:burst,pending:burst.map(c=>c.id)});
 assert.equal(duplicate.state.seq,response.state.seq);assert.equal(duplicate.accepted.length,burst.length);
 const refresh=await ok('join',a,{pending:burst.map(c=>c.id)});
 assert.equal(refresh.seat,0);assert.equal(refresh.state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor).length,8);
 const own=refresh.state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor);
 assert.equal(new Set(own.map(o=>o.id)).size,8);assert.equal(new Set(own.map(o=>o.name)).size,8);
 const mixed=[command(a,'SET_HAND_LAYOUT',{items:own.map((o,i)=>({id:o.id,anchor:i/(own.length-1)}))}),
  command(a,'DRAW',{matSeat:0,pile:{...pile,matSeat:5}}),
  ...Array.from({length:5},()=>command(a,'DRAW',{matSeat:0,pile,anchorId:anchor,play00:true})),
  command(a,'PLAYER_SCORE',{seat:0,action:'adjust',direction:1}),
  command(a,'THROW_TRAY',{seat:0,expiresAt:Date.now()+10000,throws:[{sides:6,rolls:[4],x:1300,y:1450,rotation:0}]})];
 const final=await ok('commands',a,{commands:mixed,pending:mixed.map(c=>c.id)}),again=await ok('commands',a,{commands:mixed,pending:mixed.map(c=>c.id)});
 assert.equal(final.rejected.length,2);assert.equal(again.state.seq,final.state.seq);assert.deepEqual(again.rejected,final.rejected);
 assert.equal(final.state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor).length,12);
 assert.equal(final.state.objects.filter(o=>o.zone==='DECK'&&o.owner===b.actor).length,4);
 assert.equal(final.state.playerScores[0].value,2);
 assert.ok(final.state.objects.some(o=>o.throwTotal===4));
 const guest=await ok('sync',b);assert.ok(!JSON.stringify(guest).includes('PRIVATE_a-'));assert.equal(guest.state.objects.filter(o=>o.zone==='HAND'&&o.owner===a.actor).length,12);
 console.log(JSON.stringify({mode:'ordered-burst',elapsedMs:Math.round(duration),requestCount:actionCalls,accepted:burst.length,rejected:0,meanCommitMs:Math.round(duration/burst.length),artificialRTT:delay,measuredRTT:calls.slice(callStart,callStart+actionCalls).map(c=>Math.round(c.ms)),responseBytes:calls[callStart].bytes}));
 console.log('PASS stable physical pile, rapid draw/score/throw, partial rejection+retry, refresh same identity, opponent deck protected, private hand projection');
}finally{await Promise.allSettled([a,b].map(p=>ok('leave',p)));}})();
