import test from 'node:test';
import assert from 'node:assert/strict';
import {TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT} from '../src/index.ts';
import {fitScoreBattlefield} from '../../../apps/web/src/lib/battlefieldScoreFit.ts';
import {makeLockedBattleProjection,projectTablePoint3D} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z,SCORE_ORB_MIN_RADIUS_PX,SCORE_PLINTH_HALF_DEPTH,DUEL_WALL_DEPTH,clampBattleScorePosition} from '../../../apps/web/src/lib/scoreOrbDimensions.ts';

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
test('foreground-biased duel fits complete mats and counter backs touch the stone wall',()=>{
 // Five supplied reference aspect ratios, plus desktop, portrait phone,
 // landscape phone and ultrawide. Ten nearby viewport passes per case.
 const sizes=[[725,407],[638,480],[960,720],[738,414],[399,300],[480,360],[1408,1056],[1000,597],[1280,900],[1920,1080],[957,672],[1410,1008],[390,844],[844,390],[3440,1440],[320,568]];
 for(let pass=0;pass<10;pass++)for(const [width,height] of sizes){
  const w=width+pass*3,h=height+pass*2;
  const layout=fitScoreBattlefield(w,h,[0],[6],TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT.cardWidth+18,true);
  const [own,enemy]=layout.mats,a=measure(w,h,own,true),b=measure(w,h,enemy,true);
  const projection=makeLockedBattleProjection(w,h,true);
  assert.equal(projection.pose.yaw,0);assert.ok(projection.pose.tilt>.65&&projection.pose.tilt<.85);
  assert.ok(own.scale>0&&Math.abs(own.scale-enemy.scale)<1e-9,'Mats share one physical width, not independent perspective compensation');
  assert.ok((a.bottom-a.top)/(b.bottom-b.top)>1.15,'Foreground field must appear taller through genuine perspective');
  const visibleWidth=m=>projectTablePoint3D(projection,m.x+TCG_MAT_WIDTH*m.scale/2,m.y,0).x-projectTablePoint3D(projection,m.x-TCG_MAT_WIDTH*m.scale/2,m.y,0).x;
  assert.ok(visibleWidth(own)/visibleWidth(enemy)>1.05,'Foreground must also be visibly wider');
  const edge=(m,side,end)=>projectTablePoint3D(projection,m.x+side*TCG_MAT_WIDTH*m.scale/2,m.y+end*TCG_MAT_HEIGHT*m.scale/2,0);
  // All four longitudinal edge segments must share the same vanishing
  // point, far behind the opponent, exactly as a continuous duel table.
  const vanishing=(m)=>{
   const a=edge(m,-1,-1),b=edge(m,-1,1),c=edge(m,1,-1),d=edge(m,1,1);
   const k=(b.x-a.x)/(b.y-a.y),j=(d.x-c.x)/(d.y-c.y);
   const y=(c.x-a.x+k*a.y-j*c.y)/(k-j);
   return {x:a.x+k*(y-a.y),y};
  };
  const v=vanishing(own),u=vanishing(enemy);
  assert.ok(Math.hypot(v.x-u.x,v.y-u.y)<.001);
  assert.ok(Math.abs(v.x-w/2)<.001&&v.y<-h&&v.y>-3*h);
  assert.ok(layout.dividerY<h/2,'Divider must sit above screen midpoint');
  assert.ok(Math.abs(own.y-(TCG_MAT_HEIGHT/2+2*SCORE_PLINTH_HALF_DEPTH)*own.scale-layout.dividerPlaneY-DUEL_WALL_DEPTH/2)<.001);
  assert.ok(Math.abs(layout.dividerPlaneY-DUEL_WALL_DEPTH/2-enemy.y-(TCG_MAT_HEIGHT/2+2*SCORE_PLINTH_HALF_DEPTH)*enemy.scale)<.001);
  assert.ok(a.orbTop>=0&&a.orbBottom<=h&&b.orbTop>=0&&b.orbBottom<=h);
  const half=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth+18+32;
  for(const m of layout.mats)for(const sx of [-1,1])for(const sy of [-1,1]){
   const x=m.x+sx*half*m.scale,y=m.y+sy*(TCG_MAT_HEIGHT/2+12)*m.scale;
   assert.ok(x>=2-.001&&x<=w-2+.001&&y>=2-.001&&y<=h-2+.001,'Unprojected Pixi source must contain complete mat');
   const q=projectTablePoint3D(projection,x,y,0);
   assert.ok(q.x>=Math.min(24,w*.05)-.001&&q.x<=w-Math.min(24,w*.05)+.001);
   assert.ok(q.y>=Math.min(26,h*.04)-.001&&q.y<=h-Math.min(54,h*.08)+.001);
  }
  assert.ok(Math.abs(projectTablePoint3D(projection,w/2,layout.dividerPlaneY,0).y-layout.dividerY)<.001);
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

test('stored and dragged score positions never cross either side of the physical duel divider',()=>{
 const home=-TCG_MAT_HEIGHT/2-SCORE_PLINTH_HALF_DEPTH;
 const old={x:120,y:home-500};
 const clamped=clampBattleScorePosition(old,TCG_MAT_HEIGHT);
 assert.deepEqual(old,{x:120,y:home-500},'Do not overwrite saved preferences');
 assert.deepEqual(clamped,{x:120,y:home});
 assert.deepEqual(clampBattleScorePosition({x:-120,y:home+90},TCG_MAT_HEIGHT),{x:-120,y:home+90});
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]]){
  const layout=fitScoreBattlefield(w,h,[0],[6],TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT.cardWidth+18,true);
  for(const m of layout.mats){
   const edge=m.y+(m.enemy?-1:1)*(clamped.y-SCORE_PLINTH_HALF_DEPTH)*m.scale;
   const wallEdge=layout.dividerPlaneY+(m.enemy?-1:1)*DUEL_WALL_DEPTH/2;
   assert.ok(Math.abs(edge-wallEdge)<.001,JSON.stringify({m,edge,wallEdge}));
  }
 }
});
