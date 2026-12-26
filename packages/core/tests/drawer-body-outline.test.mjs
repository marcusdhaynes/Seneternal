import test from 'node:test';
import assert from 'node:assert/strict';
import {drawerFaceFootprint,drawerFaceCornerRadius,DRAWER_FACE_INSET_X,DRAWER_FACE_INSET_Y,DRAWER_FACE_RADIUS} from '../../../apps/web/src/lib/drawerBodyGeometry.ts';
test('native opaque drawer backing excludes the complete decorative texture padding',()=>{
 for(const [w,h,density] of [[86,138,5],[86,361,4],[120,360,2],[86,138,1]]){
  const b={x:0,y:0,width:w*density,height:h*density};
  const s=1/density,r=drawerFaceFootprint(b,s,s);
  assert.ok(Math.abs(r.x*s-DRAWER_FACE_INSET_X)<1e-8);
  assert.ok(Math.abs(r.y*s-DRAWER_FACE_INSET_Y)<1e-8);
  assert.ok(Math.abs((r.x+r.width)*s-(w-DRAWER_FACE_INSET_X))<1e-8);
  assert.ok(Math.abs((r.y+r.height)*s-(h-DRAWER_FACE_INSET_Y))<1e-8);
  assert.ok(Math.abs(drawerFaceCornerRadius(s)*s-DRAWER_FACE_RADIUS)<1e-8);
  assert.ok(r.x>b.width*.025 && r.y>b.height*.02 || h>325);
 }
});
