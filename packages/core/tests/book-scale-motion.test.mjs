import test from 'node:test';
import assert from 'node:assert/strict';
import {bookScaleFrame,BOOK_SCALE_DURATION_MS} from '../../../apps/web/src/lib/bookScaleMotion.ts';
import {readFileSync} from 'node:fs';
test('book scales smoothly in both directions without overshoot at any configured size',()=>{
 for(const target of [1,1.5,2,2.5,3]){
   let up=1,down=target;
   for(let t=0;t<=BOOK_SCALE_DURATION_MS;t++){
     const next=bookScaleFrame(1,target,t),back=bookScaleFrame(target,1,t);
     assert.ok(next>=up&&next<=target);
     assert.ok(back<=down&&back>=1);
     up=next;down=back;
   }
   assert.equal(up,target);assert.equal(down,1);
 }
 assert.ok(BOOK_SCALE_DURATION_MS<=250);
});
test('a reversal starts from the currently displayed size and reaches its exact endpoint',()=>{
 const mid=bookScaleFrame(1,3,67);
 assert.equal(bookScaleFrame(mid,1,0),mid);
 assert.equal(bookScaleFrame(mid,1,BOOK_SCALE_DURATION_MS),1);
 assert.ok(bookScaleFrame(mid,1,25)<mid);
});
test('table uses a single finite scale animation and remembers it across scene rebuilds',()=>{
 const s=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
 assert.match(s,/bookScaleHistory=new WeakMap/);
 assert.match(s,/const initial=scales.get\(key\)\?\?initialTarget/);
 assert.match(s,/const from=book.scale.x/);
 assert.match(s,/if\(elapsed<BOOK_SCALE_DURATION_MS\)raf=requestAnimationFrame\(tick\)/);
 assert.match(s,/book.on\('destroyed',stop\)/);
 assert.match(s,/Math.max\(book.scale.x,targetScale\)/);
});

test('book resizing has visible intermediate frames despite a slow render frame',()=>{
 const s=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
 assert.match(s,/Math.min\(34,now-previous\)/);
 assert.match(s,/const targetScale=nearSlot\?1:freeScale/);
 assert.ok(bookScaleFrame(1,2,34)>1&&bookScaleFrame(1,2,34)<2);
});
