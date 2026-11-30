import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pixelBounds,centerOffset} from '../../../apps/web/src/lib/medallionCenter.ts';
test('asymmetric engraving bounds are centered independently on both axes',()=>{
 const mask=new Uint8Array(20*20);
 for(let y=2;y<=12;y++)for(let x=4;x<=9;x++)mask[y*20+x]=255;
 const b=pixelBounds(mask,20,20);
 assert.deepEqual(b,{left:4,right:9,top:2,bottom:12});
 const shift=centerOffset(b,10,9.4);
 assert.equal((b.left+b.right+1)/2+shift.x,10);
 assert.equal((b.top+b.bottom+1)/2+shift.y,9.4);
 assert.equal(pixelBounds(new Uint8Array(400),20,20),null);
});
test('reference and procedural engravings share measured centering, never move the actual control',()=>{
 const s=readFileSync(new URL('../../../apps/web/src/components/EngravedMedallions.ts',import.meta.url),'utf8');
 assert.match(s,/centerOffset\(bounds,FACE_X,FACE_Y\)/);
 assert.match(s,/centerOffset\(bounds,N\/2,N\/2\)/);
 assert.match(s,/ctx.translate\(FACE_X\+shift.x,FACE_Y\+shift.y\)/);
 assert.match(s,/referenceNormal\(kind:Ref\)/);
});
