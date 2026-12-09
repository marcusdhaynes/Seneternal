import test from 'node:test';import assert from 'node:assert/strict';import * as CANNON from 'cannon-es';
import {advanceFlightPhysics,FLIGHT_STEP} from '../../../apps/web/src/lib/throwStart.ts';
test('GPU stalls cannot advance the throw clock beyond actual integrated rigid-body steps',()=>{
 const world=new CANNON.World();
 const before=world.stepnumber;
 const elapsed=advanceFlightPhysics(world,8);
 assert.ok(world.stepnumber>before&&world.stepnumber-before<=24);
 assert.equal(elapsed,(world.stepnumber-before)*FLIGHT_STEP);
 assert.ok(elapsed<=.1+1e-10);
 assert.equal(advanceFlightPhysics(world,0),0);
});
test('flight clock uses actual integrated steps even when the solver yields early',()=>{
 const mock={stepnumber:7,step(dt,elapsed,max){assert.equal(dt,FLIGHT_STEP);assert.equal(elapsed,.1);assert.equal(max,24);this.stepnumber+=3;}};
 assert.equal(advanceFlightPhysics(mock,2),3*FLIGHT_STEP);
});
