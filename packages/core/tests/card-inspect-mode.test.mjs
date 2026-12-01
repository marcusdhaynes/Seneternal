import test from 'node:test';
import assert from 'node:assert/strict';
import {cardInspectState} from '../../../apps/web/src/lib/cardInspectMode.ts';
test('left shows compact info only on interaction',()=>{
 assert.deepEqual(cardInspectState('hover',false,true),{trace:false,info:false,quantity:false});
 assert.deepEqual(cardInspectState('hover',true,true),{trace:false,info:true,quantity:true});
});
test('middle traces only the interacted card and right traces every image',()=>{
 for(const active of [false,true]){
  assert.deepEqual(cardInspectState('trace',active,true),{trace:active,info:false,quantity:active});
  assert.deepEqual(cardInspectState('trace-all',active,true),{trace:true,info:false,quantity:active});
 }
});
test('missing artwork falls back to compact details on interaction',()=>{
 for(const mode of ['hover','trace','trace-all'])assert.deepEqual(cardInspectState(mode,true,false),{trace:false,info:true,quantity:true});
});
