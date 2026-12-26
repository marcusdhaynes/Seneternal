import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTableProjection} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import {TABLE_MEDALLION_DIAMETER,TableMedallionLayout,tableMedallionDiameter,projectedMedallionScale} from '../../../apps/web/src/lib/tableMedallionLayout.ts';

test('fixed 40px medallions reserve distinct screen centers at every zoom and orientation',()=>{
 for(const [w,h] of [[1280,900],[390,844],[844,390]]){
  for(const zoom of [.035,.25,1,2,8]){
   const anchors=Array.from({length:9},(_,i)=>({x:w/2+(i%3)*12*zoom,y:h/2+Math.floor(i/3)*12*zoom}));
   const layout=new TableMedallionLayout();layout.reset(w,h);
   const placed=anchors.map(p=>layout.place(p));
   layout.reset(w,h);const repeated=anchors.map(p=>layout.place(p));
   assert.deepEqual(placed,repeated);
   assert.deepEqual(placed[0],anchors[0]);
   for(const [i,p] of placed.entries()){
    assert.ok(p.x>=20&&p.x<=w-20&&p.y>=20&&p.y<=h-20);
    assert.ok(placed.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=TABLE_MEDALLION_DIAMETER+3.99));
   }
  }
 }
});
test('offscreen controls remain offscreen, edge anchors stay accessible',()=>{
 const layout=new TableMedallionLayout();layout.reset(320,600);
 assert.deepEqual(layout.place({x:-100,y:100}),{x:-100,y:100});
 assert.deepEqual(layout.place({x:1,y:1}),{x:20,y:20});
});

test('dense 40-control fixture fits with deterministic bounded placement',()=>{
 const layout=new TableMedallionLayout();layout.reset(1280,900);
 const placed=Array.from({length:40},()=>layout.place({x:640,y:450}));
 assert.ok(placed.every((p,i)=>placed.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=43.99)));
});

test('40px one-to-one scales proportionally with card zoom and actual tilted projection',()=>{
 assert.equal(tableMedallionDiameter(1,1280,900),40);
 assert.equal(tableMedallionDiameter(.8,1280,900),32);
 assert.equal(tableMedallionDiameter(2,1280,900),80);
 assert.equal(tableMedallionDiameter(4,1280,900),160);
 assert.equal(tableMedallionDiameter(.05,1280,900),24);
 assert.equal(tableMedallionDiameter(20,390,844),130);
 for(const a of [0,.6,1.4]){
  const c=Math.cos(a),s=Math.sin(a);
  assert.ok(Math.abs(projectedMedallionScale(null,{x:600,y:400},0,[2*c,2*s,-2*s,2*c])-2)<1e-12);
  const p=makeTableProjection(1280,900,.65,.2);
  const first=projectedMedallionScale(p,{x:640,y:450},0,[c,s,-s,c]);
  const second=projectedMedallionScale(p,{x:640,y:450},0,[2*c,2*s,-2*s,2*c]);
  assert.ok(Math.abs(second/first-2)<.002);
 }
});
test('variable-sized controls reserve true radii, with larger and smaller neighbors',()=>{
 const layout=new TableMedallionLayout(),w=1000,h=750,anchor={x:500,y:375};
 const sizes=[80,24,44,62,35,105,24,35,42,57,32,24];
 layout.reset(w,h);const positions=sizes.map(d=>layout.place(anchor,d));
 positions.forEach((p,i)=>{
  assert.ok(p.x-sizes[i]/2>=0&&p.x+sizes[i]/2<=w&&p.y-sizes[i]/2>=0&&p.y+sizes[i]/2<=h);
  assert.ok(positions.slice(0,i).every((q,j)=>Math.hypot(p.x-q.x,p.y-q.y)>=(sizes[i]+sizes[j])/2+3.99),JSON.stringify({positions,sizes}));
 });
 layout.reset(w,h);assert.deepEqual(sizes.map(d=>layout.place(anchor,d)),positions);
});
