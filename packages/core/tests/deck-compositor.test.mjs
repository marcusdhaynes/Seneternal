import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deckShareFromPointer,DECK_RAIL_WIDTH} from '../../../apps/web/src/lib/deckSplit.ts';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const h=src('components/DeckSplitHandle.tsx'),c=src('components/DeckBuilderSearch.css');
for(const width of [320,390,768,1024,1280,1440,1920,2560,3440,3840])for(const direction of [1,-1])test('compositor geometry '+width+' '+direction,()=>{
 for(let i=0;i<=100;i++){const x=DECK_RAIL_WIDTH/2+(width-DECK_RAIL_WIDTH)*(direction===1?i:100-i)/100;const share=deckShareFromPointer(x,0,width);const left=(width-DECK_RAIL_WIDTH)*(1-share);assert.ok(Math.abs(left+DECK_RAIL_WIDTH/2-x)<1e-8);}
});
test('drag and release share exactly the same live responsive grid, with no snap or fixed-width layers',()=>{
 assert.match(h,/el.style.gridTemplateColumns=deckSplitColumns\(next\)/);
 assert.match(h,/g.moved\?pending.current:toggleDeckShare/);
 assert.doesNotMatch(h,/clipPath|translate3d|beginMotion|\.style\.width/);
 assert.doesNotMatch(c,/min-width:760px|min-width:440px|\.tcgb-resizing>[^{}]*\{position:absolute/);
 assert.match(c,/@container\(max-width:330px\)/);assert.match(c,/@container\(max-width:155px\)/);
 assert.match(c,/content-visibility:auto/);
});
