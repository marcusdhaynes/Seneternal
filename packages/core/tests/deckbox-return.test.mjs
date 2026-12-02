import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCommand,tcgMatCells} from '../src/index.ts';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const card=(id,extra={})=>({id,kind:'card',name:id,x:2000,y:2000,rotation:0,faceUp:true,color:'#fff',zone:'TABLE',order:1,owner:'local',...extra});
test('return to box removes only chosen cards atomically, leaves draw pile and other objects',()=>{
 const state={...createGame('tcg'),objects:[card('a'),card('b'),card('draw',{zone:'DECK'}),card('die',{kind:'die'})]};
 const next=applyCommand(state,{id:'return',actor:'local',type:'BATCH_CARD_ACTION',payload:{action:'return-to-box',ids:['a','b']}});
 assert.deepEqual(next.objects.map(o=>o.id),['draw','die']);assert.equal(state.objects.length,4);
});
test('return rejects locked, opponent-owned and non-card pieces',()=>{
 for(const extra of [{locked:true},{owner:'other'},{kind:'die'}]){
  const state={...createGame('tcg'),objects:[card('a',extra)]};
  assert.throws(()=>applyCommand(state,{id:'return',actor:'local',type:'BATCH_CARD_ACTION',payload:{action:'return-to-box',ids:['a']}}));
 }
});
test('physical box hit runs before normal movement; deck overlays are body portals above hover zoom',()=>{
 const t=src('components/TableCanvas.tsx'),a=src('App.tsx'),b=src('components/TcgDeckBuilder.tsx'),s=src('styles.css'),c=src('components/SavedDeckbox.css');
 assert.match(t,/deckboxDropAt\(current.board,point\)/);assert.match(t,/target===armedTarget/);assert.match(t,/onReturnToDeckbox\(ids\)/);assert.match(a,/action:'return-to-box',ids/);
 assert.match(b,/return createPortal\(<div className="tcg-builder-backdrop"/);assert.match(s,/z-index:2147483647;background:#010b0bca/);assert.match(c,/z-index:2147483647/);
});
