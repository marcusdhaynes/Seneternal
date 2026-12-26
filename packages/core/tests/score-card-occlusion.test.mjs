import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTableProjection,projectTablePoint3D} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import {scoreCardMask,polygonBounds,polygonHull} from '../../../apps/web/src/lib/scoreCardOcclusion.ts';
test('score masks map the projected score silhouette to card artwork through raised rotated perspective',()=>{
 for(const t of [0,.6,1.2])for(const yaw of [0,.8,2.2]){
  const p=makeTableProjection(1280,900,t,yaw),a=[.25,.12,-.12,.25,625,430],z=12,w=248,h=352;
  const points=[{x:20,y:40},{x:70,y:40},{x:70,y:90},{x:20,y:90}].map(({x,y})=>projectTablePoint3D(p,a[0]*x+a[2]*y+a[4],a[1]*x+a[3]*y+a[5],z));
  const mask=scoreCardMask(p,a,z,w,h,[{points,bounds:polygonBounds(points)}]);assert.ok(mask);
  assert.match(decodeURIComponent(mask),/20\.00,40\.00 70\.00,40\.00 70\.00,90\.00 20\.00,90\.00/);
  assert.equal(scoreCardMask(p,a,z,w,h,[{points:[],bounds:{left:-1000,right:-900,top:-1000,bottom:-900}}]),'');
 }
});
test('foreground geometry hull rejects interior points',()=>{assert.equal(polygonHull([{x:0,y:0},{x:0,y:5},{x:5,y:0},{x:5,y:5},{x:1,y:2}]).length,4);});
