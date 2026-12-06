import test from 'node:test';import assert from 'node:assert/strict';
import {makeTableProjection,projectTablePoint,unprojectTablePoint} from '../../../apps/web/src/lib/tableCameraProjection.ts';
test('overhead projection has exact identity, angled projection has original center scale',()=>{
 const p=makeTableProjection(1280,900,0,0);assert.deepEqual(projectTablePoint(p,250,360),{x:250,y:360});
 const q=makeTableProjection(1280,900,Math.PI/6,0);
 const center=projectTablePoint(q,640,450),neighbor=projectTablePoint(q,640,451);
 assert.ok(Math.abs(center.x-640)<1e-8&&Math.abs(center.y-450)<1e-8);
 assert.ok(Math.abs(neighbor.y-center.y-1)<.002);
 assert.ok(projectTablePoint(q,641,450).x-center.x>1);
});
test('perspective pointer projection is invertible on desktop and mobile at all orbit angles',()=>{
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]])for(const t of [.1,Math.PI/6,Math.PI/3])for(const y of [0,.7,Math.PI,5.7]){
  const p=makeTableProjection(w,h,t,y);
  for(const [x,z] of [[0,0],[w,h],[w*.37,h*.72],[w/2,h/2]]){
   const s=projectTablePoint(p,x,z),r=unprojectTablePoint(p,s.x,s.y);
   assert.ok(Math.hypot(r.x-x,r.y-z)<1e-7);
  }
 }
});
