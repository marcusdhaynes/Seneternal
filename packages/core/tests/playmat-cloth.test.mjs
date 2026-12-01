import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PLAYMAT_WEAVE_SIZE,playmatWeavePixels} from '../../../apps/web/src/lib/playmatCloth.ts';
test('playmat textile is a deterministic interlaced neutral weave with bounded native pixels',()=>{
  const n=512,p=playmatWeavePixels(n);
  assert.equal(PLAYMAT_WEAVE_SIZE,512);
  assert.deepEqual(p,playmatWeavePixels(n));
  assert.equal(p.length,n*n*4);
  let min=255,max=0;
  for(let i=0;i<p.length;i+=4){
    assert.equal(p[i],p[i+1]);assert.equal(p[i],p[i+2]);assert.equal(p[i+3],255);
    min=Math.min(min,p[i]);max=Math.max(max,p[i]);
  }
  assert.ok(max-min>25&&max-min<90);
  assert.throws(()=>playmatWeavePixels(1024));
});
test('stitched binding and sheen are shared baked textures, preserving custom images and geometry',()=>{
  const read=file=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
  const table=read('components/TableCanvas.tsx'),materials=read('lib/tableMaterials.ts');
  assert.match(table,/thread\.tint=hasArtwork\?0xffffff:cloth/);
  assert.match(table,/if\(!hasArtwork\|\|\(matte\.enabled&&matte\.opacity>0\)\)/);
  assert.match(table,/playmatEdgeTexture\(TCG_MAT_WIDTH\+16,backingBottom-backingTop,duel\?7:12,true\)/);
  assert.match(table,/binding\.eventMode='none'/);
  assert.match(table,/if\(image\)addPlaymatImage\(surface,base/);
  assert.match(materials,/playmatEdgeCache\.get\(key\)/);
  assert.match(materials,/playmatGlossTexture\(\)/);
  const cloth=read('lib/playmatCloth.ts');
  assert.match(cloth,/binding\?Math.min\(3\.5,2048\/Math.max\(w,h\)\)/);
  assert.match(cloth,/paintStrand\(start\+\.09,end-\.09,phase\+Math.PI,true\)/);
  assert.match(cloth,/Math.sin\(d\/pitch\*TAU\+phase\)/);
});
