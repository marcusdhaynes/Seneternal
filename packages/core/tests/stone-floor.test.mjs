import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STONE_TILE_SIZES,stoneFloorPixels} from '../../../apps/web/src/lib/stoneFloor.ts';
test('stone tile is opaque, deterministic and seamlessly repeats grout boundaries',()=>{
  const n=512,base=[53,61,65],p=stoneFloorPixels(n,base);
  assert.deepEqual(p,stoneFloorPixels(n,base));
  const at=(x,y)=>p[(y*n+x)*4];
  let lo=255,hi=0;
  for(let i=0;i<p.length;i+=4){
    assert.equal(p[i+3],255);
    lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);
  }
  assert.ok(hi-lo>20&&hi-lo<65);
  for(let i=0;i<n;i++){
    assert.equal(at(0,i),at(n-1,i));
    assert.equal(at(i,0),at(i,n-1));
    assert.equal(at(n/2,i),at(0,i));
    assert.equal(at(i,n/2),at(i,0));
  }
  assert.notDeepEqual(p,stoneFloorPixels(n,[206,201,182],true));
  assert.deepEqual(STONE_TILE_SIZES,{balanced:512,high:1024,ultra:2048});
  assert.throws(()=>stoneFloorPixels(4096,base));
});
test('room shadow is a cached noninteractive sprite and stone choices stay opt-in',()=>{
  const source=(file)=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
  const mat=source('lib/tableMaterials.ts');
  assert.match(mat,/stoneFloorCanvas\(STONE_TILE_SIZES\[quality\],colors\[id\],id==='marble'\)/);
  assert.match(mat,/table:'emerald-felt',rim:'walnut',floor:'emerald-felt-tile'/);
  const table=source('components/TableCanvas.tsx');
  assert.match(table,/if\(!roomShadowTexture\|\|roomShadowTexture\.destroyed\)/);
  assert.match(table,/roomShadowTexture=Texture\.from\(canvas\)/);
  assert.match(table,/const shadow=roomShadowSprite\(points\)/);
  assert.match(table,/sprite\.eventMode='none';return sprite/);
});
