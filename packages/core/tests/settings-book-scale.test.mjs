import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsBookScale,SETTINGS_FOLIO_WIDTH} from '../../../apps/web/src/lib/settingsBookScale.ts';
test('desktop width scaling enlarges both book dimensions and content by the same factor',()=>{
 for(const width of [1120,1366,1920,2560,3840]){
  const available=width-24,scale=settingsBookScale(available,width);
  assert.ok(Math.abs(SETTINGS_FOLIO_WIDTH*scale-available)<1e-8);
  assert.ok(Math.abs((SETTINGS_FOLIO_WIDTH*scale)/(800*scale)-1.4)<1e-8);
 }
 assert.equal(settingsBookScale(680,700),1);
 assert.equal(settingsBookScale(NaN,1920),1);
});
