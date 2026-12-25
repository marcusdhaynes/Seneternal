import test from 'node:test';
import assert from 'node:assert/strict';
import * as CANNON from 'cannon-es';
import {duelThrowWall,duelDragPressure,throwWallLimit,stopAtThrowWall} from '../../../apps/web/src/lib/duelThrowWall.ts';
import {fallbackDiceResults} from '../../../apps/web/src/lib/diceFallback.ts';
import {normalizeTableControlPrefs} from '../../../apps/web/src/lib/tableControlPrefs.ts';
const host={dataset:{tableView:'versus',battleWallY:'300',battleWallZoom:'1'}};
test('wall setting defaults on, persists off, excludes other views',()=>{
 assert.equal(normalizeTableControlPrefs(null).stopThrowsAtWall,true);
 assert.equal(normalizeTableControlPrefs(JSON.parse(JSON.stringify({stopThrowsAtWall:false}))).stopThrowsAtWall,false);
 assert.equal(normalizeTableControlPrefs({stopThrowsAtWall:'false'}).stopThrowsAtWall,true);
 assert.equal(duelThrowWall(host,false),undefined);
 assert.equal(duelThrowWall({dataset:{...host.dataset,tableView:'overview'}}),undefined);
 assert.deepEqual(duelThrowWall(host),{centerY:300,halfDepth:8});
 assert.equal(duelDragPressure(1),120);
});
test('real Cannon 240Hz steps stop either side, including at max throw speed and whole-wall tunneling',()=>{
 const wall=duelThrowWall(host),h=600;
 for(const side of [-1,1])for(const velocity of [660,1320,3500,30000])for(const radius of [2,14,32]){
  const start=300+side*(8+radius+2);
  const limit=throwWallLimit(wall,start,radius);
  const world=new CANNON.World({gravity:new CANNON.Vec3(0,0,0)});
  const body=new CANNON.Body({mass:1,shape:new CANNON.Sphere(radius),linearDamping:0});
  body.position.set(100,h-start,130);body.velocity.set(200,side*velocity,80);
  world.addBody(body);world.addEventListener('postStep',()=>stopAtThrowWall(body,h,limit));
  for(let i=0;i<48;i++){
   world.step(1/240);
   assert.ok((h-body.position.y-limit.edge)*side>=-1e-8);
  }
  assert.equal(body.velocity.y,0);
  assert.ok(Math.abs(body.position.x-140)<1e-8);
  assert.ok(Math.abs(body.position.z-146)<1e-8);
 }
});
test('disabled wall permits crossing; fallback landing respects source side and footprint',()=>{
 const wall=duelThrowWall(host);
 for(const side of [-1,1]){
  const source={sides:6,quantity:1,x:400,y:300+side*60};
  const [on]=fallbackDiceResults([source],800,600,0,-side*200,wall);
  const [off]=fallbackDiceResults([source],800,600,0,-side*200);
  assert.ok((on.y-300)*side>=40);
  assert.ok((off.y-300)*side<0);
  assert.equal(on.rolls.length,1);
 }
});
