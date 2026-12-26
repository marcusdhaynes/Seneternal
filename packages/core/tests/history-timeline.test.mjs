import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyCommand,createGame,recordRoomHistory,stepRoomHistory,roomHistorySummary} from '../src/index.ts';
import {canStepHistory,stepHistory,UNDO_LIMIT} from '../../../apps/web/src/lib/historyTimeline.ts';
test('100 exact user actions undo and redo through most recent, one receipt per action',()=>{
 const initial=createGame('tcg','local',false);let game=initial,history=[],redo=[],rows=[];
 for(let i=1;i<=105;i++){const e={id:'score-'+i,actor:'local',type:'PLAYER_SCORE',payload:{seat:0,action:'adjust',direction:1},seq:i,at:i};history.push(e);game=applyCommand(game,e);}
 const end=game;
 for(let i=0;i<UNDO_LIMIT;i++){let r=stepHistory(initial,history,redo,'Undo',200+i,'undo-'+i);assert.ok(r);({game,history,redo}=r);rows.push(r.receipt);}
 assert.equal(game.playerScores[0].value,5);assert.equal(canStepHistory(history,redo,'Undo'),false);assert.equal(stepHistory(initial,history,redo,'Undo',301,'limit'),null);
 for(let i=0;i<UNDO_LIMIT;i++){let r=stepHistory(initial,history,redo,'Redo',400+i,'redo-'+i);assert.ok(r);({game,history,redo}=r);rows.push(r.receipt);}
 assert.deepEqual(game,end);assert.equal(redo.length,0);assert.equal(canStepHistory(history,redo,'Redo'),false);
 assert.equal(rows.length,200);assert.deepEqual(rows[0].type,'Undo');assert.match(rows[0].description,/Score · 104 → 105/);assert.match(rows[0].location,/#105/);assert.match(rows.at(-1).description,/104 → 105/);
});
test('new branch has no redo and private cards are redacted in undo entry',()=>{
 const initial=createGame('tcg','local',false);
 const event={id:'private',actor:'local',type:'ADD',payload:{object:{id:'hidden',kind:'card',name:'secret name',zone:'HAND',owner:'local',faceUp:false,x:100,y:100}},seq:1,at:1};
 const r=stepHistory(initial,[event],[],'Undo',2,'undo');assert.ok(r);assert.doesNotMatch(r.receipt.description,/secret name/);
 assert.equal(canStepHistory([event],[],'Redo'),false);
});

test('shared deltas retain current roster and appearance, refresh turn nonce and separate object motion epoch',()=>{
 let state={...createGame('tcg','room',false),players:[{id:'a',seat:0,name:'A',online:true},{id:'b',seat:5,name:'B',online:true}]},journal;
 const cmd={id:'old-turn',actor:'a',type:'PLAYER_SCORE',payload:{seat:0,action:'turn',nonce:null}};
 let next=applyCommand(state,cmd);journal=recordRoomHistory(journal,state,next,cmd,1);
 const roster=[...next.players,{id:'c',seat:9,name:'New opponent',online:true}];
 next={...next,players:roster,appearances:{c:{coinValue:9}}};
 const undone=stepRoomHistory(journal,next,'a','a','Undo',journal.cursor,'undo-turn',2);
 assert.deepEqual(undone.state.players,roster);assert.deepEqual(undone.state.appearances,{c:{coinValue:9}});
 assert.equal(undone.state.turnOrb.phase,'open');assert.equal(undone.state.turnOrb.nonce,'undo-turn');
 assert.throws(()=>applyCommand(undone.state,{...cmd,id:'stale-new-id'}),/already changed/);
 assert.equal(undone.objectsChanged,false);assert.equal(roomHistorySummary(undone.journal,undone.state,'a','a').epoch,'');
 const add={id:'add',actor:'a',type:'ADD',payload:{object:{id:'coin',kind:'token',name:'Coin',x:100,y:100,faceUp:true,zone:'TABLE'}}};
 const placed=applyCommand(undone.state,add);journal=recordRoomHistory(undone.journal,undone.state,placed,add,3);
 const removed=stepRoomHistory(journal,placed,'a','a','Undo',journal.cursor,'undo-object',4);
 assert.equal(removed.objectsChanged,true);assert.equal(roomHistorySummary(removed.journal,removed.state,'a','a').epoch,'undo-object');
});
