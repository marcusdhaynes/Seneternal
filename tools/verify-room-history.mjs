// Explicit post-deployment smoke or disposable local relay only.
// Never use an existing real user's room.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
const endpoint=process.env.SENETERNAL_HISTORY_RELAY;
if(!endpoint)throw Error('Set SENETERNAL_HISTORY_RELAY to isolated local or newly qualified managed relay');
const room='table-'+randomBytes(8).toString('hex');
const a={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex'),seat:0};
const b={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex'),seat:5};
const req=async(path,player,extra={},status=200)=>{
 const r=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://seneternal.com'},body:JSON.stringify({room,kind:'tcg',name:'History test',...player,...extra}),signal:AbortSignal.timeout(25000)});
 const data=await r.json();assert.equal(r.status,status,JSON.stringify(data).slice(0,200));return data;
};
const command=(p,type,payload,id=randomUUID())=>req('command',p,{command:{id,actor:p.actor,type,payload}});
const score=p=>command(p,'PLAYER_SCORE',{action:'adjust',direction:1,seat:p.seat});
const step=(p,direction,expected,id=randomUUID(),status=200)=>req('history',p,{direction,expected,id},status);
try{
 let s=await req('join',a,{create:true});await req('join',b);
 assert.equal(s.history.canUndo,false);assert.ok(!('journal' in s));
 s=await score(a);let other=await req('sync',b);assert.equal(other.history.canUndo,false);
 await step(b,'Undo',other.history.cursor,randomUUID(),400);
 s=await score(b);assert.equal(s.history.canUndo,true);assert.equal(s.state.playerScores[5].value,1);
 const oldCursor=s.history.cursor,requestId=randomUUID();
 s=await step(b,'Undo',oldCursor,requestId);assert.equal(s.state.playerScores?.[5]?.value??0,0);
 assert.equal(s.history.canRedo,true);assert.equal(s.history.rows.at(-1).type,'Undo');
 const seq=s.state.seq;
 const duplicate=await step(b,'Undo',oldCursor,requestId);assert.equal(duplicate.state.seq,seq);
 await step(a,'Undo',oldCursor,randomUUID(),400);
 s=await step(b,'Redo',s.history.cursor);assert.equal(s.state.playerScores[5].value,1);
 assert.equal(s.history.canRedo,false);
 s=await step(a,'Undo',s.history.cursor);assert.equal(s.state.playerScores?.[5]?.value??0,0,'Host can undo latest guest action');
 s=await score(a);assert.equal(s.history.canRedo,false,'A new command must discard future branch');
 const hidden='private-fixture-'+randomUUID(),secret='secret-front-'+randomUUID();
 s=await command(a,'ADD',{object:{id:hidden,kind:'card',name:secret,zone:'HAND',faceUp:false,color:'#123456',x:100,y:100,matSeat:0,faceUrl:'https://example.invalid/'+secret+'.png',backUrl:'https://example.invalid/back.png'}});
 other=await req('sync',b);
 assert.ok(!JSON.stringify(other).includes(secret),'Journal/public snapshot must never leak hidden card artwork or name');
 assert.ok(!('journal' in other));assert.equal(other.history.canUndo,false);
 s=await step(a,'Undo',s.history.cursor);assert.ok(!s.state.objects.some(o=>o.id===hidden));
 s=await step(a,'Redo',s.history.cursor);assert.ok(s.state.objects.some(o=>o.id===hidden));
 other=await req('sync',b);assert.ok(!JSON.stringify(other).includes(secret),'Redo must not reveal hidden card information');
 assert.equal(s.state.players.find(p=>p.id===b.actor).seat,5);
 // Managed production path supports the actual database fast-read cursor
 // and native live-motion channel; local HTTP relay has no motion API.
 if(!/127\.0\.0\.1|localhost/.test(endpoint)){
  const same=await req('sync',a,{since:s.revision,heartbeat:false,historyCursor:s.history.cursor});
  assert.ok(!('history' in same)&&!('state' in same),'Unchanged fast poll must not repeat the journal, rows or state');
  const legacy=await req('sync',a,{since:s.revision,heartbeat:false});
  assert.equal(legacy.history.cursor,s.history.cursor,'Old clients without a cursor remain compatible');
  assert.ok(!JSON.stringify(legacy).includes(secret));
  const piece='token-'+randomUUID();
  s=await command(a,'ADD',{object:{id:piece,kind:'token',name:'Public counter',zone:'TABLE',faceUp:true,x:100,y:100,color:'#123456',value:1}});
  s=await command(a,'MOVE',{id:piece,x:180,y:180});
  const epoch=s.history.epoch,flight=randomUUID();
  const motion={id:flight,seq:1,kind:'drag',items:[{id:piece,x:220,y:220}]};
  await req('motion',a,{historyEpoch:epoch,motion});
  let visible=await req('sync',b);assert.ok(visible.motions.some(p=>p.id===flight),'Actual drag packet arrived');
  s=await step(a,'Undo',s.history.cursor);
  assert.notEqual(s.history.epoch,epoch);
  visible=await req('sync',b);assert.ok(!visible.motions.some(p=>p.id===flight),'Undo clears stale motion');
  await req('motion',a,{historyEpoch:epoch,motion:{...motion,seq:2}});
  visible=await req('sync',b);assert.ok(!visible.motions.some(p=>p.id===flight),'Late packet with older epoch cannot resurrect undone motion');
  await req('motion',a,{historyEpoch:s.history.epoch,motion:{...motion,seq:3}});
  visible=await req('sync',b);assert.ok(visible.motions.some(p=>p.id===flight),'Fresh epoch permits real motion');
  await req('motion',a,{historyEpoch:s.history.epoch,motion:{id:flight,seq:4,kind:'stop'}});
  console.log('PASS: unchanged fast poll omits history, legacy no-cursor works, undo clears motion and rejects stale epoch');
 }

 if(process.env.SENETERNAL_HISTORY_FULL==='1'){
  for(let i=0;i<105;i++)s=await score(a);
  const tip=s.state.playerScores[0].value;
  for(let i=0;i<100;i++)s=await step(a,'Undo',s.history.cursor);
  assert.equal(s.state.playerScores[0].value,tip-100);assert.equal(s.history.canUndo,false);
  for(let i=0;i<100;i++)s=await step(a,'Redo',s.history.cursor);
  assert.equal(s.state.playerScores[0].value,tip);assert.equal(s.history.canRedo,false);
 }
 console.log('PASS: actual room undo/redo, own latest/host authorization, stale and duplicate request rejection, redo invalidation, hidden-card privacy, membership retention'+(process.env.SENETERNAL_HISTORY_FULL==='1'?', and exact 100 undo/redo steps':''));
}finally{await Promise.allSettled([a,b].map(p=>req('leave',p)));}
