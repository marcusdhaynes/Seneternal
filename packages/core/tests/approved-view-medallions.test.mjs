import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../../apps/web/src/components/',import.meta.url);
test('approved castle and eye use the original reference artwork, with no extra glyphs',()=>{
 const source=readFileSync(new URL('TableCanvas.tsx',root),'utf8');
 for(const [name,sha] of [['castle','70354c025feb129cf55b503de9152e82fb6a4179'],['eye','bf9c18174972b1fbc42394ff319161a1d2ce3f9c']]){
   const data=readFileSync(new URL(name+'-medallion.webp',root));
   assert.equal(data.toString('ascii',8,12),'WEBP');
   assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),sha);
   assert.ok(source.includes(name+".addChild(approvedViewControl('"+name+"',VIEW_BUTTON_RADIUS"));
   assert.ok(source.includes("preloadApprovedViewControl('"+name+"')"));
 }
 assert.ok(!source.includes('castle.addChild(modeMark)'));
 assert.ok(!source.includes('castle.addChild(castleMark)'));
 assert.ok(source.includes('if(!held)onCastleTap()'));
 assert.ok(source.includes('press.held=true;eyeHoldHandler.current()'));
 assert.ok(source.includes("window.addEventListener('pointerup',eyeRelease,true)"));
});
