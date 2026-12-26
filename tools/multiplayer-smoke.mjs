// Real production relay integration smoke check. Runs on GitHub-hosted CI.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {tcgMatCells,tcgDropZone} from '../packages/core/src/index.ts';
const endpoint='https://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer';
const origin='https://seneternal.com';
let room='table-'+randomBytes(8).toString('hex');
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

// Verify recorded 3D motion survives the actual production edge-function path.
room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 await call('join',b,{kind:'tcg'});
 const flight=[[0,1200,1400,45,0,0,0,1],[100,1250,1420,20,0,0,1,0],[200,1300,1450,10,0,0,1,0]];
 const command={id:randomUUID(),actor:a.actor,type:'THROW_TRAY',payload:{seat:0,expiresAt:Date.now()+10000,throws:[{sides:6,rolls:[4],x:1300,y:1450,rotation:0,quaternion:[0,0,1,0],altitude:10,flight}]}};
 const own=await call('command',a,{command});
 const other=await call('sync',b);
 const die=other.state.objects.find(o=>o.throwDice);
 assert.ok(die);
 assert.deepEqual(die.throwFlight,flight);
 assert.equal(die.throwActor,a.actor);
 assert.equal(die.throwSeat,0);
 assert.equal(die.throwTotal,4);
 assert.deepEqual(die,own.state.objects.find(o=>o.id===die.id));
 const reroll={id:randomUUID(),actor:a.actor,type:'REROLL_DIE',payload:{id:die.id,rolls:[2],x:1300,y:1450,rotation:0,expiresAt:Date.now()+10000,flight}};
 await call('command',a,{command:reroll});
 assert.equal((await call('sync',b)).state.objects.find(o=>o.id===die.id).throwTotal,2);
 console.log('PASS: production TCG throws and rerolls preserve the original trajectory and authoritative result for both players');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

// Live motion is delivered before the final durable dice command.
room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 const joined=await call('join',b,{kind:'tcg'});
 const motion={id:randomUUID(),seq:1,kind:'dice',dice:[{sides:6,frame:[0,1200,1400,45,0,0,0,1]}]};
 await call('motion',a,{motion});
 const live=await call('sync',b,{since:joined.revision,heartbeat:false});
 assert.equal(live.state,undefined,'unchanged board must not be resent');
 assert.deepEqual(live.motions[0].dice,motion.dice);
 assert.equal(live.motions[0].actor,a.actor);
 assert.equal(live.motions[0].seat,0);
 await call('motion',a,{motion:{id:motion.id,seq:2,kind:'stop'}});
 assert.equal((await call('sync',b,{since:joined.revision,heartbeat:false})).motions[0].kind,'stop');
 console.log('PASS: live dice frames arrive before any final command; unchanged board omitted');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 const joined=await call('join',b,{kind:'tcg'});
 const motionId=randomUUID();const dice=[{sides:6,frame:[0,1200,1400,45,0,0,0,1]}];
 await call('motion',a,{motion:{id:motionId,seq:1,kind:'dice',dice}});
 assert.equal((await call('sync',b,{since:joined.revision})).motions[0].id,motionId);
 const result=await call('command',a,{command:{id:randomUUID(),actor:a.actor,type:'THROW_TRAY',payload:{seat:0,motionId,expiresAt:Date.now()+10000,throws:[{sides:6,rolls:[3],x:1200,y:1400,rotation:0}]}}});
 const after=await call('sync',b,{since:joined.revision});
 assert.equal(after.state.objects.find(o=>o.throwDice).throwMotionId,motionId);
 assert.equal(after.motions.length,0);
 await call('motion',a,{motion:{id:motionId,seq:2,kind:'dice',dice}});
 assert.equal((await call('sync',b,{since:result.revision})).motions.length,0);
 console.log('PASS: live dice handoff is atomic, late motion cannot resurrect a finished throw');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 const joined=await call('join',b,{kind:'tcg'});
 const id=randomUUID();
 const posted=await call('chat',a,{id,text:'Smoke test chat'});
 assert.equal(posted.chat.at(-1).text,'Smoke test chat');
 const received=await call('sync',b,{since:joined.revision});
 assert.equal(received.chat.at(-1).actor,a.actor);
 assert.equal(received.owner,false);
 await call('participant',b,{target:a.actor},400);
 await call('participant',a,{target:b.actor});
 await call('sync',b,{},400);
 await call('join',b,{kind:'tcg'},400);
 const removed=await call('sync',a);
 assert.ok(removed.participants.some(p=>p.id===b.actor&&p.removed));
 await call('participant',a,{target:b.actor,restore:true});
 const restored=await call('join',b,{kind:'tcg'});
 assert.ok(restored.state.players.some(p=>p.id===b.actor));
 console.log('PASS: shared authenticated chat and host participant removal/restoration');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

room='table-'+randomBytes(8).toString('hex');await call('join',a,{create:true,kind:'tcg'});try{await call('join',b,{kind:'tcg'});await call('identity',a,{name:'Signed-in test player'});const state=await call('sync',b);assert.equal(state.state.players.find(p=>p.id===a.actor).name,'Signed-in test player');console.log('PASS: signed-in display names propagate to opponents');}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

room='table-'+randomBytes(8).toString('hex');await call('join',a,{create:true,kind:'tcg'});try{await call('join',b,{kind:'tcg'});const pause=await call('pause',a,{paused:true});assert.equal(pause.extras.pause.actor,a.actor);assert.equal((await call('sync',b)).extras.pause.actor,a.actor);await call('command',b,{command:{id:randomUUID(),actor:b.actor,type:'NEXT_TURN',payload:{}}},400);await call('pause',b,{paused:false});assert.equal((await call('sync',a)).extras.pause,null);console.log('PASS: shared pause, command rejection, and resume');}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

room='table-'+randomBytes(8).toString('hex');await call('join',a,{create:true,kind:'tcg'});try{await call('join',b,{kind:'tcg'});const id=randomUUID();await call('command',a,{command:{id:randomUUID(),actor:a.actor,type:'ADD',payload:{object:{id,kind:'card',name:'Private test card',zone:'HAND',matSeat:0,x:1200,y:1400,faceUp:true,color:'#ffffff'}}}});await call('reveal',b,{target:a.actor,ids:[id]},400);await call('reveal',a,{target:b.actor,ids:[id]});const r=await call('sync',b);assert.equal(r.extras.reveals.at(-1).cards[0].name,'Private test card');assert.equal((await call('sync',a)).extras.reveals.length,0);await call('voice',a,{enabled:true});await call('voice',b,{enabled:true});await call('signal',a,{target:b.actor,description:{type:'offer',sdp:'v=0'}});assert.equal((await call('sync',b)).extras.signals.at(-1).from,a.actor);assert.equal((await call('sync',a)).extras.signals.length,0);console.log('PASS: recipient-only reveal, ownership rejection, voice signaling isolation');}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

// Exercise the live authoritative relay, not only the local reducer.
// Private hand cards must retain their IDs, and opponents must never
// receive the private front art until the card returns to the table.
room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 await call('join',b,{kind:'tcg'});
 const id=randomUUID(),cells=tcgMatCells(0);
 const hand=cells.find(c=>c.row===3&&c.column===1),play=cells.find(c=>c.row===2&&c.column===1);
 const act=(type,payload)=>call('command',a,{command:{id:randomUUID(),actor:a.actor,type,payload}});
 await act('ADD_MANY',{objects:[{id,kind:'card',name:'Hand transfer integration',zone:'HAND',matSeat:0,x:hand.x,y:hand.y,rotation:0,faceUp:true,color:'#ffffff',faceUrl:'https://example.com/hand-card.png',order:0}]});
 const card=state=>state.objects.find(o=>o.id===id);
 for(let i=0;i<10;i++){
  const played=await act('MOVE',{id,x:play.x,y:play.y,snapMergedSeat:0,freePlacement:i%2===0});
  assert.equal(card(played.state)?.zone,'TABLE');
  assert.equal(card(played.state)?.owner,a.actor);
  assert.equal(card((await call('sync',b)).state)?.name,'Hand transfer integration');
  const returned=i%2===0?await act('BATCH_CARD_ACTION',{action:'send-to',destination:'HAND',matSeat:0,ids:[id]}):await act('MOVE',{id,x:hand.x,y:hand.y,snapMergedSeat:0,freePlacement:false});
  assert.equal(card(returned.state)?.zone,'HAND');
  assert.equal(card(returned.state)?.owner,a.actor);
  const other=card((await call('sync',b)).state);
  assert.ok(!other||other.faceUrl!=='https://example.com/hand-card.png','Private hand artwork leaked');
 }
 // A free tabletop release far outside a pocket must also leave HAND.
 const loose=await act('MOVE',{id,x:2000,y:2000,snapMergedSeat:0,freePlacement:true});
 assert.equal(card(loose.state)?.zone,'TABLE');
 console.log('PASS: production relay ten hand/play round trips, original identity, free placement and private hand projection');
 // The previous relay test never sent the held-hand mode flag. Check the
 // actual deployed reducer with the exact mode used by the browser.
 await act('SET_ZONE',{id,zone:'DECK',matSeat:0,play00:true});
 const drawn=await act('DRAW',{matSeat:0,anchorId:id,play00:true});
 assert.equal(card(drawn.state)?.zone,'HAND');
 assert.notEqual(tcgDropZone(card(drawn.state).x,card(drawn.state).y,0)?.zone,'HAND','Draw must not occupy Play 00');
 for(let i=0;i<10;i++){
  const played=await act('MOVE',{id,x:hand.x,y:hand.y,snapMergedSeat:0,play00:true,freePlacement:i%2===0});
  assert.equal(card(played.state)?.zone,'TABLE','Play 00 must be public');
  assert.equal(tcgDropZone(card(played.state).x,card(played.state).y,0,true)?.row,3);
  assert.equal(card((await call('sync',b)).state)?.name,'Hand transfer integration');
  const returned=await act('BATCH_CARD_ACTION',{action:'send-to',destination:'HAND',matSeat:0,ids:[id],play00:true});
  assert.equal(card(returned.state)?.zone,'HAND');
  assert.notEqual(tcgDropZone(card(returned.state).x,card(returned.state).y,0)?.zone,'HAND');
 }
 console.log('PASS: live relay 10/10 Play 00 placements and explicit hand returns; draw is outside Play 00');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}

// Catch stale deployed reducers: score movement must work over the actual relay.
room='table-'+randomBytes(8).toString('hex');
await call('join',a,{create:true,kind:'tcg'});
try{
 await call('join',b,{kind:'tcg'});
 const score=(identity,seat,action,rest={},expected=200)=>call('command',identity,{command:{id:randomUUID(),actor:identity.actor,type:'PLAYER_SCORE',payload:{seat,action,...rest}}},expected);
 await score(a,0,'unit',{unit:7});await score(a,0,'adjust',{direction:1});
 const moved=await score(a,0,'move',{x:100,y:0});
 assert.deepEqual(moved.state.playerScores[0],{value:7,unit:7,x:100,y:0});
 assert.deepEqual((await call('sync',b)).state.playerScores[0],moved.state.playerScores[0]);
 await score(b,0,'move',{x:150,y:0},400);
 assert.deepEqual((await call('sync',a)).state.playerScores[0],moved.state.playerScores[0]);
 if(process.env.SENETERNAL_VERIFY_SCORE_VIEWS==='1'){
 const overhead=await score(a,0,'move',{view:'overhead',x:-80,y:0});
 assert.deepEqual(overhead.state.playerScores[0],{value:7,unit:7,x:100,y:0,overheadX:-80,overheadY:0});
 assert.deepEqual((await call('sync',b)).state.playerScores[0],overhead.state.playerScores[0]);
 await score(b,0,'move',{view:'overhead',x:0,y:0},400);
 await score(a,0,'move',{view:'overhead',x:500,y:0},400);
 console.log('PASS: production relay accepts independent persistent score positions and rejects unauthorized or off-mat overhead movement');
 }else console.log('PASS: production relay accepts persistent score counter movement and rejects unauthorized movement');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}
