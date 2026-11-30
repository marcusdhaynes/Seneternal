import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {specialtyMaterialPixels} from '../../../apps/web/src/lib/specialtyMaterial.ts';
test('specialty materials are deterministic and distinct native opaque textures',()=>{
  const base=[90,80,70],n=128;
  const leather=specialtyMaterialPixels(n,base,'leather'),metal=specialtyMaterialPixels(n,base,'metal'),glass=specialtyMaterialPixels(n,base,'glass');
  for(const [kind,p] of [['leather',leather],['metal',metal],['glass',glass]]){
    assert.equal(p.length,n*n*4);assert.deepEqual(p,specialtyMaterialPixels(n,base,kind));
    for(let i=3;i<p.length;i+=4)assert.equal(p[i],255);
  }
  assert.notDeepEqual(leather,metal);assert.notDeepEqual(metal,glass);assert.notDeepEqual(leather,glass);
});
test('all 45 stock + custom materials use native family generators with bounded previews',()=>{
  const src=readFileSync(new URL('../../../apps/web/src/lib/tableMaterials.ts',import.meta.url),'utf8');
  const options=src.slice(src.indexOf('export const TABLE_MATERIAL_OPTIONS'),src.indexOf('const colors:'));
  const ids=[...options.matchAll(/id:'([^']+)'/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,46);
  for(const id of ids)assert.ok(src.includes("'"+id+"':")||src.includes(id+':'),id);
  assert.match(src,/nativeMaterialCanvas\(id,128,true\)/);
  assert.match(src,/previewCache\.get\(id\)/);
  assert.match(src,/nativeMaterialCanvas\(id,size\)/);
  assert.doesNotMatch(src,/generatedBaseTile\(/);
});
