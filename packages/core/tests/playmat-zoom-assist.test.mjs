import test from 'node:test';
import assert from 'node:assert/strict';
import {playmatZoomAssist} from '../../../apps/web/src/lib/playmatZoomAssist.ts';
test('inward zoom gently assists horizontal alignment, with vertical bias only over the mat',()=>{
 const a=playmatZoomAssist(1000,800,560,450,1.2,true);
 assert.ok(a.x<0&&a.x>-6);assert.ok(a.y<0&&a.y>-5);
 assert.equal(playmatZoomAssist(1000,800,560,450,1.2,false).y,0);
 assert.deepEqual(playmatZoomAssist(1000,800,900,750,1.2,true),{x:0,y:0});
 assert.deepEqual(playmatZoomAssist(1000,800,560,450,.9,true),{x:0,y:0});
 assert.deepEqual(playmatZoomAssist(1000,800,500,400,1.2,true),{x:0,y:0});
 assert.ok(Math.abs(playmatZoomAssist(1000,800,560,450,1.01,true).x)<Math.abs(a.x));
});
