// Post-deployment test; isolated synthetic identities and room only.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
const endpoint=process.env.SENETERNAL_TURN_RELAY;
if(!endpoint)throw Error('Set SENETERNAL_TURN_RELAY to the verified Seneternal managed Edge endpoint');
const directExpected=process.env.SENETERNAL_VERIFY_DIRECT_TURN==='1';
const room='table-'+randomBytes(8).toString('hex');
const mk=()=>({actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')});
const a=mk(),b=mk(),c=mk(),ghost=mk();
async function request(path,player,extra={}){
 const r=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://seneternal.com'},body:JSON.stringify({room,kind:'tcg',seat:0,name:'Turn orb smoke',...player,...extra}),signal:AbortSignal.timeout(25000)});
 return {status:r.status,data:await r.json()};
}
async function call(path,player,extra={},status=200){const r=await request(path,player,extra);assert.equal(r.status,status,JSON.stringify(r.data).slice(0,160));return r.data;}
const command=(actor,seat,nonce,action='turn',direction)=>({id:randomUUID(),actor:actor.actor,type:'PLAYER_SCORE',payload:{seat,action,nonce,...(direction?{direction}:{})}});
const cmd=(actor,seat,nonce,status=200,action='turn',direction)=>call('command',actor,{command:command(actor,seat,nonce,action,direction)},status);
try{
 const pa=await call('join',a,{create:true,seat:0}),pg=await call('join',ghost,{seat:1}),pb=await call('join',b,{seat:5}),pc=await call('join',c,{seat:9});
 await call('leave',ghost);
 assert.deepEqual([pa.seat,pg.seat,pb.seat,pc.seat],[0,1,5,9]);
 const players=[{...a,seat:pa.seat},{...b,seat:pb.seat},{...c,seat:pc.seat}];
 assert.equal(new Set(players.map(p=>p.seat)).size,3);
 const contenders=await Promise.all([request('command',a,{command:command(a,pa.seat,null)}),request('command',b,{command:command(b,pb.seat,null)})]);
 assert.deepEqual(contenders.map(r=>r.status).sort(),[200,400]);
 let s=(await call('sync',c)).state;
 const first=players.find(p=>p.actor===s.turnOrb.actor);
 assert.ok(first);assert.equal(s.turnOrb.phase,'active');assert.equal(s.turnOrb.seat,first.seat);
 const nonce=s.turnOrb.nonce,wrong=players.find(p=>p.actor!==first.actor);
 await cmd(wrong,first.seat,nonce,400);
 await cmd(wrong,wrong.seat,nonce,400);
 await cmd(first,first.seat,null,400);
 const next=players.slice().sort((l,r)=>((l.seat-first.seat+12)%12||12)-((r.seat-first.seat+12)%12||12))[0];
 await cmd(first,first.seat,nonce);
 s=(await call('sync',c)).state;assert.equal(s.turnOrb.phase,directExpected?'active':'pending');assert.equal(s.turnOrb.actor,next.actor);assert.equal(s.turnSeat,next.seat);
 if(!directExpected)await cmd(next,next.seat,s.turnOrb.nonce);
 s=(await call('sync',a)).state;assert.equal(s.turnOrb.phase,'active');assert.equal(s.turnSeat,next.seat);
 await cmd(b,pb.seat,s.turnOrb.nonce,400,'turn-direction','counterclockwise');
 await cmd(a,pa.seat,s.turnOrb.nonce,200,'turn-direction','counterclockwise');
 const prior=players.slice().sort((l,r)=>((next.seat-l.seat+12)%12||12)-((next.seat-r.seat+12)%12||12))[0];
 await cmd(next,next.seat,s.turnOrb.nonce);
 s=(await call('sync',c)).state;assert.equal(s.turnOrb.phase,directExpected?'active':'pending');assert.equal(s.turnOrb.actor,prior.actor);
 await call('leave',prior);const revived=await call('join',prior);
 assert.equal(revived.seat,prior.seat);assert.equal(revived.state.turnOrb.actor,prior.actor);
 if(!directExpected)await cmd(prior,prior.seat,revived.state.turnOrb.nonce);
 s=(await call('sync',a)).state;assert.equal(s.turnOrb.phase,'active');assert.equal(s.turnOrb.actor,prior.actor);
 assert.equal(s.playerScores?.[prior.seat]?.value??0,0);
 await cmd(a,pa.seat,s.turnOrb.nonce,200,'turn-direction','choice');
 await cmd(prior,prior.seat,s.turnOrb.nonce);
 s=(await call('sync',a)).state;assert.equal(s.turnOrb.phase,'open');
 const chosen=players.find(p=>p.actor!==prior.actor);
 await cmd(chosen,chosen.seat,s.turnOrb.nonce);s=(await call('sync',a)).state;
 assert.equal(s.turnOrb.actor,chosen.actor);
 await cmd(a,pa.seat,s.turnOrb.nonce,200,'turn-reset');
 s=(await call('sync',a)).state;assert.equal(s.turnOrb.phase,'open');
 const resetNonce=s.turnOrb.nonce;
 const raceAfterReset=await Promise.all([request('command',a,{command:command(a,pa.seat,resetNonce)}),request('command',b,{command:command(b,pb.seat,resetNonce)})]);
 assert.deepEqual(raceAfterReset.map(r=>r.status).sort(),[200,400]);
 s=(await call('sync',a)).state;const winner=players.find(p=>p.actor===s.turnOrb.actor);
 await cmd(a,pa.seat,s.turnOrb.nonce,200,'turn-direction','random');
 await cmd(winner,winner.seat,s.turnOrb.nonce);s=(await call('sync',a)).state;
 assert.equal(s.turnOrb.phase,directExpected?'active':'pending');assert.notEqual(s.turnOrb.actor,winner.actor);assert.ok(players.some(p=>p.actor===s.turnOrb.actor&&p.seat===s.turnOrb.seat));
 const pending=s.turnOrb.actor;const pendingPlayer=players.find(p=>p.actor===pending);await call('leave',pendingPlayer);
 const other=players.find(p=>p.actor!==pending);await call('sync',other);s=(await call('sync',other)).state;
 const {turnOrbStatus}=await import('../packages/core/src/index.ts');const nextEligible=s.players.find(p=>turnOrbStatus(s,p.seat)==='pending');assert.ok(nextEligible);assert.notEqual(nextEligible.id,pending);assert.ok(nextEligible.online);assert.ok(players.some(p=>p.actor===nextEligible.id));
 console.log('PASS: disconnected turn reopens an eligible claim, never an empty seat');
 console.log('PASS: managed reset, choice, random, and post-reset race');
 console.log('PASS: managed HTTPS turn orb first race, actor/nonce rejection, clockwise handoff, owner-only reverse, reconnect, acceptance and unchanged scores');
}finally{await Promise.allSettled([a,b,c,ghost].map(p=>call('leave',p)));}
