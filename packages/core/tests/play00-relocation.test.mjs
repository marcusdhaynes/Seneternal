import test from 'node:test';import assert from 'node:assert/strict';
import {applyCommand,createGame,tcgMatCells,tcgMatLocal,tcgMatWorld,tcgDropZone,TCG_MAT} from '../src/index.ts';
const point=(seat,row,index)=>{const c=tcgMatCells(seat).find(c=>c.column===1&&c.row===row),p=tcgMatLocal(c.x,c.y,seat);return tcgMatWorld(p.x+(index-(TCG_MAT.centerCards-1)/2)*c.width/TCG_MAT.centerCards,p.y,seat)};
const card=(id,seat,row,slot,zone='TABLE')=>({id,kind:'card',name:id,...point(seat,row,slot),rotation:0,faceUp:true,color:'#123456',zone,matSeat:seat,owner:'local',order:1});
const cmd=(type,payload)=>({id:'test-'+type,actor:'local',type,payload});
for(const seat of [0,3,6,9])test('Play 00 is playable and disabling it relocates without losing cards, seat '+seat,()=>{
 let game={...createGame('tcg','play00',false),objects:[card('held',seat,3,0,'HAND'),...Array.from({length:7},(_,i)=>card('occupied-'+i,seat,2,i)),card('played',seat,3,1),card('private',seat,3,2,'HAND')]};
 const target=point(seat,3,0);
 assert.equal(tcgDropZone(target.x,target.y,seat,true).zone,'TABLE');
 assert.equal(tcgDropZone(target.x,target.y,seat).zone,'HAND');
 game=applyCommand(game,cmd('MOVE',{id:'held',...target,snapMergedSeat:seat,play00:true}));
 assert.equal(game.objects.find(o=>o.id==='held').zone,'TABLE');
 game=applyCommand(game,cmd('BATCH_CARD_ACTION',{action:'close-play00',ids:['held','played'],matSeat:seat}));
 for(const id of ['held','played']){const o=game.objects.find(o=>o.id===id);assert.equal(o.zone,'TABLE');assert.equal(tcgDropZone(o.x,o.y,seat).row,1);}
 assert.equal(game.objects.find(o=>o.id==='private').zone,'HAND');
 assert.equal(game.objects.length,10);
});

for(const seat of Array.from({length:12},(_,i)=>i))test('Held hand draw, send, public placement and mode transitions seat '+seat,()=>{
 const cells=tcgMatCells(seat),deck=cells.find(c=>c.row===1&&c.column===2),play=cells.find(c=>c.row===3&&c.column===1);
 let game={...createGame('tcg','held-draw',false),objects:[{...card('drawn',seat,1,0,'DECK'),x:deck.x,y:deck.y,order:0}]};
 const read=()=>game.objects.find(o=>o.id==='drawn');
 const act=(type,payload)=>{game=applyCommand(game,cmd(type,payload));};
 act('DRAW',{matSeat:seat,play00:true});assert.equal(read().zone,'HAND');assert.notEqual(tcgDropZone(read().x,read().y,seat)?.zone,'HAND');
 act('MOVE',{id:'drawn',x:play.x,y:play.y,snapMergedSeat:seat,play00:true});assert.equal(read().zone,'TABLE');
 assert.equal(tcgDropZone(read().x,read().y,seat,true)?.row,3);
 act('BATCH_CARD_ACTION',{action:'send-to',destination:'HAND',matSeat:seat,ids:['drawn'],play00:true});assert.equal(read().zone,'HAND');assert.notEqual(tcgDropZone(read().x,read().y,seat)?.zone,'HAND');
 act('BATCH_CARD_ACTION',{action:'close-play00',matSeat:seat,ids:['drawn']});assert.equal(tcgDropZone(read().x,read().y,seat)?.zone,'HAND');
 act('BATCH_CARD_ACTION',{action:'open-play00',matSeat:seat,ids:['drawn']});assert.notEqual(tcgDropZone(read().x,read().y,seat)?.zone,'HAND');
});
