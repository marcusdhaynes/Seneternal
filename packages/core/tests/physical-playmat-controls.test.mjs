import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../../apps/web/src/'+path,import.meta.url),'utf8');
test('playmat hardware uses the same cached physical finish in Pixi and DOM',()=>{
 const t=read('components/TableCanvas.tsx'),p=read('components/PhysicalPlaymatControl.ts');
 assert.match(t,/texture:physicalControlTexture\(finish,active\)/);
 assert.match(t,/physicalControlImage\(finish,held\)/);
 assert.match(p,/c\.width=c\.height=192/);
 assert.match(p,/drawerPalette\(finish\)/);
 assert.match(p,/cache\.get\(key\)/);
 assert.match(p,/autoGenerateMipmaps=true/);
 assert.match(t,/face\.width=radius\*2\+2;face\.height=radius\*2\+2/);
 assert.match(read('components/PlaymatActionRadial.ts'),/physicalControlTexture\(finish,collapsed\)/);
});
