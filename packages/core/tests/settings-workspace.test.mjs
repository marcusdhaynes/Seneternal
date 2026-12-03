import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=(path)=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url),'utf8');
test('settings has direct focused categories, responsive navigation and working filters',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 for(const id of ['appearance','playmat','pieces','interface','general','deckbuilder','multiplayer','help','scripting','updates']){
   assert.ok(app.includes("id:'"+id+"'"),id);
   assert.ok(app.includes("settingsPage==='"+id+"'"),id);
 }
 assert.match(app,/settingsSearch\.trim\(\)\.toLowerCase\(\)/);
 assert.match(app,/materialSearch\.trim\(\)\.toLowerCase\(\)/);
 assert.match(app,/<FolioFit>/);
 assert.match(app,/aria-label="Settings category"/);
 assert.match(css,/\.settings-mobile-navigation/);
 assert.match(css,/\.settings-workspace/);
 assert.match(app,/setSettingsPage\('playmat'\)/);
 assert.match(app,/chooseMaterialSurface\(surface\)/);
 assert.match(app,/visibleMaterials\.slice\(/);
 assert.match(app,/aria-label="Material family"/);
 assert.match(app,/aria-label="Clear settings search"/);
 assert.match(src('components/PlaymatEditor.tsx'),/editorTab==='artwork'/);
 assert.match(src('components/PlaymatEditor.tsx'),/editorTab==='placement'/);
});
test('core settings callbacks and actions remain accessible',()=>{
 const app=src('App.tsx');
 for(const name of ['setTableMaterials','setTextureQuality','setBookDesign','setBookOffset','setLabelScale','setPlaymat','setDiceAppearance','setCoinAppearance','setMergeOpacity','setMergeHoverMs','setPlayerName','setSeat','setHandHoldView','setHoldSelectStacks','setCardViewHoldMs','setAutoDeselect','setDeselectMs','setDiceHoldMs','createOnlineTable','joinEnteredTable','testRelay','executeLua','UpdatesSection','returnToEmpty']){
  assert.ok(app.includes(name),name);
 }
 assert.match(app,/const handPlayMode=handHoldView/);
 assert.match(app,/setHandHoldView\(enabled\)/);
 assert.match(app,/action:'close-play00'/);
 assert.doesNotMatch(app,/setHandPlayMode/);
});

test('every book volume uses one proportional desktop folio shell',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 assert.match(app,/className="reader-backdrop enlarged-book-backdrop"/);
 assert.match(app,/className="reader-scale-shell"/);
 assert.match(app,/settingsBookScale\(availableWidth,availableHeight,window\.innerWidth\)/);
 assert.match(app,/node\.clientHeight-parseFloat\(css\.paddingTop\)-parseFloat\(css\.paddingBottom\)/);
 assert.match(app,/new ResizeObserver\(measure\)/);
 assert.match(app,/--scaled-book-width/);
 assert.match(app,/--scaled-book-height/);
 assert.match(css,/width:1420px;height:800px;max-height:none;max-width:none/);
 assert.match(css,/transform:scale\(var\(--settings-book-scale,1\)\)/);
 assert.match(css,/transform-origin:top left/);
 assert.match(css,/body>\.reader-backdrop\.enlarged-book-backdrop\{[\s\S]*?align-items:center;\s*justify-content:center;\s*overflow:hidden;/);
 assert.match(css,/--control-enamel/);
});
