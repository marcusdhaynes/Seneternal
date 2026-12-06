import test from 'node:test';
import assert from 'node:assert/strict';
import {tcgMatOrigin,TCG_MAT_HEIGHT,tcgMatWorld} from '../src/index.ts';
import {mapSeatPoint,perspectiveSeatPose,choosePerspectiveOpponent} from '../../../apps/web/src/lib/perspectiveLayout.ts';

test('perspective camera round-trips canonical tabletop coordinates for all seats',()=>{
  for(let seat=0;seat<12;seat++)for(let localSeat=0;localSeat<12;localSeat++){
    const from=tcgMatOrigin(seat),to=perspectiveSeatPose(seat,localSeat,TCG_MAT_HEIGHT);
    for(const [x,y] of [[0,0],[-200,-120],[230,130],[10,80]]){
      const world=tcgMatWorld(x,y,seat);
      const display=mapSeatPoint(world,from,to);
      const restored=mapSeatPoint(display,to,from);
      assert.ok(Math.abs(world.x-restored.x)<1e-8);
      assert.ok(Math.abs(world.y-restored.y)<1e-8);
    }
  }
});
test('angled layout faces the opposing mats toward each other',()=>{
  const a=perspectiveSeatPose(3,3,TCG_MAT_HEIGHT),b=perspectiveSeatPose(9,3,TCG_MAT_HEIGHT);
  assert.equal(a.x,b.x);assert.equal(a.y,-b.y);assert.equal(a.angle,0);assert.equal(b.angle,Math.PI);
});
test('opponent choice prefers registered players, excludes self and invalid seats',()=>{
  assert.equal(choosePerspectiveOpponent(3,[3,-1,12,8],[4]),8);
  assert.equal(choosePerspectiveOpponent(3,[3],[4]),4);
  assert.equal(choosePerspectiveOpponent(3,[3],[3]),9);
});
