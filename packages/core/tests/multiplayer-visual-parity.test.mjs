import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createGame,applyCommand,projectForActor,validDiceFlight,tcgMatCells,viewerTableRotation} from '../src/index.ts';
import {sampleSharedFlight,rotateFlightQuaternion} from '../../../apps/web/src/lib/sharedDiceFlight.ts';
const frames=[[0,1200,1400,45,0,0,0,1],[100,1250,1420,20,0,0,1,0],[200,1300,1450,10,0,0,1,0]];
test('exact recorded dice motion is replicated with final result for every viewer',()=>{
 let state=createGame('tcg','shared',false);state.players=[{id:'alice',seat:0,name:'A',online:true},{id:'bob',seat:1,name:'B',online:true}];
 state=applyCommand(state,{id:'roll-a',actor:'alice',type:'THROW_TRAY',payload:{seat:0,throws:[{sides:6,rolls:[4],x:1300,y:1450,rotation:0,flight:frames}],expiresAt:Date.now()+10000}});
 const die=projectForActor(state,'bob').objects[0];
 assert.deepEqual(die.throwFlight,frames);assert.equal(die.throwActor,'alice');assert.equal(die.throwSeat,0);assert.equal(die.throwTotal,4);
 const p=sampleSharedFlight(die.throwFlight,50);assert.deepEqual(p.slice(0,4),[50,1225,1410,32.5]);assert.ok(Math.abs(Math.hypot(...p.slice(4))-1)<1e-9);
 assert.deepEqual(sampleSharedFlight(frames,Infinity),frames[2]);
});
test('malformed or oversized flight data is rejected',()=>{assert.ok(validDiceFlight(frames));assert.ok(!validDiceFlight([frames[0],frames[0]]));assert.ok(!validDiceFlight(Array(81).fill(frames[0])));assert.ok(!validDiceFlight([[0,0,0,0,0,0,0,0],frames[1]]));});
for(let seat=0;seat<12;seat++)test('radial points below the mat from seat '+seat,()=>{const hand=tcgMatCells(seat).find(c=>c.row===3&&c.column===1);assert.ok(Math.cos(hand.angle+viewerTableRotation(seat))>.9999);const q=rotateFlightQuaternion(rotateFlightQuaternion([0,0,0,1],hand.angle),-hand.angle);assert.ok(Math.abs(q[3]-1)<1e-9);});
const canvas=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
test('opponent rack sources use the same static mesh pipeline',()=>{assert.match(canvas,/collectOpponentDice\(board\)/);assert.match(canvas,/id:node.label,piece:node,sides,source:true/);assert.match(canvas,/radial.rotation=hand.angle/);});
test('eye hold timer belongs to persistent host, not disposable Pixi scene',()=>{assert.match(canvas,/press.timer=window.setTimeout/);assert.match(canvas,/window.addEventListener\('pointerup',eyeRelease,true\)/);assert.doesNotMatch(canvas,/eye.on\('pointerdown'/);});

test('classification artwork only emits light for the selected sword or shield',()=>{const med=readFileSync(new URL('../../../apps/web/src/components/EngravedMedallions.ts',import.meta.url),'utf8');assert.match(med,/\(kind==='sword'\|\|kind==='shield'\)&&!active/);assert.match(med,/ctx\.shadowBlur=0;ctx\.strokeStyle=hover/);});
