import test from 'node:test';
import assert from 'node:assert/strict';
import {cardInspectState,toggleCardInspectMode,CARD_INSPECT_MODES} from '../../../apps/web/src/lib/cardInspectMode.ts';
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

test('each pill turns itself off or switches directly to a different view',()=>{
 for(const current of ['off',...CARD_INSPECT_MODES])for(const pressed of CARD_INSPECT_MODES){
  assert.equal(toggleCardInspectMode(current,pressed),current===pressed?'off':pressed);
 }
});
test('off never reveals information, quantities or trace even while hovered, focused or tapped',()=>{
 for(const active of [true,false])for(const hasImage of [true,false]){
  assert.deepEqual(cardInspectState('off',active,hasImage),{trace:false,info:false,quantity:false});
 }
});
