import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeHeldHandPrefs,microHandGeometry} from '../../../apps/web/src/lib/heldHandPrefs.ts';
import {layoutHeldHand} from '../../../apps/web/src/lib/heldHandLayout.ts';
test('hand settings migrate with two-second default and clamp invalid values',()=>{
 assert.deepEqual(normalizeHeldHandPrefs(null),{idleDepth:23,hoverSize:200,microHand:false,microSize:25,idleMs:2000});
 assert.deepEqual(normalizeHeldHandPrefs({idleDepth:99,hoverSize:500,microHand:true,microSize:2,idleMs:-1}),{idleDepth:75,hoverSize:300,microHand:true,microSize:15,idleMs:500});
});
test('micro size scales without changing any saved anchor',()=>{
 const a=microHandGeometry(12,100,.15),b=microHandGeometry(12,100,.45);
 assert.ok(a.cardWidth<b.cardWidth&&a.width<b.width);
 assert.ok(a.width>=44&&b.width<=161);
});
test('close group has a pronounced curved center; isolated cards remain upright and unchanged',()=>{
 const anchors=new Map([['a',.1],['b',.12],['c',.14],['solo',.8]]);
 const cards=layoutHeldHand(anchors,1000,100);
 assert.ok(cards[0].angle<-20&&cards[2].angle>20&&cards[1].lift>12);
 assert.equal(cards[3].lift,0);assert.equal(cards[3].angle,0);
 assert.deepEqual(cards.map(c=>c.x),[.1,.12,.14,.8]);
});
