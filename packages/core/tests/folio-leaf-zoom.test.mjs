import test from 'node:test';
import assert from 'node:assert/strict';
import {fitFolioLeaf} from '../../../apps/web/src/lib/folioLeafZoom.ts';
import {readFileSync} from 'node:fs';
for(const [width,height] of [[1920,1080],[1280,720],[390,844],[844,390],[320,568]])test('leaf is completely visible and centered at '+width+'x'+height,()=>{
 const viewport={x:12,y:10,width:width-24,height:height-20};
 for(const x of [64,722]){
   const leaf={x,y:55,width:622,height:699},fit=fitFolioLeaf(leaf,viewport);
   assert.ok(fit);
   const w=leaf.width*fit.scale,h=leaf.height*fit.scale;
   assert.ok(w<=viewport.width+1e-8&&h<=viewport.height+1e-8);
   assert.ok(Math.abs(fit.x+leaf.x*fit.scale+w/2-(viewport.x+viewport.width/2))<1e-8);
   assert.ok(Math.abs(fit.y+leaf.y*fit.scale+h/2-(viewport.y+viewport.height/2))<1e-8);
   assert.ok(Math.abs(w-viewport.width)<1e-8||Math.abs(h-viewport.height)<1e-8);
 }
});
test('both actual folio leaves have the supplied mirrored icon and directional page switch',()=>{
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const app=src('App.tsx'),icons=src('components/FolioPageControls.tsx');
 assert.match(app,/<FolioPageControls side="left"/);assert.match(app,/<FolioPageControls side="right"/);
 assert.match(app,/previous===side\?null:side/);
 assert.match(icons,/fillRule="evenodd" transform="translate\(512 0\) scale\(-1 1\)"/);
 assert.match(icons,/other==='left'\?'translate\(512 0\) scale\(-1 1\)'/);
 assert.match(icons,/focused&&<button/);
});

test('permanent controls are outside content fit and never hidden by settings or mobile rules',()=>{
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const css=src('styles.css'),app=src('App.tsx');
 assert.equal((app.match(/<\/FolioFit><\/div>\s*<footer className="reader-(?:page-number|footer) folio-leaf-footer"/g)||[]).length,2);
 assert.doesNotMatch(css,/\.settings-workspace :is\([^)]*\.reader-(?:page-number|footer)[^)]*\)\{display:none\}/);
 assert.match(css,/\.reader-open-book\.settings-workspace \.reader-page > \.folio-leaf-footer\{\s*display:grid;visibility:visible;flex:0 0 42px/);
 assert.match(css,/\.reader-page > :is\(\.reader-content,\.reader-left-content\)\{\s*flex:1 1 0;min-height:0;overflow:clip/);
});
test('settings labels use title-style capitalization and table surfaces sit directly on paper',()=>{
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const css=src('styles.css'),app=src('App.tsx');
 assert.match(app,/label:'Table & Surfaces'/);
 assert.match(app,/label:'Book & Interface'/);
 assert.match(app,/className="seneternal-table-material-settings settings-table-on-paper"/);
 assert.match(css,/\.settings-table-on-paper\{\s*display:block;background:none;border:0;border-radius:0;box-shadow:none/);
 assert.match(css,/\.settings-workspace :is\(h1,h2,h3,h4,h5,h6,label,summary,button,select,option,optgroup,[^)]*\)\{\s*text-transform:capitalize/);
});
