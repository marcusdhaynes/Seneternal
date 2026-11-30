import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=(path)=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url));
test('reference folio is built with five local text-free WebP material swatches',()=>{
 const css=src('styles.css').toString();
 for(const name of ['paper','corner','spine','tab','edge']){
  const data=src('assets/book/'+name+'.webp');
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.readUInt32LE(4)+8,data.length);
  assert.ok(css.includes("./assets/book/"+name+".webp"),name);
 }
 assert.match(css,/\.folio-metalwork\{[^}]*pointer-events:none/);
 assert.match(css,/\.reader-page>\.folio-page-frame\{[^}]*pointer-events:none/);
 assert.match(css,/\.folio-leaf-edge\.right/);
 const app=src('App.tsx').toString();
 assert.match(app,/role="tablist"/);
 assert.match(app,/className="folio-metalwork" aria-hidden="true"/);
 assert.match(app,/className="folio-page-frame" aria-hidden="true"/);
 assert.match(app,/onClick=\{\(\)=>setBook\(tab\)\}/);
});
