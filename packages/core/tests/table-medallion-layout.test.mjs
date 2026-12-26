import test from 'node:test';
import assert from 'node:assert/strict';
import {TABLE_MEDALLION_DIAMETER,TableMedallionLayout} from '../../../apps/web/src/lib/tableMedallionLayout.ts';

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
