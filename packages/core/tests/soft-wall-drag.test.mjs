import test from 'node:test';
import assert from 'node:assert/strict';
import {softWallDrag} from '../../../apps/web/src/lib/dragCollision.ts';
test('soft divider slows normal movement, never tangential motion, and lets objects pass both ways',()=>{
 for(const side of [-1,1])for(const zoom of [.5,1,2,4])for(const footprint of [0,8,20,40]){
  const center=300,half=8*zoom,pressure=Math.min(14,8*zoom),reach=half+footprint,band=Math.min(pressure,reach*.8),entry=center+side*reach;
  const contact={},start={x:20,y:entry+side*4};
  const before={x:75,y:entry+side*2};
  assert.deepEqual(softWallDrag(start,before,center,half,footprint,pressure,contact),before);
  const target={x:75,y:entry-side*band};
  const at=softWallDrag(start,target,center,half,footprint,pressure,contact);
  assert.equal(at.x,target.x);assert.ok(Math.abs(at.y-(entry-side*band*.35))<1e-9);
  assert.deepEqual(softWallDrag(at,target,center,half,footprint,pressure,contact),at,'Identical pointer samples must not creep');
  const clear={x:75,y:center-side*(reach+10)};
  assert.deepEqual(softWallDrag(at,clear,center,half,footprint,pressure,contact),clear,'No permanent wall collision');
  const back={x:80,y:center-side*reach+side*band};
  const result=softWallDrag(clear,back,center,half,footprint,pressure,contact);
  assert.ok(Math.abs(result.y-(center-side*reach+side*band*.35))<1e-9,'Resistance also applies on return');
  let previous=entry;
  const sweep={};
  for(let i=0;i<=100;i++){
   const t={x:80,y:entry-side*2*band*i/100};
   const p=softWallDrag(start,t,center,half,footprint,pressure,sweep);
   assert.ok((previous-p.y)*side>=-1e-8,'No backward jumps as pressure increases');
   previous=p.y;
  }
 }
});
