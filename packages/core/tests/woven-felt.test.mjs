import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FELT_TILE_SIZES,wovenFeltPixels} from '../../../apps/web/src/lib/wovenFelt.ts';
const base=[23,78,56];
test('felt is deterministic, opaque, varied and bounded',()=>{
  const pixels=wovenFeltPixels(128,base),again=wovenFeltPixels(128,base);
  assert.deepEqual(pixels,again);
  assert.equal(pixels.length,128*128*4);
  let min=255,max=0,sum=0;
  for(let i=0;i<pixels.length;i+=4){
    assert.equal(pixels[i+3],255);
    min=Math.min(min,pixels[i+1]);max=Math.max(max,pixels[i+1]);sum+=pixels[i+1];
  }
  assert.ok(max-min>=12&&max-min<60);
  assert.ok(Math.abs(sum/(128*128)-base[1])<3);
  assert.notDeepEqual(pixels,wovenFeltPixels(128,base,714));
  assert.throws(()=>wovenFeltPixels(4096,base));
});
test('repeat boundaries do not introduce a high-contrast seam',()=>{
  const n=256,p=wovenFeltPixels(n,base);
  const at=(x,y)=>p[(y*n+x)*4+1];
  let h=0,v=0,inner=0;
  for(let i=0;i<n;i++){
    h+=Math.abs(at(0,i)-at(n-1,i));
    v+=Math.abs(at(i,0)-at(i,n-1));
    inner+=Math.abs(at(63,i)-at(64,i))+Math.abs(at(i,63)-at(i,64));
  }
  assert.ok(h/n<inner/(2*n)+2);
  assert.ok(v/n<inner/(2*n)+2);
});
test('web texture budgets and reusable playmat layer are explicit',()=>{
  assert.deepEqual(FELT_TILE_SIZES,{balanced:512,high:1024,ultra:2048});
  const source=(file)=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
  const mat=source('lib/tableMaterials.ts'),table=source('components/TableCanvas.tsx');
  assert.match(mat,/wovenFeltCanvas\(FELT_TILE_SIZES\[quality\],colors\[id\]\)/);
  assert.match(mat,/wovenFeltCanvas\(256,\[39,48,43\],231\)/);
  assert.match(table,/const texture=playmatFeltTexture\(\)/);
  assert.match(table,/thread\.eventMode='none'/);
  assert.match(table,/const feltTexture=tableMaterialTexture\(feltId,textureQuality\)/);
  assert.match(table,/plane\.eventMode='none'/);
});
