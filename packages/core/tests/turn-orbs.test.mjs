import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCommand,turnOrbStatus,turnOrbCanClick} from '../src/index.ts';
const player=(id,seat,online=true)=>({id,seat,name:id,online});
const game=()=>({...createGame('tcg','orb-test'),players:[player('a',0),player('b',3),player('c',8),player('offline',4,false)]});
let n=0;
const click=(s,actor,seat,nonce=s.turnOrb?.nonce??null)=>applyCommand(s,{id:'turn-'+(++n),type:'PLAYER_SCORE',actor,payload:{seat,action:'turn',nonce}});
test('first claimant wins, hands off clockwise through occupied connected seats, next player acknowledges',()=>{
 let s=click(game(),'b',3);
 assert.equal(s.turnSeat,3);assert.equal(turnOrbStatus(s,3),'active');
 assert.throws(()=>click(s,'a',0,null),/already changed/);
 assert.throws(()=>click(s,'a',3),/Only the seated/);
 s=click(s,'b',3);
 assert.equal(turnOrbStatus(s,3),'idle');assert.equal(turnOrbStatus(s,8),'pending');
 assert.throws(()=>click(s,'a',0),/Waiting/);
 s=click(s,'c',8);assert.equal(turnOrbStatus(s,8),'active');
 assert.equal(s.turnSeat,8);s=click(s,'c',8);assert.equal(turnOrbStatus(s,0),'pending');
 s=click(s,'a',0);s=click(s,'a',0);assert.equal(turnOrbStatus(s,3),'pending');
 s=click(s,'b',3);assert.equal(s.round,2);
});
test('reverse direction, stale clicks, score independence, reconnect',()=>{
 let s=click(game(),'a',0),old=s.turnOrb.nonce;
 s=applyCommand(s,{id:'d',type:'PLAYER_SCORE',actor:'a',payload:{seat:0,action:'turn-direction',direction:'counterclockwise'}});
 s=applyCommand(s,{id:'s',type:'PLAYER_SCORE',actor:'a',payload:{seat:0,action:'adjust',direction:1}});
 assert.equal(s.playerScores[0].value,1);
 s=click(s,'a',0);assert.equal(turnOrbStatus(s,8),'pending');
 assert.throws(()=>click(s,'a',0,old),/already changed/);
 const disconnected={...s,players:s.players.map(p=>p.id==='c'?{...p,online:false}:p)};
 assert.equal(turnOrbStatus(disconnected,3),'pending');assert.ok(turnOrbCanClick(disconnected,3));
 s=click(disconnected,'b',3);assert.equal(turnOrbStatus(s,3),'active');
 assert.equal(turnOrbStatus(JSON.parse(JSON.stringify(s)),3),'active');
});
test('local solo and legacy turn controls remain functional',()=>{
 let s=click(createGame('tcg','local'),'local',7);assert.equal(turnOrbStatus(s,7),'active');s=click(s,'local',7);assert.equal(turnOrbStatus(s,7),'pending');
 s=click(s,'local',7);assert.equal(s.round,2);
 s=applyCommand(s,{id:'legacy',actor:'local',type:'NEXT_TURN',payload:{}});assert.equal(s.turnOrb,undefined);
});
test('turn-based gameplay waits for the pending player to accept, scores remain editable',()=>{
 let s=click({...game(),mode:'turn-based'},'b',3);
 s=click(s,'b',3);
 assert.throws(()=>applyCommand(s,{id:'play',type:'DRAW',actor:'b',payload:{}}),/Waiting for the next player/);
 s=applyCommand(s,{id:'score',type:'PLAYER_SCORE',actor:'c',payload:{seat:8,action:'adjust',direction:1}});
 assert.equal(s.playerScores[8].value,1);
 s=click(s,'c',8);assert.equal(s.turnSeat,8);
});

test('open, reset, choice, random and disconnected active admit eligible claimants only',()=>{
 let s=game();
 assert.deepEqual([0,3,8,4].map(seat=>turnOrbStatus(s,seat)),['pending','pending','pending','idle']);
 s=click(s,'a',0);
 let prior=s.turnOrb.nonce;
 s=applyCommand(s,{id:'reset-1',type:'PLAYER_SCORE',actor:'b',payload:{seat:3,action:'turn-reset',nonce:prior}});
 assert.equal(s.turnOrb.phase,'open');assert.equal(turnOrbStatus(s,0),'pending');
 assert.throws(()=>click(s,'a',0,prior),/already changed/);
 s=click(s,'c',8);
 s=applyCommand(s,{id:'choice',type:'PLAYER_SCORE',actor:'a',payload:{seat:0,action:'turn-direction',direction:'choice'}});
 s=click(s,'c',8);
 assert.deepEqual([0,3,8].map(seat=>turnOrbStatus(s,seat)),['pending','pending','pending']);
 s=click(s,'b',3);
 s=applyCommand(s,{id:'random',type:'PLAYER_SCORE',actor:'a',payload:{seat:0,action:'turn-direction',direction:'random'}});
 s=click(s,'b',3);assert.notEqual(s.turnOrb.seat,3);assert.ok([0,8].includes(s.turnOrb.seat));
 s=click(s,s.turnOrb.actor,s.turnOrb.seat);
 s={...s,players:s.players.map(p=>p.id===s.turnOrb.actor?{...p,online:false}:p)};
 assert.ok(s.players.filter(p=>p.online).every(p=>turnOrbStatus(s,p.seat)==='pending'));
});

test('vacant seats, disconnected seats and bots never claim or receive an online turn',()=>{
 const empty=createGame('tcg','network-room');
 assert.ok(Array.from({length:12},(_,seat)=>turnOrbStatus(empty,seat)).every(status=>status==='idle'));
 assert.throws(()=>click(empty,'unknown',5),/connected player/);
 let s={...game(),players:[player('a',0),player('ghost',1,false),{...player('bot',2),bot:true},player('b',7)]};
 assert.deepEqual(Array.from({length:12},(_,seat)=>turnOrbStatus(s,seat)),['pending','idle','idle','idle','idle','idle','idle','pending','idle','idle','idle','idle']);
 s=click(s,'a',0);s=click(s,'a',0);
 assert.equal(s.turnOrb.actor,'b');assert.equal(s.turnSeat,7);
 assert.deepEqual(Array.from({length:12},(_,seat)=>turnOrbStatus(s,seat)),['idle','idle','idle','idle','idle','idle','idle','pending','idle','idle','idle','idle']);
 s={...s,players:s.players.map(p=>p.id==='b'?{...p,online:false}:p)};
 assert.equal(turnOrbStatus(s,0),'pending');assert.equal(turnOrbStatus(s,7),'idle');
 s=click(s,'a',0);s=click(s,'a',0);
 assert.equal(s.turnOrb.phase,'open');assert.equal(turnOrbStatus(s,0),'pending');
 assert.throws(()=>click(s,'ghost',1),/connected player/);assert.throws(()=>click(s,'bot',2),/connected player/);
});
