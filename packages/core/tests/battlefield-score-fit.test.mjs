import test from 'node:test';
import assert from 'node:assert/strict';
import {TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT} from '../src/index.ts';
import {fitScoreBattlefield} from '../../../apps/web/src/lib/battlefieldScoreFit.ts';
import {makeLockedBattleProjection,projectTablePoint3D} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z,SCORE_ORB_MIN_RADIUS_PX,SCORE_PLINTH_HALF_DEPTH} from '../../../apps/web/src/lib/scoreOrbDimensions.ts';

function measure(w,h,m,equalSides=false){
 const p=makeLockedBattleProjection(w,h,equalSides),s=m.scale,hh=TCG_MAT_HEIGHT*s/2;
 const top=projectTablePoint3D(p,m.x,m.y-hh,0).y,bottom=projectTablePoint3D(p,m.x,m.y+hh,0).y;
 const y=m.y+(m.enemy?1:-1)*(TCG_MAT_HEIGHT/2+SCORE_PLINTH_HALF_DEPTH)*s;
 const depth=z=>p.matrix3D[7]*y+p.matrix3D[11]*z+p.matrix3D[15];
 const z0=(SCORE_ORB_CENTER_Z+2)*s;
 const natural=SCORE_ORB_RADIUS*s*p.pose.zoom/depth(z0),mag=Math.max(1,Math.min(12,SCORE_ORB_MIN_RADIUS_PX/natural));
 const z=z0+(mag-1)*SCORE_ORB_RADIUS*s,r=SCORE_ORB_RADIUS*s*mag*p.pose.zoom/depth(z),center=projectTablePoint3D(p,m.x,y,z);
 return {top,bottom,orbTop:center.y-r,orbBottom:center.y+r,orbX:center.x,r};
}
test('one-on-one restores angled lens with equal visible mat height and maximum unclipped outer-edge fit',()=>{
 for(const [w,h] of [[1280,900],[1920,1080],[957,672],[1410,1008],[390,844]]){
  const layout=fitScoreBattlefield(w,h,[0],[6],TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT.cardWidth+18,true);
  assert.equal(layout.mats.length,2);
  const [own,enemy]=layout.mats,a=measure(w,h,own,true),b=measure(w,h,enemy,true);
  const projection=makeLockedBattleProjection(w,h,true);
  assert.ok(projection.pose.tilt>.4&&projection.pose.yaw===0,'Camera must face the opponent at the Arena tilt');
  assert.ok(enemy.scale>own.scale,'Uniform distant mat scale must compensate for perspective');
  assert.ok(layout.dividerY>h*.35&&layout.dividerY<h*.65);
  const margin=Math.min(12,h*.025);
  assert.ok(Math.abs(a.bottom-(h-margin))<.01&&Math.abs(b.top-margin)<.01,JSON.stringify({w,h,a,b}));
  assert.ok(Math.abs((a.bottom-a.top)-(b.bottom-b.top))<.01);
  assert.ok(a.orbTop>=layout.dividerY-.01&&b.orbBottom<=layout.dividerY+.01);
  assert.ok(Math.abs(a.orbX-b.orbX)<.01);
  const half=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth+18+12;
  const width=Math.max(...layout.mats.flatMap(m=>[-1,1].map(sign=>Math.abs(projectTablePoint3D(projection,m.x+half*m.scale,m.y+sign*TCG_MAT_HEIGHT*m.scale/2,0).x-w/2))));
  assert.ok(width<=w/2-margin+.01);
  const widthLimited=width>=w/2-margin-.01;
  if(!widthLimited)assert.ok(Math.abs(a.orbTop-layout.dividerY-3)<.01&&Math.abs(layout.dividerY-b.orbBottom-3)<.01,JSON.stringify({w,h,a,b}));
 }
});
test('team layouts keep every selected mat in the visible area and counters on their respective sides',()=>{
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]])for(const [near,far] of [[[0,1],[6,7]],[[0,1,2,3,4,5],[6,7,8,9,10,11]],[[0],[1,2,3,4,5,6,7,8,9,10,11]]]){
  const layout=fitScoreBattlefield(w,h,near,far,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT.cardWidth+18);
  assert.equal(layout.mats.length,near.length+far.length);
  for(const m of layout.mats){
   const a=measure(w,h,m);
   assert.ok(a.top>=-.01&&a.bottom<=h+.01,JSON.stringify({w,h,m,a}));
   assert.ok(m.enemy?a.orbBottom<=layout.dividerY+.01:a.orbTop>=layout.dividerY-.01,JSON.stringify({m,a,divider:layout.dividerY}));
   assert.ok(a.orbX-a.r>=-.01&&a.orbX+a.r<=w+.01);
  }
  assert.ok(layout.mats.some(m=>!m.enemy&&Math.abs(measure(w,h,m).bottom-h)<.01));
 }
});
