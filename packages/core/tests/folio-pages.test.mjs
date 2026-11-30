import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
test('book uses fixed pages and direct navigation for manual, games and settings',()=>{
 const app=read('App.tsx'),css=read('styles.css'),pager=read('components/FolioPages.tsx');
 assert.doesNotMatch(app,/scrollIntoView/);
 for(const id of ['floor-image','mat-trays','dice-individual','coins','dice-controls','session','rooms','hosting'])assert.ok(app.includes("settingsPage==='"+id+"'"),id);
 for(const id of ['import','export','miniature','storage','tcg-tools','starter','history'])assert.ok(app.includes("gamesPage==='"+id+"'"),id);
 for(let i=1;i<=9;i++)assert.ok(app.includes("manualChapter==="+i),String(i));
 assert.match(app,/FolioPager count=\{visibleMaterials.length\}/);
 assert.match(app,/FolioList items=\{recent\}/);
 assert.match(app,/FolioList items=\{packs\}/);
 assert.match(app,/FolioList items=\{onlineRoomsList\}/);
 assert.match(pager,/items.slice\(current\*size,\(current\+1\)\*size\)/);
 assert.match(pager,/new ResizeObserver\(measure\)/);
 assert.match(css,/\.folio-fit\{[^}]*overflow:clip/);
});
