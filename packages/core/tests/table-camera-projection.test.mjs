import {unprojectTableHeight} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import test from 'node:test';import assert from 'node:assert/strict';
import {MAX_TABLE_CAMERA_TILT,makeTableProjection,projectTablePoint,unprojectTablePoint,projectTablePoint3D,perspectiveCameraPose} from '../../../apps/web/src/lib/tableCameraProjection.ts';
test('overhead projection has exact identity, angled projection has original center scale',()=>{
 const p=makeTableProjection(1280,900,0,0);assert.deepEqual(projectTablePoint(p,250,360),{x:250,y:360});
 const q=makeTableProjection(1280,900,Math.PI/6,0);
 const center=projectTablePoint(q,640,450),neighbor=projectTablePoint(q,640,451);
 assert.ok(Math.abs(center.x-640)<1e-8&&Math.abs(center.y-450)<1e-8);
 assert.ok(Math.abs(neighbor.y-center.y-1)<.002);
 assert.ok(projectTablePoint(q,641,450).x-center.x>1);
});
test('perspective pointer projection is invertible on desktop and mobile at all orbit angles',()=>{
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]])for(const t of [.1,Math.PI/6,Math.PI/3,Math.PI*4/9,MAX_TABLE_CAMERA_TILT])for(const y of [0,.7,Math.PI,5.7]){
  const p=makeTableProjection(w,h,t,y);
  for(const [x,z] of [[0,0],[w,h],[w*.37,h*.72],[w/2,h/2]]){
   const s=projectTablePoint(p,x,z),r=unprojectTablePoint(p,s.x,s.y);
   assert.ok(Math.hypot(r.x-x,r.y-z)<1e-7);
  }
 }
});

import {readFileSync} from 'node:fs';
import postcss from 'postcss';
test('tabletop styles parse and projected world rules retain the complete original selectors and declarations',()=>{
 const source=readFileSync(new URL('../../../apps/web/src/styles.css',import.meta.url),'utf8');
 const root=postcss.parse(source);
 const flat=[],projected=[];
 root.walkRules(rule=>{
  // The score-only foreground shares the native camera but is deliberately
  // not a child of the transformed planar camera surface.
  if(rule.selector==='.pixi-host>canvas.seneternal-score-foreground'){
   assert.deepEqual(rule.nodes.map(decl=>[decl.prop,decl.value,decl.important]),[
    ['transform','none',true],['opacity','1',true],['pointer-events','none',true]]);
   return;
  }
  if(/^\.pixi-host>(?:canvas|\.seneternal-(?:coin-above-card|rolled-die-above-card|dice-source-count|stack-count|deck-draw))(?=[\s:.>]|$)/.test(rule.selector))flat.push(rule);
  if(rule.selector.startsWith('.seneternal-camera-surface>')&&!rule.selector.endsWith('canvas:first-of-type'))projected.push(rule);
 });
 assert.ok(flat.length>=15);
 assert.deepEqual(projected.map(rule=>rule.toString()),flat.map(rule=>rule.toString().replaceAll('.pixi-host>','.seneternal-camera-surface>')));
});

import {PerspectiveCamera,Vector3} from 'three';
test('native 3D camera and canonical tabletop agree at all tested elevations and orbit angles',()=>{
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]])for(const t of [0,Math.PI/6,Math.PI/3,Math.PI*4/9,MAX_TABLE_CAMERA_TILT])for(const yaw of [0,.7,Math.PI,5.7]){
  const p=makeTableProjection(w,h,t,yaw),pose=perspectiveCameraPose(p.pose);
  const camera=new PerspectiveCamera(pose.fov,pose.aspect,.1,100000);
  camera.position.set(...pose.position);camera.up.set(...pose.up);
  camera.lookAt(...pose.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  for(const [x,y,z] of [[0,0,0],[w,h,0],[w*.37,h*.72,12],[w*.7,h*.3,-25],[w/2,h/2,100]]){
   const expected=projectTablePoint3D(p,x,y,z);
   const v=new Vector3(x,h-y,z).project(camera);
   const actual={x:(v.x+1)*w/2,y:(1-v.y)*h/2};
   assert.ok(Math.hypot(expected.x-actual.x,expected.y-actual.y)<1e-6,JSON.stringify({w,h,t,yaw,x,y,z,expected,actual}));
   if(z===0)assert.deepEqual(expected,projectTablePoint(p,x,y));
  }
 }
});
test('real elevation creates parallax and overhead has no planar distortion',()=>{
 const p=makeTableProjection(1280,900,Math.PI/4,.3);
 const a=projectTablePoint3D(p,640,450,0),b=projectTablePoint3D(p,640,450,40);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>20);
 const flat=makeTableProjection(1280,900,0,0);
 assert.deepEqual(projectTablePoint(flat,440,300),{x:440,y:300});
});

import {buildNativeTableGeometry,tablePhysicalDimensions} from '../../../apps/web/src/lib/tableSolidGeometry.ts';
test('physical table retains exact overhead footprint and uses closed three-dimensional timber surfaces and six supports',()=>{
 const points=Array.from({length:12},(_,i)=>({x:640+410*Math.cos(i*Math.PI/6),y:450+410*Math.sin(i*Math.PI/6)}));
 const {depth,floorDepth}=tablePhysicalDimensions(.25);
 const g=buildNativeTableGeometry(points,900,depth,floorDepth,190);
 assert.equal(g.legs,6);assert.equal(g.positions.length/3,g.uv.length/2);assert.equal(g.positions.length,g.colors.length);
 assert.equal(g.top.length,10*9);
 assert.ok([...g.positions,...g.uv,...g.colors,...g.top].every(Number.isFinite));
 assert.equal(Math.min(...g.positions.filter((_,i)=>i%3===2)),-floorDepth);
 assert.equal(Math.max(...g.positions.filter((_,i)=>i%3===2)),0);
 for(let i=0;i<g.top.length;i+=3){assert.equal(g.top[i+2],0);assert.ok(points.some(p=>Math.hypot(p.x-g.top[i],900-p.y-g.top[i+1])<1e-8));}
});


test('each structural timber object is independently closed and all six feet meet the independent floor',()=>{
 const points=Array.from({length:12},(_,i)=>({x:640+410*Math.cos(i*Math.PI/6),y:450+410*Math.sin(i*Math.PI/6)}));
 const {depth,floorDepth}=tablePhysicalDimensions(.25);
 const g=buildNativeTableGeometry(points,900,depth,floorDepth,190);
 assert.equal(g.supports.length,6);
 const parts=[g.apron,...g.supports];
 assert.equal(parts.reduce((n,p)=>n+p.count,0),g.positions.length/3);
 for(const [i,part] of parts.entries()){
  const xyz=g.positions.slice(part.start*3,(part.start+part.count)*3),edges=new Map();
  const key=v=>v.map(n=>n.toFixed(6)).join(',');
  for(let j=0;j<xyz.length;j+=9){
   const tri=[key(xyz.slice(j,j+3)),key(xyz.slice(j+3,j+6)),key(xyz.slice(j+6,j+9))];
   for(let k=0;k<3;k++){const e=[tri[k],tri[(k+1)%3]].sort().join('|');edges.set(e,(edges.get(e)||0)+1);}
  }
  assert.ok([...edges.values()].every(n=>n===2),'Closed physical mesh '+i);
  const z=xyz.filter((_,j)=>j%3===2);
  assert.equal(Math.min(...z),i===0?-depth:-floorDepth);
 }
});

 test('free orbit reaches five degrees above the tabletop without crossing the surface',()=>{
 const p=makeTableProjection(1280,900,Math.PI/2,0);
 assert.equal(p.pose.tilt,MAX_TABLE_CAMERA_TILT);
 const pose=perspectiveCameraPose(p.pose);
 assert.ok(pose.position[2]>0);
 assert.ok(Math.abs(Math.atan2(pose.position[2],Math.hypot(pose.position[0]-pose.target[0],pose.position[1]-pose.target[1]))-5*Math.PI/180)<1e-10);
 const foot=projectTablePoint3D(p,640,450,-170),top=projectTablePoint3D(p,640,450,0);
 assert.ok(foot.y-top.y>150,'Low orbit must reveal the vertical table structure');
 });

import {nativeCardDepth,CARD_THICKNESS,CARD_SURFACE} from '../../../apps/web/src/lib/nativeCardDepth.ts';
test('complete deck count produces one-card top and correctly layered underlay',()=>{
 for(const n of [2,10,60,100,200]){
 const top=nativeCardDepth(n,true,true),bottom=nativeCardDepth(n,false,true);
 assert.equal(top.layers,1);assert.equal(bottom.layers,n-1);
 assert.ok(Math.abs(top.base-(bottom.base+bottom.depth))<1e-8);
 assert.ok(Math.abs(top.base+top.depth-CARD_SURFACE-Math.min(42,n*CARD_THICKNESS))<1e-8);
 }
 assert.deepEqual(nativeCardDepth(1,true,false),{base:CARD_SURFACE,depth:CARD_THICKNESS,layers:1});
});

test('pinch dollies along the exact camera direction while keeping its facing and focal length',()=>{
 const a=makeTableProjection(1280,900,Math.PI/3,.7),b=makeTableProjection(1280,900,Math.PI/3,.7,1.5);
 const x=perspectiveCameraPose(a.pose),y=perspectiveCameraPose(b.pose);
 assert.equal(a.pose.yaw,b.pose.yaw);assert.equal(a.pose.tilt,b.pose.tilt);
 assert.ok(Math.abs(x.fov-y.fov)<1e-9);
 for(let i=0;i<3;i++)assert.ok(Math.abs((x.position[i]-x.target[i])/1.5-(y.position[i]-y.target[i]))<1e-8);
});

test('two finger translation changes position without changing elevation, facing or focal length',()=>{
 const a=makeTableProjection(1280,900,1.1,.8,1.2),b=makeTableProjection(1280,900,1.1,.8,1.2,130,-40);
 const x=perspectiveCameraPose(a.pose),y=perspectiveCameraPose(b.pose);
 assert.equal(x.position[2],y.position[2]);assert.equal(x.fov,y.fov);assert.deepEqual(x.up,y.up);
 assert.ok(Math.abs(y.position[0]-x.position[0]-130)<1e-8);
 assert.ok(Math.abs(y.position[1]-x.position[1]-40)<1e-8);
 const center=projectTablePoint3D(b,770,410,0);assert.ok(Math.hypot(center.x-640,center.y-450)<1e-8);
 const top=projectTablePoint3D(b,820,490,12),point=unprojectTableHeight(b,top.x,top.y,12);assert.ok(Math.hypot(point.x-820,point.y-490)<1e-8);
});

import {createFreeTableCamera,lookFreeTableCamera,panFreeTableCamera,dollyFreeTableCamera,makeFreeTableProjection,freeCameraBasis} from '../../../apps/web/src/lib/tableCameraProjection.ts';
test('first-person look turns in the requested direction without orbiting or changing the lens',()=>{
 const start=createFreeTableCamera(1280,900,.8),basis=freeCameraBasis(start.yaw,start.tilt);
 for(const [dx,dy,axis,sign] of [[55,0,'right',1],[-55,0,'right',-1],[0,-40,'up',1],[0,40,'up',-1]]){
  const next=lookFreeTableCamera(start,dx,dy),f=freeCameraBasis(next.yaw,next.tilt).forward;
  assert.deepEqual(next.eye,start.eye);assert.equal(next.focalLength,start.focalLength);
  assert.ok(sign*f.reduce((sum,v,i)=>sum+v*basis[axis][i],0)>0,'Look direction: '+axis+' '+sign);
 }
 const up=lookFreeTableCamera(start,0,-500);
 assert.ok(freeCameraBasis(up.yaw,up.tilt).forward[2]>0,'Can look above the horizon');
});
test('free camera forward and reverse move along precisely the same optical axis, with fixed focal length',()=>{
 const start=lookFreeTableCamera(createFreeTableCamera(1280,900,.9),70,-25);
 const f=freeCameraBasis(start.yaw,start.tilt).forward;
 for(const ratio of [1.2,.8]){
  const next=dollyFreeTableCamera(start,ratio),delta=next.eye.map((v,i)=>v-start.eye[i]),along=delta.reduce((sum,v,i)=>sum+v*f[i],0);
  assert.ok(along*Math.log(ratio)>0);assert.ok(Math.hypot(...delta.map((v,i)=>v-along*f[i]))<1e-8);
  assert.equal(next.yaw,start.yaw);assert.equal(next.tilt,start.tilt);assert.equal(next.focalLength,start.focalLength);
 }
 const panned=panFreeTableCamera(start,50,-30);assert.equal(panned.eye[2],start.eye[2]);assert.equal(panned.yaw,start.yaw);assert.equal(panned.tilt,start.tilt);assert.equal(panned.focalLength,start.focalLength);
});
test('first person Three camera, DOM projection and raised surface picking remain identical after movement',()=>{
 const initial=createFreeTableCamera(1280,900,.8),legacy=makeTableProjection(1280,900,.8,0);
 for(const [x,y,z] of [[640,450,0],[220,430,35],[890,660,-100]]){
  const a=projectTablePoint3D(legacy,x,y,z),b=projectTablePoint3D(makeFreeTableProjection(initial),x,y,z);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8,'Initial appearance must remain identical');
 }
 const view=dollyFreeTableCamera(panFreeTableCamera(lookFreeTableCamera(initial,80,-45),100,-30),1.25);
 const p=makeFreeTableProjection(view),pose=perspectiveCameraPose(p.pose);
 const c=new PerspectiveCamera(pose.fov,pose.aspect,.1,100000);c.position.set(...pose.position);c.up.set(...pose.up);c.lookAt(...pose.target);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 for(const [x,y,z] of [[640,450,0],[220,430,35],[890,660,-100]]){
  const actual=new Vector3(x,900-y,z).project(c),screen=projectTablePoint3D(p,x,y,z);
  assert.ok(Math.hypot((actual.x+1)*640-screen.x,(1-actual.y)*450-screen.y)<1e-7);
  const picked=unprojectTableHeight(p,screen.x,screen.y,z);assert.ok(Math.hypot(picked.x-x,picked.y-y)<1e-7);
 }
});

import {createSeatedTableCamera,freeCameraBasis as seatedBasis} from '../../../apps/web/src/lib/tableCameraProjection.ts';
test('seated camera is centered just beyond the actual near table edge and looks down',()=>{
 for(const [width,height] of [[1280,900],[390,844],[1920,1080]]){
  const x=width*.43,y=height*.46,r=Math.min(width,height)*.34;
  const points=[{x:x-r,y:y-r},{x:x+r,y:y-r},{x:x+r,y:y+r},{x:x-r,y:y+r}];
  const c=createSeatedTableCamera(width,height,points);
  assert.ok(Math.abs(c.eye[0]-x)<1e-7);assert.ok(c.eye[1]<height-y-r);assert.ok(c.eye[2]>0);
  const f=seatedBasis(c.yaw,c.tilt).forward;assert.ok(f[1]>0&&f[2]<0);
  const p=makeFreeTableProjection(c);const s=projectTablePoint(p,x,y);const q=unprojectTablePoint(p,s.x,s.y);
  assert.ok(Math.hypot(q.x-x,q.y-y)<1e-7);
 }
});

test('seated camera frames the near edge of the play area inside the viewport',()=>{
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]]){
  const r=Math.min(w,h)*.34,points=[{x:w/2-r,y:h/2-r},{x:w/2+r,y:h/2-r},{x:w/2+r,y:h/2+r},{x:w/2-r,y:h/2+r}];
  const p=makeFreeTableProjection(createSeatedTableCamera(w,h,points)),near=projectTablePoint(p,w/2,h/2+r);
  const play=projectTablePoint(p,w/2,h/2+r*1580/1650);
  assert.ok(play.y>0&&play.y<h,JSON.stringify({near,play}));
 }
});

// The lower apron, not the top rim, is the actual bottom of the table.
test('seated camera anchors the lower apron to the viewport bottom and fits the player mat',()=>{
 for(const [w,h] of [[957,672],[957,971],[1280,900],[390,844],[1920,1080],[844,390]]){
  const r=Math.min(w,h)*.34,cx=w*.43,cy=h*.46,depth=r*104/1650,points=Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6-Math.PI/2-Math.PI/12;
   return {x:cx+r/Math.cos(Math.PI/12)*Math.cos(a),y:cy+r/Math.cos(Math.PI/12)*Math.sin(a)};
  });
  const p=makeFreeTableProjection(createSeatedTableCamera(w,h,points,depth));
  const lower=projectTablePoint3D(p,cx,cy+r*.958,-depth);
  assert.ok(lower.y>=h-1e-7,JSON.stringify(lower));
  const plate=projectTablePoint3D(p,cx,cy+r*(1+9/1650),r*7/1650);
  assert.ok(plate.y>=h*1.006-1e-7,JSON.stringify(plate));
  const outer=1580/1650*r,inner=(1580-388)/1650*r,halfWidth=301/1650*r;
  for(const x of [-halfWidth,halfWidth])for(const y of [inner,outer]){
   const q=projectTablePoint(p,cx+x,cy+y);
   assert.ok(q.x>0&&q.x<w&&q.y>0&&q.y<h,JSON.stringify(q));
  }
  const pose=perspectiveCameraPose(p.pose),camera=new PerspectiveCamera(pose.fov,pose.aspect,.1,100000);
  camera.position.set(...pose.position);camera.up.set(...pose.up);camera.lookAt(...pose.target);
  camera.setViewOffset(w,h,0,h/2-p.pose.principalY,w,h);camera.updateMatrixWorld(true);
  const v=new Vector3(cx,h-(cy+r*.958),-depth).project(camera);
  assert.ok(Math.abs((1-v.y)*h/2-lower.y)<1e-7);
  if(w===957&&h===672){const near=projectTablePoint(p,cx,cy+outer),far=projectTablePoint(p,cx,cy+inner);assert.ok(near.y/h>.87&&near.y/h<.97);assert.ok(far.y/h>.40&&far.y/h<.50);}
 }
});

import {cardAttachedProjection} from '../../../apps/web/src/lib/tableCameraProjection.ts';
test('card controls share exact projected card-local corners at native face height',()=>{
 const p=makeFreeTableProjection(createSeatedTableCamera(957,672,[{x:100,y:100},{x:800,y:100},{x:800,y:600},{x:100,y:600}]));
 for(const angle of [0,45,90,137,270])for(const scale of [.5,1,2]){
  const r=angle*Math.PI/180,co=Math.cos(r)*scale,si=Math.sin(r)*scale;
  const affine=[co,si,-si,co,460,500],z=12;
  const m=cardAttachedProjection(p,affine,z).slice(9,-1).split(',').map(Number);
  for(const [x,y] of [[-31,-44],[31,44],[0,0],[36,0],[0,-50]]){
   const expected=projectTablePoint3D(p,affine[0]*x+affine[2]*y+affine[4],affine[1]*x+affine[3]*y+affine[5],z);
   const w=m[3]*x+m[7]*y+m[15],actual={x:(m[0]*x+m[4]*y+m[12])/w,y:(m[1]*x+m[5]*y+m[13])/w};
   assert.ok(Math.hypot(expected.x-actual.x,expected.y-actual.y)<1e-8);
  }
 }
});

test('cursor dolly preserves the projected point under the cursor in both directions',async()=>{
 const {dollyFreeTableCameraAt}=await import('../../../apps/web/src/lib/tableCameraProjection.ts');
 for(const [w,h] of [[1280,900],[390,844],[1920,1080]])for(const [x,y] of [[w*.26,h*.48],[w*.72,h*.66],[w/2,h/2]]){
  const start=createFreeTableCamera(w,h,.62),projection=makeFreeTableProjection(start);
  const world=unprojectTablePoint(projection,x,y);
  for(const ratio of [.85,1.18]){
   const next=dollyFreeTableCameraAt(start,ratio,25,x,y);
   const p=projectTablePoint(makeFreeTableProjection(next),world.x,world.y);
   assert.ok(Math.hypot(p.x-x,p.y-y)<1e-6,JSON.stringify({x,y,p,w,h,ratio}));
   assert.equal(next.yaw,start.yaw);assert.equal(next.tilt,start.tilt);assert.equal(next.focalLength,start.focalLength);
  }
 }
});
