import test from 'node:test';
import assert from 'node:assert/strict';
import {softWallDrag} from '../../../apps/web/src/lib/dragCollision.ts';
test('wall catches slow and fast crossings, then releases on deliberate pressure from either side',()=>{
 for(const side of [-1,1])for(const zoom of [.5,1,2,4])for(const footprint of [0,8,20,40]){
  const center=300,half=8*zoom,pressure=Math.max(44,Math.min(80,60*zoom)),reach=half+footprint,entry=center+side*reach;
  for(const jump of [2,pressure,pressure*5+reach*2]){
   const state={},start={x:20,y:entry+side*4},before={x:75,y:entry+side*2};
   assert.deepEqual(softWallDrag(start,before,center,half,footprint,pressure,state),before);
   const target={x:75,y:entry-side*jump};
   const contact=softWallDrag(start,target,center,half,footprint,pressure,state);
   assert.equal(contact.x,target.x);assert.ok(Math.abs(contact.y-entry)<=pressure*.06+1e-9,'Even a skipped wall sample must meet contact');
   assert.ok(Math.abs(contact.y-target.y)>0);
   const stationary=softWallDrag(contact,target,center,half,footprint,pressure,state);
   assert.deepEqual(stationary,contact,'Stationary samples cannot push through');
   assert.deepEqual(softWallDrag(stationary,target,center,half,footprint,pressure,state),stationary);
   const smallPush={x:76,y:target.y-side*15};
   const resisted=softWallDrag(stationary,smallPush,center,half,footprint,pressure,state);
   assert.ok(Math.abs(resisted.y-entry)<=pressure*.16+1e-9,'Even a fast wall crossing must resist a further 15px push');
   const clear={x:80,y:entry-side*(jump+pressure*2+reach*2+10)};
   assert.deepEqual(softWallDrag(resisted,clear,center,half,footprint,pressure,state),clear);
   const back={x:90,y:center-side*reach+side*pressure*4};
   assert.notDeepEqual(softWallDrag(clear,back,center,half,footprint,pressure,state),back,'Return crossing also catches');
  }
 }
});
