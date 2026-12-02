import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deckShareFromPointer,DECK_RAIL_WIDTH} from '../../../apps/web/src/lib/deckSplit.ts';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const h=src('components/DeckSplitHandle.tsx'),c=src('components/DeckBuilderSearch.css');
for(const width of [320,390,768,1024,1280,1440,1920,2560,3440,3840])for(const direction of [1,-1])test('compositor geometry '+width+' '+direction,()=>{
 for(let i=0;i<=100;i++){const x=DECK_RAIL_WIDTH/2+(width-DECK_RAIL_WIDTH)*(direction===1?i:100-i)/100;const share=deckShareFromPointer(x,0,width);const left=(width-DECK_RAIL_WIDTH)*(1-share);assert.ok(Math.abs(left+DECK_RAIL_WIDTH/2-x)<1e-8);}
});
test('moving branch writes only clip/transform and commits grid on release',()=>{
 const moving=h.slice(h.indexOf('if(moving){'),h.indexOf('const wasMoving='));
 assert.match(moving,/clipPath/);assert.match(moving,/translate3d/);assert.doesNotMatch(moving,/gridTemplateColumns|\.style\.width/);
 assert.match(h,/el.style.gridTemplateColumns=deckSplitColumns\(next\)/);assert.match(c,/overflow-x:auto!important/);assert.match(c,/min-width:760px/);assert.match(c,/min-width:440px/);
});
