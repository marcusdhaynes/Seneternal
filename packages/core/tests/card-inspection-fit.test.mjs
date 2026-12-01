import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/components/'+p,import.meta.url),'utf8');
const tile=src('DeckCardTile.tsx'),css=src('DeckCardTile.css');
test('idle cards hide names and disable quantity controls until inspection',()=>{
 assert.match(css,/opacity:0;visibility:hidden/);
 assert.match(css,/info-visible \.tcgb-card-quantity/);
 assert.match(tile,/tcgb-card-quantity" inert=\{!active\}/);
 assert.match(tile,/setRevealed\(v=>!v\)/);
 assert.match(tile,/document\.addEventListener\('pointerdown',outside,true\)/);
});
test('fade begins outside both content bands and pearl light animates only while revealed',()=>{
 assert.equal((css.match(/calc\(100% - 8px\),transparent 100%/g)||[]).length,2);
 assert.match(css,/@keyframes tcgb-pearl-flow/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('card facts use measured non-scrolling fit and preserve long rules',()=>{
 assert.match(tile,/new ResizeObserver\(schedule\)/);
 assert.match(tile,/slot\.scrollHeight<=slot\.clientHeight/);
 assert.match(tile,/\{info.rules\}/);
 assert.doesNotMatch(tile,/tcgb-card-info-scroll/);
 assert.match(css,/tcgb-card-information\{overflow:hidden/);
 assert.match(css,/height:auto;overflow:visible/);
});

test('uniform slots and three independent inspection modes',()=>{
 assert.match(css,/grid-template-rows:1\.65em 1\.4em 3\.6em/);
 assert.match(tile,/cardInspectState\(inspectMode,active/);
 assert.match(tile,/<StarlightCard card=\{card\}/);
 assert.match(src('DeckBrowseControls.tsx'),/CARD_INSPECT_MODES\.map/);
 assert.equal((src('TcgDeckBuilder.tsx').match(/showImages=\{showImages\} inspectMode=\{inspectMode\}/g)||[]).length,2);
});

test('starlight renders only semantic text and symbols, never artwork',()=>{
 const trace=src('StarlightCard.tsx');
 assert.doesNotMatch(trace,/bestCardImage|card\.image|<img/);
 assert.doesNotMatch(css,/feMorphology|seneternal-card-starlight|tcgb-card-trace-source/);
 assert.match(trace,/info\.rules/);
 for(const symbol of ['strength','willpower','lore','movement','inkwell'])assert.ok(trace.toLowerCase().includes(symbol));
});

test('starlight explicitly animates two smoke layers and real semantic glyphs',()=>{
 assert.match(tile,/sl-aqueous-flow-secondary/);
 assert.match(css,/animation:sl-water-flow 4\.8s/);
 assert.match(css,/animation:sl-pearl-light 3\.2s/);
 assert.match(src('StarlightCard.tsx'),/data-template=\{kind\}/);
});
