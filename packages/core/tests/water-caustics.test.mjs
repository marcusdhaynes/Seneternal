import test from 'node:test';
import assert from 'node:assert/strict';
import {waterRay,refractWaterSlope,waterColor,waterDelta,WATER_WAVES} from '../../../apps/web/src/lib/waterCaustics.ts';
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('flat surface passes vertical light straight through',()=>assert.deepEqual(refractWaterSlope(.25,.75,0,0,0),[.25,.75]));
test('wave spectrum contains independent moving wave directions and periods',()=>{
 assert.equal(WATER_WAVES.length,6);assert.equal(new Set(WATER_WAVES.map(w=>w[4])).size,6);
});
for(let i=0;i<20;i++)test('continuous refraction and visible motion at sample '+i,()=>{
 const x=.08+(i%5)*.19,y=.11+Math.floor(i/5)*.36,t=i*.17;
 const a=waterRay(x,y,t),b=waterRay(x,y,t+1/60),c=waterRay(x,y,t+.8);
 assert.ok([...a,...b,...c].every(Number.isFinite));
 assert.ok(delta(a,b)<.02);
 assert.ok(delta(a,b)>1e-6);
 assert.ok(delta(a,c)>.0001);
});
test('ray field focuses and disperses light, rather than translating a texture',()=>{
 let min=Infinity,max=-Infinity;
 const e=.0001;
 for(let x=.05;x<1;x+=.04)for(let y=.05;y<1.4;y+=.04){
  const p=waterRay(x,y,0),a=waterRay(x+e,y,0),b=waterRay(x,y+e,0);
  const det=((a[0]-p[0])*(b[1]-p[1])-(a[1]-p[1])*(b[0]-p[0]))/(e*e);
  min=Math.min(min,det);max=Math.max(max,det);
 }
 assert.ok(min<0&&max>2);
});
test('fixed purple palette and capped time step prevent global flashes and jumps',()=>{
 const a=waterColor(0),b=waterColor(1);assert.ok(b[2]>b[0]&&b[0]>b[1]);assert.ok(b[2]<130);assert.ok(a[2]<5);
 assert.equal(waterDelta(10000),.05);assert.equal(waterDelta(-10),0);
});
