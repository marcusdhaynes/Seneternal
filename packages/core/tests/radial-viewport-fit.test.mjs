import test from 'node:test';import assert from 'node:assert/strict';import {fitRadialViewport,playmatRadialDockLine,validRadialPlacement,snapRadial} from '../../../apps/web/src/lib/radialPlacement.ts';
const X={x:1,y:0},Y={x:0,y:1};
test('outermost bottom binding is the actual hub center and older saved anchors migrate',()=>{
 const line=playmatRadialDockLine(240);
 assert.equal(line,128);
 assert.deepEqual(validRadialPlacement({x:0,y:120,docked:true,collapsed:false},300,240,line),{x:0,y:128,docked:true,collapsed:false});
 assert.equal(snapRadial(90,130,300,240,false,line).y,128);
});
for(let pass=0;pass<10;pass++)test('radial wall clearance: every edge and corner pass '+(pass+1),()=>{
 const r=70+pass,w=320,h=240,pad=8;
 for(const x of [0,w/2,w])for(const y of [0,h/2,h]){
  const f=fitRadialViewport({x,y},X,Y,r,w,h,false,false,pad);
  assert.ok(f.x-r*f.scale>=pad-1e-8&&f.x+r*f.scale<=w-pad+1e-8);
  assert.ok(f.y-r*f.scale>=pad-1e-8&&f.y+r*f.scale<=h-pad+1e-8);
 }
 const dock=fitRadialViewport({x:160,y:90},X,Y,r,w,h,true,false,pad);
 assert.equal(dock.y,90);assert.equal(dock.scale,1);
 const closed=fitRadialViewport({x:160,y:220},X,Y,r,w,h,true,true,pad);
 assert.ok(closed.y>fitRadialViewport({x:160,y:220},X,Y,r,w,h,true,false,pad).y);
 const small=fitRadialViewport({x:10,y:10},X,Y,r,40,35,false,false,pad);
 assert.ok(small.scale<1);assert.ok(small.x+r*small.scale<=32+1e-8);
});
for(let seat=0;seat<12;seat++)test('rotated half-circle stays inside all viewport edges seat '+seat,()=>{
 const angle=seat*Math.PI/6,a={x:Math.cos(angle),y:Math.sin(angle)},b={x:-Math.sin(angle),y:Math.cos(angle)};
 const fit=fitRadialViewport({x:3,y:238},a,b,85,320,240,true,false);
 for(let i=0;i<=180;i++){const t=i*Math.PI/180,x=Math.cos(t)*85*fit.scale,y=Math.sin(t)*85*fit.scale;
  const px=fit.x+a.x*x+b.x*y,py=fit.y+a.y*x+b.y*y;
  assert.ok(px>=8-1e-7&&px<=312+1e-7&&py>=8-1e-7&&py<=232+1e-7);
 }
});
