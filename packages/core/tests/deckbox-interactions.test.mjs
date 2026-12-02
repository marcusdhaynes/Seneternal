import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deckboxIntent,DECKBOX_HOLD_MS} from '../../../apps/web/src/lib/deckboxGesture.ts';
import {currentDeckboxGame,savedDecksForGame} from '../../../apps/web/src/lib/deckboxContext.ts';
import {tcgCardBack} from '../../../apps/web/src/lib/tcgCatalog.ts';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
for(const ms of [0,100,250,449,450,700,1000])test('stationary deckbox gesture '+ms+'ms',()=>assert.equal(deckboxIntent(ms,false),ms<DECKBOX_HOLD_MS?'tap':'hold'));
for(const ms of [100,450,1000])test('drag/cancel cannot open deckbox or builder '+ms,()=>{assert.equal(deckboxIntent(ms,true),null);assert.equal(deckboxIntent(ms,false,true),null);});
test('own table cards identify TCG without mixing opponents',()=>{
 const cards=[{kind:'card',matSeat:0,backUrl:tcgCardBack('pokemon')},{kind:'card',matSeat:1,backUrl:tcgCardBack('lorcana')}];
 assert.equal(currentDeckboxGame(cards,0,'lorcana'),'pokemon');assert.equal(currentDeckboxGame([],0,'mtg'),'mtg');
});
test('deckbox lists only matching saved TCG decks, newest first',()=>{
 const decks=[{game:'lorcana',id:'a',updated:1,name:'A'},{game:'pokemon',id:'b',updated:4,name:'B'},{game:'lorcana',id:'c',updated:3,name:'C'}];
 assert.deepEqual(savedDecksForGame(decks,'lorcana').map(d=>d.id),['c','a']);
});
test('long press timer cancels on movement, release, cancel and object destruction',()=>{
 const table=src('components/TableCanvas.tsx');
 assert.match(table,/if\(deckbox&&onHold\)holdTimer=window.setTimeout/);
 assert.match(table,/moved=true;if\(holdTimer!==undefined\)window.clearTimeout/);
 assert.match(table,/book.on\('destroyed',cleanup\)/);
 assert.match(table,/onOpenDeckbuilder\('tap'\)/);assert.match(table,/onOpenDeckbuilder\('hold'\)/);
});
test('dropdown tags match longest label; selected tags use their own text width',()=>{
 const a=src('components/DeckTagSearch.tsx'),css=src('components/DeckBuilderSearch.css');
 assert.match(a,/for\(const group of p.groups\)/);assert.match(a,/measureText\(option.label\?\?option.value\)/);
 assert.match(a,/--tcgb-tag-width/);assert.match(css,/width:var\(--tcgb-tag-width,max-content\)!important;max-width:100%/);assert.match(a,/setTagWidth\(Math.ceil\(max\)\)/);assert.match(css,/button\.tcgb-search-tag\{[^}]*width:max-content!important;[^}]*padding:1px 3px!important;[^}]*border:0!important/);assert.match(a,/className="tcgb-search-tag"[^>]*onClick=\{\(\)=>p.toggle\(t.key,t.value\)\}>\{t.label\}<\/button>/);assert.doesNotMatch(a,/titleWidth|Math.max\(80|<small>\{t.title\}/);assert.match(css,/overflow-wrap:anywhere/);assert.match(css,/drop-shadow\(0 0 2px #000e\)/);
});
