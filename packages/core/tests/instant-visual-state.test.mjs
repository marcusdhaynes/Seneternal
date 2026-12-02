import test from 'node:test';import assert from 'node:assert/strict';import {createGame} from '../src/index.ts';import {tableSceneKey} from '../../../apps/web/src/lib/tableSceneKey.ts';
const card=(id,x=1000)=>({id,kind:'card',name:id,matSeat:0,x,y:1400,zone:'TABLE',rotation:0,faceUp:true,color:'#aabbcc',order:1});
test('position/rotation update isolated pieces without reconstructing table; actual stack changes invalidate',()=>{
 const state={...createGame('tcg','a',false),objects:[card('a'),card('b',1200)]};
 const shifted={...state,seq:1,objects:[{...state.objects[0],x:1050,rotation:90},state.objects[1]]};
 assert.equal(tableSceneKey(state),tableSceneKey(shifted));
 assert.notEqual(tableSceneKey(state),tableSceneKey({...state,objects:[{...state.objects[0],x:1200},state.objects[1]]}));
 assert.notEqual(tableSceneKey(state),tableSceneKey({...state,objects:[{...state.objects[0],faceUp:false},state.objects[1]]}));
});
