import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=file=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
test('premium tabletop uses printed textile colors, crisp ink and physical backing',()=>{
  const table=source('components/TableCanvas.tsx');
  assert.match(table,/PRINTED_ZONE_INK=\[0xb4c9d1,0xb5c9aa,0xdac397,0xd5b2b0\]/);
  assert.match(table,/PRINTED_ZONE_CLOTH/);
  assert.match(table,/text\.style\.fontFamily=FONT/);
  assert.match(table,/backing\.eventMode='none';surface\.addChild\(backing\)/);
  assert.doesNotMatch(table,/text\.style\.fontFamily='Orbitron, '/);
  assert.match(table,/if\(image\)addPlaymatImage\(surface,base/);
});
test('wool staples are baked and floor migration only affects the old default combination',()=>{
  const materials=source('lib/tableMaterials.ts');
  assert.match(materials,/addWoolNap\(canvas,id==='emerald-felt'\?713:seed/);
  assert.match(materials,/Texture\.from\(playmatWeaveCanvas\(\)\)/);
  assert.match(materials,/floor:'slate'/);
  const app=source('App.tsx');
  assert.match(app,/seneternal\.floor\.realism\.migrated\.v2/);
  assert.match(app,/saved\?\.table==='emerald-felt'&&saved\?\.rim==='walnut'&&saved\?\.floor==='emerald-felt-tile'/);
  assert.match(app,/return \{\.\.\.normalized,floor:'slate'\}/);
});
