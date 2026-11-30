import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=(path)=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url),'utf8');
test('settings has ten focused categories, responsive navigation and working filters',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 for(const id of ['appearance','playmat','pieces','interface','general','deckbuilder','multiplayer','help','scripting','updates']){
   assert.ok(app.includes("id:'"+id+"'"),id);
   assert.ok(app.includes("settingsPage==='"+id+"'"),id);
 }
 assert.match(app,/settingsSearch\.trim\(\)\.toLowerCase\(\)/);
 assert.match(app,/materialSearch\.trim\(\)\.toLowerCase\(\)/);
 assert.match(app,/settingsContentRef\.current\?\.scrollTo\(\{top:0\}\)/);
 assert.match(app,/aria-label="Settings category"/);
 assert.match(css,/\.settings-mobile-navigation/);
 assert.match(css,/\.settings-workspace/);
 assert.match(app,/setSettingsPage\('playmat'\)/);
 assert.match(app,/chooseMaterialSurface\(surface\)/);
 assert.match(app,/visibleMaterials\.map\(material=>/);
 assert.match(app,/aria-label="Material family"/);
 assert.match(app,/aria-label="Clear settings search"/);
 assert.match(src('components/PlaymatEditor.tsx'),/editorTab==='artwork'/);
 assert.match(src('components/PlaymatEditor.tsx'),/editorTab==='placement'/);
});
test('core settings callbacks and actions remain accessible',()=>{
 const app=src('App.tsx');
 for(const name of ['setTableMaterials','setTextureQuality','setBookDesign','setBookOffset','setLabelScale','setPlaymat','setDiceAppearance','setCoinAppearance','setMergeOpacity','setMergeHoverMs','setPlayerName','setSeat','setHandHoldView','setHoldSelectStacks','setCardViewHoldMs','setAutoDeselect','setDeselectMs','setHandPlayMode','setDiceHoldMs','createOnlineTable','joinEnteredTable','testRelay','executeLua','UpdatesSection','returnToEmpty']){
  assert.ok(app.includes(name),name);
 }
});

test('settings uses the full viewport width without resizing other book volumes',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 assert.match(app,/book==='settings'\?' settings-backdrop':''/);
 assert.match(css,/body>\.reader-backdrop\.settings-backdrop\{\s*box-sizing:border-box;\s*padding-inline:6px/);
 assert.match(css,/\.reader\.reader-open-book\.unified-tome\.settings-workspace\{\s*width:100%;\s*max-width:none;/);
 assert.match(css,/width:min\(1120px,calc\(100vw - 30px\)\)/);
 assert.match(css,/grid-template-columns:clamp\(180px,22vw,250px\) 16px minmax\(0,1fr\)/);
});
