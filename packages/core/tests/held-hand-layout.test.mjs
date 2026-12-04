import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handPoint,readHandPositions,fillHandPositions,placeHandCards,layoutHand} from '../../../apps/web/src/lib/heldHandLayout.ts';
const g={width:1000,height:200,cardWidth:110,cardHeight:156};
test('free drop preserves off-center and vertical anchors, isolated card upright',()=>{
 const p=handPoint(170,110,{left:20,top:10,width:1000,height:200});
 assert.deepEqual(p,{x:.15,y:.5});
 const saved=placeHandCards({},['a'],p,g);
 assert.deepEqual(layoutHand(['a'],saved,g),[{id:'a',x:.15,y:.5,angle:0,z:10}]);
});
test('independent nearby groups fan only around their own anchors',()=>{
 const p={a:{x:.12,y:.7},b:{x:.18,y:.7},c:{x:.75,y:.8},d:{x:.81,y:.8},e:{x:.45,y:.3}};
 const out=layoutHand(Object.keys(p),p,g);
 assert.deepEqual(out.map(c=>[c.id,c.angle]),[['a',-2],['b',2],['e',0],['c',-2],['d',2]]);
 for(const c of out)assert.equal(c.x,p[c.id].x);
});
test('dragging across another card reorders by position without relocating isolated cards',()=>{
 const p={a:{x:.12,y:.7},b:{x:.32,y:.7},c:{x:.7,y:.7}};
 const next=placeHandCards(p,['a'],{x:.92,y:.6},g);
 assert.deepEqual(layoutHand(['a','b','c'],next,g).map(c=>c.id),['b','c','a']);
 assert.deepEqual(next.b,p.b);assert.deepEqual(next.c,p.c);
});
test('overlapping anchors expose individual cards without centering the group',()=>{
 const p=Object.fromEntries(['a','b','c'].map(id=>[id,{x:.1,y:.8}]));
 const cards=layoutHand(Object.keys(p),p,g);
 assert.ok(cards[1].x-cards[0].x>=.0179);
 assert.ok(Math.abs(cards.reduce((n,c)=>n+c.x,0)/3-.1)<1e-9);
 assert.ok(cards.every(c=>c.x<.2));
});
test('draws, departures, resize and reload preserve existing chosen anchors',()=>{
 const p={a:{x:.08,y:.25},b:{x:.83,y:.78}};
 const next=fillHandPositions(['a','b','c'],p,g);
 assert.deepEqual(next.a,p.a);assert.deepEqual(next.b,p.b);
 assert.equal(fillHandPositions(['a'],next,{...g,width:600}),next);
 assert.deepEqual(readHandPositions(JSON.stringify(next)),next);
 assert.deepEqual(readHandPositions('invalid'),{});
});
test('multi-card return stays around the drop; edge clamping only',()=>{
 const p=placeHandCards({},['a','b','c'],{x:.85,y:.65},g);
 assert.equal(p.b.x,.85);assert.ok(p.a.x>.8&&p.c.x<.9);
 assert.deepEqual(handPoint(-5,300,{left:0,top:0,width:1000,height:200}),{x:0,y:1});
});
