import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TIMBER_TILE_SIZES,timberPixels} from '../../../apps/web/src/lib/timberGrain.ts';
const base=[88,56,35];
test('hardwood has repeatable natural tonal detail and a bounded texture budget',()=>{
  const n=128,p=timberPixels(n,base);
  assert.deepEqual(p,timberPixels(n,base));
  assert.notDeepEqual(p,timberPixels(n,base,842));
  assert.equal(p.length,n*n*4);
  let lo=255,hi=0;
  for(let i=0;i<p.length;i+=4){
    assert.equal(p[i+3],255);
    lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);
  }
  assert.ok(hi-lo>20&&hi-lo<65);
  assert.deepEqual(TIMBER_TILE_SIZES,{balanced:512,high:1024,ultra:2048});
  assert.throws(()=>timberPixels(4096,base));
});
test('periodic hardwood does not create a hard edge at the tile boundary',()=>{
  const n=512,p=timberPixels(n,base),at=(x,y)=>p[(y*n+x)*4];
  let horizontal=0,vertical=0,insideH=0,insideV=0;
  for(let i=0;i<n;i++){
    horizontal+=Math.abs(at(0,i)-at(n-1,i));
    vertical+=Math.abs(at(i,0)-at(i,n-1));
    insideH+=Math.abs(at(127,i)-at(128,i));
    insideV+=Math.abs(at(i,127)-at(i,128));
  }
  assert.ok(horizontal/n<insideH/n+2);
  assert.ok(vertical/n<insideV/n+2);
});
test('table uses cached raster occlusion, timber materials and noninteractive trim',()=>{
  const src=(file)=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
  assert.match(src('lib/tableMaterials.ts'),/timberCanvas\(TIMBER_TILE_SIZES\[quality\],colors\[id\],seed\)/);
  const table=src('components/TableCanvas.tsx');
  assert.match(table,/feltRecessTexture=Texture\.from\(canvas\)/);
  assert.match(table,/if\(!feltRecessTexture\|\|feltRecessTexture\.destroyed\)/);
  assert.match(table,/const recess=feltRecessSprite\(feltPts\)/);
  assert.match(table,/bevel\.eventMode='none'/);
});
