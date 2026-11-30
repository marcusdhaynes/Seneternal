import test from 'node:test';
import assert from 'node:assert/strict';
import {playmatZoomAssist,ownMatZoomIntent,centeredMatPan} from '../../../apps/web/src/lib/playmatZoomAssist.ts';
test('inward zoom gently assists horizontal alignment, with vertical bias only over the mat',()=>{
 const a=playmatZoomAssist(1000,800,560,450,1.2,true);
 assert.ok(a.x<0&&a.x>-6);assert.ok(a.y<0&&a.y>-5);
 assert.equal(playmatZoomAssist(1000,800,560,450,1.2,false).y,0);
 assert.deepEqual(playmatZoomAssist(1000,800,900,750,1.2,true),{x:0,y:0});
 assert.deepEqual(playmatZoomAssist(1000,800,560,450,.9,true),{x:0,y:0});
 assert.deepEqual(playmatZoomAssist(1000,800,500,400,1.2,true),{x:0,y:0});
 assert.ok(Math.abs(playmatZoomAssist(1000,800,560,450,1.01,true).x)<Math.abs(a.x));
});

test('self-mat targeting uses both local axes with a narrow edge tolerance',()=>{
 assert.equal(ownMatZoomIntent(0,0,580,388),true);
 assert.equal(ownMatZoomIntent(310,200,580,388),true);
 assert.equal(ownMatZoomIntent(350,0,580,388),false);
 assert.equal(ownMatZoomIntent(0,-240,580,388),false);
});
test('final camera correction centers both axes without changing magnification',()=>{
 for(const [w,h,x,y,px,py] of [[1000,800,610,510,31,-40],[390,844,105,630,-150,90],[1600,900,800,450,0,0]]){
   const result=centeredMatPan(w,h,x,y,px,py);
   assert.equal(x+result.panX-px,w/2);
   assert.equal(y+result.panY-py,h/2);
 }
});
