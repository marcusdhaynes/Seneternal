import test from 'node:test';
import assert from 'node:assert/strict';
import {cardInspectionGeometry} from '../../../apps/web/src/lib/cardInspectionGeometry.ts';
import {resolveCardStackLanding,createGame,tcgMatCells,applyCommand} from '../src/index.ts';
test('inspection reflects each real card rotation and scale without clipping',()=>{
 const normal=cardInspectionGeometry(0,1),turned=cardInspectionGeometry(90,1);
 assert.equal(normal.width,62);assert.equal(normal.height,88);
 assert.ok(Math.abs(turned.width-88)<1e-8&&Math.abs(turned.height-62)<1e-8);
 for(let size=.5;size<7;size+=.5)assert.ok(cardInspectionGeometry(45,size).fit<cardInspectionGeometry(45,size+.5).fit);
});
test('stack placement guide resolves the exact committed full and half-size card destination',()=>{
 const cell=tcgMatCells(0).find(c=>c.row===1&&c.column===1);
 for(const scale of [1,.5]){
  const card={id:'moving',kind:'card',name:'moving',x:cell.x-100,y:cell.y,rotation:0,faceUp:true,color:'#ffffff',zone:'TABLE',order:0,matSeat:0,scale};
  const target={...card,id:'target',x:cell.x,y:cell.y,scale:1,order:1};
  const game={...createGame('tcg'),objects:[card,target]};
  const x=target.x+5,y=target.y+5;
  const preview=resolveCardStackLanding(game.objects,card,x,y,new Set([card.id]));
  assert.ok(preview);
  const result=applyCommand(game,{id:'move',actor:'local',type:'MOVE',payload:{id:card.id,x,y,snapMergedSeat:0}});
  const actual=result.objects.find(o=>o.id===card.id);
  assert.equal(actual.x,preview.x);assert.equal(actual.y,preview.y);
 }
});
