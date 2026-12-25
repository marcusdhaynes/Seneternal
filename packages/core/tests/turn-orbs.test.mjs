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
