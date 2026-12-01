import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=path=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url),'utf8');
test('appearance settings mount the live room preview with current materials and custom floor',()=>{
 const app=src('App.tsx'),preview=src('components/TableAppearancePreview.tsx');
 assert.match(app,/<TableAppearancePreview materials=\{previewMaterials\} customFloor=\{customFloorPattern\}/);
 assert.match(app,/activeSurface=\{materialPreviewSurface\} onSelectSurface=\{chooseMaterialSurface\}/);
 assert.match(preview,/TABLE_APOTHEM\/Math.cos\(Math.PI\/12\)/);
 assert.match(preview,/length:12/);
 for(const surface of ['floor','rim','table'])assert.ok(preview.includes("fill('"+surface+"')"));
 assert.match(preview,/\[materials,customFloor\]/);
 assert.match(preview,/id==='custom-pattern'&&custom/);
 assert.doesNotMatch(preview,/new Application|requestAnimationFrame|setInterval/);
 assert.match(src('styles.css'),/\.settings-table-preview-layout\{display:grid/);
});

test('table preview frames a tight centered square around the table instead of the entire room',()=>{
 const preview=src('components/TableAppearancePreview.tsx');
 assert.match(preview,/const previewHalf=TABLE_APOTHEM\+52/);
 assert.match(preview,/previewStart=BOARD_CENTER-previewHalf,previewSize=previewHalf\*2/);
 assert.match(preview,/viewBox=\{previewViewBox\}/);
 assert.match(preview,/x=\{previewStart\+12\} y=\{previewStart\+12\}/);
});

test('preview has a square viewport and the gallery cannot force a short rectangular SVG',()=>{
 const css=src('styles.css'),app=src('App.tsx'),preview=src('components/TableAppearancePreview.tsx');
 assert.match(preview,/className="mat-live-svg table-preview-square"/);
 assert.match(preview,/preserveAspectRatio="xMidYMid meet"/);
 assert.match(css,/\.reader-open-book\.settings-workspace \.table-appearance-preview \.table-preview-square\{[\s\S]*?width:100%;height:auto;aspect-ratio:1 \/ 1;max-height:none/);
 assert.match(css,/grid-template-areas:"preview surfaces" "preview gallery"/);
 assert.doesNotMatch(css,/\.table-appearance-preview \.mat-live-svg\{height:clamp/);
 assert.match(app,/className="settings-table-preview-layout settings-material-studio"[\s\S]*?className="seneternal-material-gallery"[\s\S]*?<FolioPager count=\{visibleMaterials.length\}/);
});

test('hover previews are transient and the actual surface changes only on click',()=>{
 const app=src('App.tsx');
 assert.match(app,/previewMaterials=materialHover\?\{\.\.\.tableMaterials,\[materialPreviewSurface\]:materialHover\}:tableMaterials/);
 assert.match(app,/onPointerEnter=\{event=>\{if\(event.pointerType!=='touch'\)setMaterialHover\(material.id\)/);
 assert.match(app,/onPointerLeave=\{\(\)=>setMaterialHover\(null\)\}/);
 assert.match(app,/onClick=\{\(\)=>\{setMaterialHover\(null\);setTableMaterials/);
});
test('deckbox occupies mirrored book dock dimensions and participates in visible rigid collisions',()=>{
 const canvas=src('components/TableCanvas.tsx'),art=src('components/DrawerDeckbox.ts');
 assert.match(canvas,/deckbox\?makeDrawerDeckbox\(width,height\)/);
 assert.match(canvas,/slot=\{\.\.\.rightSlot,x:deckbox\?rightSlot.x:-rightSlot.x\}/);
 assert.match(canvas,/node.label==='seneternal-drawer-deckbox'/);
 assert.match(art,/sprite.width=width\*1.06;sprite.height=height\*1.06/);
});
