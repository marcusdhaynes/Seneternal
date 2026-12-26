import test from 'node:test';import assert from 'node:assert/strict';
import {remoteDragTrack,sampleRemoteDrag} from '../../../apps/web/src/lib/remoteDragInterpolation.ts';
test('first remote motion is immediate, later moves blend quickly with no overshoot or child separation',()=>{
 const initial=[{id:'card',x:10,y:15},{id:'mini',x:20,y:25}];
 const first=remoteDragTrack(initial,undefined,100,0);
 assert.deepEqual(sampleRemoteDrag(first,100),initial);
 const target=[{id:'card',x:50,y:45},{id:'mini',x:60,y:55}];
 const second=remoteDragTrack(target,first,200,100);
 assert.equal(second.duration,52);
 const middle=sampleRemoteDrag(second,226);
 assert.deepEqual(middle,[{id:'card',x:30,y:30},{id:'mini',x:40,y:40}]);
 assert.deepEqual(sampleRemoteDrag(second,252),target);
 const retarget=remoteDragTrack(initial,second,226,20);
 assert.deepEqual(sampleRemoteDrag(retarget,226),middle);
 assert.deepEqual(sampleRemoteDrag(retarget,250),initial);
});
