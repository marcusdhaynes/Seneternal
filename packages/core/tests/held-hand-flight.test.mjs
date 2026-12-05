import test from 'node:test';import assert from 'node:assert/strict';
import {planHandFlight,sampleHandFlight,handFlightTransform,HAND_FLIGHT_MS,advanceHandFlightClock} from '../../../apps/web/src/lib/heldHandFlight.ts';
const pose=(x,y,angle=0,scale=1)=>({x,y,angle,scale});
const cards=[{id:'left',handX:100,from:pose(100,38,-6),to:pose(740,-5,-3,.25)},{id:'middle',handX:350,from:pose(350,32),to:pose(750,-5,0,.25)},{id:'right',handX:650,from:pose(650,38,6),to:pose(760,-5,3,.25)}];
test('closest leaves first, rapid cascade and reverse ordering',()=>{
 const down=planHandFlight(cards,true),up=planHandFlight(cards.map(c=>({...c,from:c.to,to:c.from})),false);
 assert.deepEqual(down.map(c=>c.id),['right','middle','left']);
 assert.deepEqual(up.map(c=>c.id),['left','middle','right']);
 assert.deepEqual(down.map(c=>c.delay),[0,32,64]);
 assert.ok(down[1].delay<down[0].duration);
});
test('a waiting card is stationary, each arrival stops exactly and remains at target',()=>{
 const track=planHandFlight(cards,true)[1];
 assert.deepEqual(sampleHandFlight(track,0),track.from);
 assert.deepEqual(sampleHandFlight(track,track.delay),track.from);
 assert.deepEqual(sampleHandFlight(track,track.delay+track.duration),track.to);
 assert.deepEqual(sampleHandFlight(track,10000),track.to);
});
test('mid-flight translation, curved lift, directional bank and scale are simultaneous',()=>{
 const track=planHandFlight(cards,true)[2],p=sampleHandFlight(track,track.delay+HAND_FLIGHT_MS/2);
 assert.equal(p.x,(track.from.x+track.to.x)/2);
 assert.ok(p.y<(track.from.y+track.to.y)/2);
 assert.ok(p.angle>(track.from.angle+track.to.angle)/2);
 assert.equal(p.scale,.625);
 const reverse={...track,from:track.to,to:track.from};
 const q=sampleHandFlight(reverse,reverse.delay+HAND_FLIGHT_MS/2);
 assert.equal(q.x,p.x);assert.equal(q.y,p.y);assert.equal(q.scale,p.scale);
 assert.ok(q.angle<(reverse.from.angle+reverse.to.angle)/2);
});
test('zero-scale endpoints, interrupted flights and large hands stay finite',()=>{
 const old=planHandFlight(cards,true)[0],now=sampleHandFlight(old,200);
 const reverse={...old,delay:0,from:now,to:old.from};
 assert.deepEqual(sampleHandFlight(reverse,0),now);
 assert.deepEqual(sampleHandFlight(reverse,HAND_FLIGHT_MS),old.from);
 const zero={...old,to:{...old.to,scale:0}};
 assert.equal(sampleHandFlight(zero,10000).scale,0);
 assert.ok(!handFlightTransform(sampleHandFlight(zero,200)).includes('NaN'));
 const many=planHandFlight(Array.from({length:100},(_,i)=>({...cards[0],id:String(i),handX:i})),true);
 assert.ok(many.at(-1).delay<=260.00001);
});

test('a blocked renderer cannot skip flight or staggered starts',()=>{
 const track=planHandFlight(cards,true)[0];
 let elapsed=0,previous;
 const poses=[];
 for(let i=0;i<20;i++){
  const now=i*950;elapsed=advanceHandFlightClock(elapsed,previous,now);previous=now;
  poses.push(sampleHandFlight(track,elapsed));
 }
 assert.deepEqual(poses[0],track.from);
 assert.ok(poses[1].scale<1&&poses[1].scale>.25);
 assert.ok(poses.filter(p=>p.scale>.25&&p.scale<1).length>=12);
 assert.deepEqual(poses.at(-1),track.to);
});
test('normal refresh rates preserve intended speed and duplicate callbacks never advance time',()=>{
 for(const hz of [60,120]){
  let t=0,previous;
  for(let i=0;i<=hz;i++){const now=i*1000/hz;t=advanceHandFlightClock(t,previous,now);previous=now;}
  assert.ok(Math.abs(t-1000)<.0001);
  assert.equal(advanceHandFlightClock(t,previous,previous),t);
  assert.equal(advanceHandFlightClock(t,previous,previous-5),t);
 }
});
