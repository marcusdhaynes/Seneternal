import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
test('first tabletop frame contains the scene, and network card requests start before renderer setup',()=>{
 assert.ok(source.indexOf('initialArtwork.current.set(url,image)')<source.indexOf('const rendererInit=app.init('));
 assert.match(source,/Promise\.all\(\[rendererInit,textureLoading\]\)/);
 assert.match(source,/app\.canvas\.style\.visibility='hidden';mount\.current\?\.appendChild\(app\.canvas\)/);
 assert.match(source,/syncCardArtwork\(\);[\s\S]*?app\.render\(\);app\.canvas\.style\.visibility='visible'/);
 assert.match(source,/if\(img\.complete&&img\.naturalWidth>0&&img\.isConnected\)img\.style\.display='block'/);
});
