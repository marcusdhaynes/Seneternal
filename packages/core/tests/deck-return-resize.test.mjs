import test from 'node:test';
import assert from 'node:assert/strict';
import {DECKBOX_RETURN_HOLD_MS,deckboxReturnReady} from '../../../apps/web/src/lib/deckboxGesture.ts';
import {deckShareFromPointer,deckSplitColumns,snapDeckShare} from '../../../apps/web/src/lib/deckSplit.ts';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
for(const ms of [0,100,250,499,500,501,1000])test('deck box continuous dwell '+ms+' ms',()=>{
 assert.equal(deckboxReturnReady(1000,1000+ms,true),ms>=500);
 assert.equal(deckboxReturnReady(1000,1000+ms,false),false);
});
test('drag return glow and permission share the 500ms timer, clear on exit and release',()=>{
 const t=src('components/TableCanvas.tsx');assert.equal(DECKBOX_RETURN_HOLD_MS,500);
 assert.match(t,/returnTimer=window.setTimeout/);assert.match(t,/target.addChild\(glow\);returnGlow=glow/);
 assert.match(t,/clearReturn\(\);if\(!target\)return/);
 assert.match(t,/drag.current=null;clearReturn\(\);clearHighlight\(\)/);
 assert.match(t,/ids.length&&target===armedTarget/);
});
for(const width of [320,390,768,1280,1920,2560])test('rapid divider sweep across '+width+'px has valid monotonic geometry',()=>{
 let last=1;
 for(let i=0;i<=100;i++){const x=9+(width-18)*i/100;const share=deckShareFromPointer(x,0,width);assert.ok(share<=last+1e-9);assert.ok(share>=0&&share<=1);assert.match(deckSplitColumns(share),/minmax\(0,calc\(/);last=share;}
 assert.equal(snapDeckShare(last),0);
});
test('divider releases one settled event; card fitting is deferred during motion',()=>{
 const h=src('components/DeckSplitHandle.tsx'),c=src('components/StarlightCard.tsx');
 assert.match(h,/if\(wasMoving&&!moving\)el.dispatchEvent/);assert.match(h,/tcgb-split-settled/);
 assert.match(c,/if\(resizing\(\)\)return/);assert.match(c,/if\(!resizing\(\)\)fit\(\)/);
 assert.doesNotMatch(c,/new ResizeObserver\(center\)/);
});
