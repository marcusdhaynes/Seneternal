import test from 'node:test';
import assert from 'node:assert/strict';
import {deckSettleDuration,deckSettleFrame} from '../../../apps/web/src/lib/deckSplit.ts';
for(const [from,to] of [[0,.5],[.5,0],[.5,1],[1,.5],[0,1],[1,0],[.28,.5],[.98,1],[.02,0],[.72,.72]]){
 test('smooth divider settle '+from+' → '+to,()=>{
  const duration=deckSettleDuration(from,to);
  assert.equal(deckSettleFrame(from,to,0,duration),from);
  assert.equal(deckSettleFrame(from,to,duration,duration),to);
  assert.equal(deckSettleFrame(from,to,duration+50,duration),to);
  let previous=from;
  for(let ms=4;ms<duration;ms+=4){
   const v=deckSettleFrame(from,to,ms,duration);
   assert.ok(v>=Math.min(from,to)&&v<=Math.max(from,to));
   assert.ok(to>=from?v>=previous:v<=previous);
   previous=v;
  }
  if(from!==to)assert.notEqual(deckSettleFrame(from,to,duration/2,duration),to);
 });
}
