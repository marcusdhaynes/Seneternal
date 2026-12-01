import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=(file)=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');

test('physical objects share studio reflections without changing geometry or interaction',()=>{
  const lighting=source('lib/Dice3DLighting.ts');
  assert.match(lighting,/scene\.environment=studioEnvironment/);
  assert.match(lighting,/EquirectangularReflectionMapping/);
  for(const file of ['lib/Dice3D.ts','lib/Dice3DStatic.ts']){
    assert.match(source(file),/installDiceLighting\(scene\)/);
  }
  for(const file of ['lib/Coin3D.ts','components/Book3D.ts']){
    assert.match(source(file),/installTabletopReflections\(scene\)/);
  }
  const book=source('components/Book3D.ts');
  assert.match(book,/bumpMap:grainMap/);
  assert.match(book,/bumpMap, bumpScale|bumpMap,bumpScale/);
  assert.match(book,/maps=\[texture\(surfaces.canvas,true\),texture\(surfaces.leather,true\),texture\(surfaces.grain\)/);
  assert.match(book,/for\(const map of maps\)map.dispose\(\)/);
  assert.match(source('components/CoinArt.ts'),/reeding\.eventMode='none'/);
});
test('table, card and mat detail is noninteractive and uses cached lighting',()=>{
  const table=source('components/TableCanvas.tsx');
  assert.match(table,/tabletopLightCache\.get\(surface\)/);
  assert.match(table,/illuminate\('floor'\)/);
  assert.match(table,/illuminate\('felt',feltPts\)/);
  assert.match(table,/light\.eventMode='none'/);
  assert.match(table,/thread\.eventMode='none'/);
  assert.match(table,/edge\.eventMode='none'/);
  assert.match(table,/pixelScale=targetTileWidth\/Math\.max\(1,texture\.width\)/);
  assert.match(table,/placePersistentBook\(board,state.roomId\+':'\+seat,holder,layers,bookDesign,bookOffset/);
});
