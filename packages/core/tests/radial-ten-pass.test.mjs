import test from 'node:test';import assert from 'node:assert/strict';import {createGame,applyCommand,tcgMatCells} from '../src/index.ts';import {RADIAL_ACTIONS} from '../../../apps/web/src/lib/radialWheel.ts';
for(const {id:action} of RADIAL_ACTIONS.flat())for(let pass=1;pass<=10;pass++)test(action+' card pass '+pass,()=>{
 let state=createGame('tcg','test',false);state.players=[{id:'player_a',seat:0,name:'A',online:true}];
 const cell=tcgMatCells(0).find(c=>c.row===2&&c.column===1);
 state=applyCommand(state,{id:'add',actor:'player_a',type:'ADD_MANY',payload:{objects:Array.from({length:5},(_,i)=>({id:'card'+i,kind:'card',name:'Card '+i,matSeat:0,x:cell.x,y:cell.y,zone:'TABLE',faceUp:action!=='reveal',rotation:0,scale:action==='scale-original'?2:1,order:i,color:'#aabbcc'}))}});
 const ids=state.objects.map(o=>o.id);
 const next=applyCommand(state,{id:'wheel',actor:'player_a',type:'BATCH_CARD_ACTION',payload:{ids,action,seed:pass}});
 assert.equal(next.seq,state.seq+1);assert.equal(next.objects.length,5);
 for(const card of next.objects){
  if(action==='rotate-cw')assert.equal(card.rotation,45);
  if(action==='rotate-ccw')assert.equal(card.rotation,315);
  if(action==='tap-toggle')assert.equal(card.rotation,90);
  if(action==='flip')assert.equal(card.faceUp,false);
  if(action==='reveal')assert.equal(card.faceUp,true);
  if(action==='scale-smaller')assert.equal(card.scale,.5);
  if(action==='scale-original')assert.equal(card.scale,1);
  if(action==='scale-bigger')assert.equal(card.scale,1.5);
 }
 if(action==='shuffle')assert.deepEqual(next.objects.map(o=>o.order).sort(),state.objects.map(o=>o.order).sort());
});
