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

test('drawer-pull relief is isolated to single-opponent view and keeps its original interaction geometry',()=>{
 const drawer=source('components/RealisticSideDrawer.ts'),table=source('components/TableCanvas.tsx');
 assert.match(drawer,/closed:boolean,oppositionRelief=false/);
 assert.match(drawer,/oppositionRelief\?\['opposition-relief-v1'\]:\[\]/);
 assert.match(drawer,/if\(oppositionRelief\)\{[\s\S]*?ctx\.translate\(\.055\*step,\.24\*step\);shape\(\)/);
 assert.match(drawer,/DRAWER_PULL_WIDTH=37;/);
 assert.match(drawer,/DRAWER_PULL_HEIGHT=52;/);
 assert.match(drawer,/DRAWER_PULL_ROOT=8;/);
 assert.match(drawer,/sprite\.anchor\.set\(DRAWER_PULL_ROOT\/DRAWER_PULL_WIDTH,\.5\)/);
 assert.match(drawer,/sprite\.width=DRAWER_PULL_WIDTH;sprite\.height=DRAWER_PULL_HEIGHT;/);
 assert.match(table,/const oppositionRelief=duel&&!castleActive;/);
 assert.match(table,/createDrawerPull\(woodFinish,side as -1\|1,closed,oppositionRelief\)/);
 assert.match(table,/createDrawerPull\(woodFinish,side as -1\|1,nextClosed,oppositionRelief\)/);
 assert.match(table,/pull\.hitArea=new Rectangle\(side===1\?-DRAWER_PULL_ROOT:-\(DRAWER_PULL_WIDTH-DRAWER_PULL_ROOT\),-DRAWER_PULL_HEIGHT\/2,DRAWER_PULL_WIDTH,DRAWER_PULL_HEIGHT\)/);
});
