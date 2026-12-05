import test from 'node:test';
import assert from 'node:assert/strict';
import {fillHandAnchors,layoutHeldHand,handAnchorAt} from '../../../apps/web/src/lib/heldHandLayout.ts';

test('full rail accepts both edges, arbitrary gaps and natural left/right reorder',()=>{
  const width=1000,card=100;
  assert.equal(handAnchorAt(50,width,card),0);
  assert.equal(handAnchorAt(950,width,card),1);
  const anchors=new Map([['a',.1],['b',.4],['c',.9]]);
  anchors.set('a',handAnchorAt(815,width,card));
  const layout=layoutHeldHand(anchors,width,card);
  assert.deepEqual(layout.map(c=>c.id),['b','a','c']);
  assert.deepEqual(layout.map(c=>c.x),[.4,.85,.9]);
});
test('far apart cards stay upright; independent close groups fan without anchor changes',()=>{
  const anchors=new Map([['a',.05],['b',.07],['solo',.45],['c',.85],['d',.87]]);
  const layout=layoutHeldHand(anchors,1000,100);
  assert.deepEqual(layout.map(c=>c.x),[.05,.07,.45,.85,.87]);
  assert.ok(layout[0].angle<0&&layout[1].angle>0);
  assert.equal(layout[2].angle,0);
  assert.ok(layout[3].angle<0&&layout[4].angle>0);
});
test('drawing, removing and resizing never recenter surviving anchors',()=>{
  const initial=new Map([['left',0],['right',1],['middle',.43]]);
  const next=fillHandAnchors(['left','right','middle','drawn'],initial,1000,100);
  for(const [id,x] of initial)assert.equal(next.get(id),x);
  const removed=fillHandAnchors(['left','right'],next,320,86);
  assert.deepEqual([...removed],[['left',0],['right',1]]);
  assert.deepEqual(layoutHeldHand(removed,320,86).map(c=>c.x),[0,1]);
});
test('coincident cards fan and new cards do not change their positions',()=>{
  const saved=new Map([['a',.7],['b',.7],['c',.7]]);
  const layout=layoutHeldHand(saved,900,100);
  assert.ok(layout[0].angle<0&&layout[2].angle>0);
  assert.deepEqual(layout.map(c=>c.x),[.7,.7,.7]);
  assert.equal(fillHandAnchors(['a','b','c','d'],saved,900,100).get('a'),.7);
});

test('new cards form a natural central fan and extend it without shifting existing anchors',()=>{
 const first=fillHandAnchors(['one','two','three'],new Map(),1000,100);
 assert.equal(first.get('one'),.5);assert.ok(Math.abs(first.get('two')-.54)<1e-9);assert.ok(Math.abs(first.get('three')-.58)<1e-9);
 const next=fillHandAnchors(['one','two','three','four'],first,1000,100);
 for(const [id,x] of first)assert.equal(next.get(id),x);
 assert.ok(Math.abs(next.get('four')-.62)<1e-9);
});
