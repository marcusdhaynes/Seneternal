import test from 'node:test';
import assert from 'node:assert/strict';
import {playmatZoomAssist,ownMatZoomIntent,centeredMatPan,ownMatNearCenter,matViewportCoverage,matZoomPolicy} from '../../../apps/web/src/lib/playmatZoomAssist.ts';
test('inward zoom gently assists horizontal alignment, with vertical bias only over the mat',()=>{
 const a=playmatZoomAssist(1000,800,560,450,1.2,true);
 assert.ok(a.x<-10&&a.x>-30);assert.ok(a.y<-10&&a.y>-25);
 assert.equal(playmatZoomAssist(1000,800,560,450,1.2,false).y,0);
 assert.deepEqual(playmatZoomAssist(1000,800,900,750,1.2,false),{x:0,y:0});
 const edge=playmatZoomAssist(1000,800,900,750,1.2,true);
 assert.ok(edge.x<-80&&edge.y<-80,'confirmed own-mat zoom also assists from the edge');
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

test('confirmed zoom corrects both axes continuously rather than waiting for pointer release',()=>{
 let x=720,y=610;
 for(let i=0;i<12;i++){
   const step=playmatZoomAssist(1000,800,x,y,1.15,true);
   const before=Math.hypot(x-500,y-400);
   x+=step.x;y+=step.y;
   assert.ok(Math.hypot(x-500,y-400)<before);
 }
 assert.ok(Math.abs(x-500)<16&&Math.abs(y-400)<16);
 const settle=centeredMatPan(1000,800,x,y,0,0);
 assert.ok(Math.abs(x+settle.panX-500)<1e-8);
 assert.ok(Math.abs(y+settle.panY-400)<1e-8);
});
test('near-center intent is limited to the central viewport',()=>{
 assert.equal(ownMatNearCenter(1000,800,700,500),true);
 assert.equal(ownMatNearCenter(1000,800,900,500),false);
 assert.equal(ownMatNearCenter(1000,800,500,750),false);
});

const intent={onOwn:true,nearOwn:true,nearCenter:true,explicitOther:false,continuing:true};
test('viewport-dependent full mat fit releases zoom for detail inspection',()=>{
 for(const [w,h] of [[1920,1080],[390,844],[1024,768]]){
   const scale=Math.min(w/580,h/388);
   assert.ok(Math.abs(matViewportCoverage(w,h,580,388,scale)-1)<1e-10);
   assert.equal(matZoomPolicy({...intent,beforeCoverage:1.05,afterCoverage:1.3}).assist,false);
 }
});
test('own-mat approach strengthens, then large wheel steps hand off at fit',()=>{
 const early=matZoomPolicy({...intent,beforeCoverage:.3,afterCoverage:.36});
 const late=matZoomPolicy({...intent,beforeCoverage:.75,afterCoverage:.9});
 assert.ok(early.assist&&early.settle&&late.gain>early.gain);
 const crossing=matZoomPolicy({...intent,beforeCoverage:.8,afterCoverage:1.2});
 assert.equal(crossing.gain,1);
 assert.equal(crossing.settle,false);
 assert.ok(Math.abs(crossing.approachFraction-1/1.2)<1e-10);
});
test('other mats and table objects override retained zoom intent immediately',()=>{
 assert.equal(matZoomPolicy({...intent,explicitOther:true,beforeCoverage:.6,afterCoverage:.8}).assist,false);
 assert.equal(matZoomPolicy({...intent,onOwn:false,nearOwn:false,nearCenter:false,beforeCoverage:.6,afterCoverage:.8}).assist,false);
 assert.equal(matZoomPolicy({...intent,onOwn:false,nearOwn:true,beforeCoverage:.6,afterCoverage:.8}).assist,true);
 assert.equal(matZoomPolicy({...intent,beforeCoverage:.8,afterCoverage:.7}).assist,false);
});
