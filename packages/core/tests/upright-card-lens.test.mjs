import test from 'node:test';
import assert from 'node:assert/strict';
import {INITIAL_LENS,moveLens,zoomLens} from '../../../apps/web/src/lib/uprightCardLens.ts';
import {DEFAULT_TABLE_CONTROL_PREFS,normalizeTableControlPrefs} from '../../../apps/web/src/lib/tableControlPrefs.ts';
test('cursor-anchored zoom retains the same artwork point and viewport clamps',()=>{
 const p={x:.25,y:.75},a=zoomLens(INITIAL_LENS,3,p.x,p.y);
 assert.equal((p.x-a.x)/a.zoom,p.x);assert.equal((p.y-a.y)/a.zoom,p.y);
 assert.deepEqual(moveLens(a,100,-100),{zoom:3,x:0,y:-2});
 assert.deepEqual(zoomLens(a,0,p.x,p.y),INITIAL_LENS);
 assert.equal(zoomLens(a,100,p.x,p.y).zoom,6);
});
test('default preview 25% visible while explicit stored settings persist',()=>{
 assert.equal(DEFAULT_TABLE_CONTROL_PREFS.secondaryZoomTransparency,75);
 assert.equal(normalizeTableControlPrefs({}).secondaryZoomTransparency,75);assert.equal(normalizeTableControlPrefs({secondaryZoomTransparency:50}).secondaryZoomTransparency,50);
});
