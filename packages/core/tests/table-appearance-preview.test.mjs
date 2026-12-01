import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=path=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url),'utf8');
test('appearance settings mount the live room preview with current materials and custom floor',()=>{
 const app=src('App.tsx'),preview=src('components/TableAppearancePreview.tsx');
 assert.match(app,/<TableAppearancePreview materials=\{tableMaterials\} customFloor=\{customFloorPattern\}/);
 assert.match(app,/activeSurface=\{materialPreviewSurface\} onSelectSurface=\{chooseMaterialSurface\}/);
 assert.match(preview,/TABLE_APOTHEM\/Math.cos\(Math.PI\/12\)/);
 assert.match(preview,/length:12/);
 for(const surface of ['floor','rim','table'])assert.ok(preview.includes("fill('"+surface+"')"));
 assert.match(preview,/\[materials,customFloor\]/);
 assert.match(preview,/id==='custom-pattern'&&custom/);
 assert.doesNotMatch(preview,/new Application|requestAnimationFrame|setInterval/);
 assert.match(src('styles.css'),/\.settings-table-preview-layout\{display:grid/);
});
