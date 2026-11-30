import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsBookScale,SETTINGS_FOLIO_WIDTH,SETTINGS_FOLIO_HEIGHT} from '../../../apps/web/src/lib/settingsBookScale.ts';
test('all desktop books maximize size within BOTH viewport axes with original proportions',()=>{
 for(const [width,height] of [[1664,918],[1120,800],[1366,768],[1920,1080],[2560,1440],[3840,2160],[3440,1440],[900,1100],[1920,540]]){
  const w=width-32,h=height-32,scale=settingsBookScale(w,h,width);
  const bw=SETTINGS_FOLIO_WIDTH*scale,bh=SETTINGS_FOLIO_HEIGHT*scale;
  assert.ok(bw<=w+1e-8,`horizontal fit ${width}x${height}`);
  assert.ok(bh<=h+1e-8,`vertical fit ${width}x${height}`);
  assert.ok(Math.abs(bw/bh-1.775)<1e-8);
  assert.ok(Math.abs(bw-w)<1e-8||Math.abs(bh-h)<1e-8,'at least one axis fills the usable space');
 }
 assert.equal(settingsBookScale(680,900,700),1);
 assert.equal(settingsBookScale(NaN,1000,1920),1);
 assert.equal(settingsBookScale(1900,0,1920),1);
});
