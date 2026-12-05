import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeHeldHandPrefs,microHandGeometry} from '../../../apps/web/src/lib/heldHandPrefs.ts';
import {layoutHeldHand,snapHandAnchor} from '../../../apps/web/src/lib/heldHandLayout.ts';
test('full preference ranges, half-second increments and two-second default',()=>{
 assert.deepEqual(normalizeHeldHandPrefs(null),{idleDepth:23,hoverSize:200,microHand:false,animateFlight:true,microSize:25,idleMs:2000});
 assert.deepEqual(normalizeHeldHandPrefs({idleDepth:999,hoverSize:500,microHand:true,microSize:200,idleMs:15000}),{idleDepth:100,hoverSize:300,microHand:true,animateFlight:true,microSize:100,idleMs:10000});
 assert.equal(normalizeHeldHandPrefs({microSize:0,idleMs:0}).microSize,0);
 assert.equal(normalizeHeldHandPrefs({idleMs:0}).idleMs,0);
 assert.equal(normalizeHeldHandPrefs({idleMs:1260}).idleMs,1500);
});
test('zero-size hand retains accessible trigger; 100 percent retains full card size',()=>{
 const a=microHandGeometry(12,100,0),b=microHandGeometry(12,100,1,220);
 assert.equal(a.cardWidth,0);assert.ok(a.width>=44);
 assert.equal(b.cardWidth,100);assert.ok(b.width<=220);
});
test('two-card fans are subtle, larger fans gradually curve, anchors stay fixed',()=>{
 const pair=layoutHeldHand(new Map([['a',.1],['b',.12]]),1000,100);
 assert.ok(pair[0].angle<0&&pair[0].angle>=-4&&pair[1].angle<=4);
 const anchors=new Map(Array.from({length:7},(_,i)=>['c'+i,.1+i*.025]));
 anchors.set('solo',.8);
 const cards=layoutHeldHand(anchors,1000,100);
 assert.ok(Math.abs(cards[0].angle)>Math.abs(pair[0].angle)&&Math.abs(cards[0].angle)<=16);
 assert.ok(cards[3].lift>cards[2].lift&&cards[2].lift>cards[1].lift);
 assert.equal(cards[7].lift,0);assert.equal(cards[7].angle,0);
 assert.deepEqual(cards.map(c=>c.x),[...anchors.values()]);
});
test('top centers follow one concentric circular arc for evenly spaced cards',()=>{
 const anchors=new Map(Array.from({length:5},(_,i)=>['c'+i,.2+i*.03]));
 const cards=layoutHeldHand(anchors,1000,100);
 const half=(cards[4].x-cards[0].x)*900/2,theta=cards[4].angle*Math.PI/180;
 const radius=half/Math.sin(theta),edgeHeight=Math.sqrt(radius*radius-half*half),height=142;
 for(const c of cards){
  const a=c.angle*Math.PI/180,dx=(c.x-.26)*900;
  const topX=dx+height*Math.sin(a),topY=edgeHeight+c.lift+height*Math.cos(a);
  assert.ok(Math.abs(Math.hypot(topX,topY)-(radius+height))<1e-6);
 }
});
test('magnetic insertion snaps locally without moving other cards or closing remote gaps',()=>{
 const neighbors=new Map([['a',.2],['b',.24],['c',.8]]);
 assert.ok(Math.abs(snapHandAnchor(.221,neighbors,1000,100)-.22)<1e-9);
 assert.ok(Math.abs(snapHandAnchor(.283,neighbors,1000,100)-.28)<1e-9);
 assert.equal(snapHandAnchor(.5,neighbors,1000,100),.5);
 assert.notEqual(snapHandAnchor(.2,neighbors,1000,100),.2);
 assert.deepEqual([...neighbors.values()],[.2,.24,.8]);
});

test('explicit flight animation preference defaults on and can be disabled',()=>{
 assert.equal(normalizeHeldHandPrefs({}).animateFlight,true);
 assert.equal(normalizeHeldHandPrefs({animateFlight:false}).animateFlight,false);
});
