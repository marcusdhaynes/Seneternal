import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=file=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
test('all engraved controls triple emitted light using cached clipped textures',()=>{
 const s=source('components/EngravedMedallions.ts');
 assert.match(s,/ENGRAVING_LIGHT_PASSES=3/);
 assert.equal((s.match(/pass<ENGRAVING_LIGHT_PASSES/g)||[]).length,2);
 assert.match(s,/globalCompositeOperation='screen'/);
 assert.match(s,/arc\(FACE_X,FACE_Y,N\*\.365,0,Math.PI\*2\)/);
});
test('playmat label ink restores saturated zone colors with high contrast outlines',()=>{
 const s=source('components/TableCanvas.tsx');
 assert.match(s,/PLAYMAT_LABEL_INK=\[0x00f5ff,0x00ff87,0xffd700,0xff006e\]/);
 assert.match(s,/text.resolution=4/);
 assert.match(s,/text.style.stroke=\{color:0x0a100e,width:2.1/);
});
