import test from 'node:test';import assert from 'node:assert/strict';import {snapRadial,validRadialPlacement} from '../../../apps/web/src/lib/radialPlacement.ts';
for(let i=0;i<10;i++)test('bottom dock, strong center, free location pass '+i,()=>{
 assert.deepEqual(snapRadial(i-5,120,300,240),{x:0,y:120,docked:true,collapsed:false});
 assert.deepEqual(snapRadial(100+i,120,300,240),{x:100+i,y:120,docked:true,collapsed:false});
 assert.deepEqual(snapRadial(100,40+i,300,240),{x:100,y:40+i,docked:false,collapsed:false});
 assert.deepEqual(validRadialPlacement(null,300,240),{x:0,y:120,docked:true,collapsed:false});
});
