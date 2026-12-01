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
 assert.match(css,/grid-template-rows:1\.4em 1\.15em 3\.1em/);
 assert.match(tile,/cardInspectState\(inspectMode,active/);
 assert.match(tile,/tcgb-card-trace-source/);
 assert.match(src('DeckBrowseControls.tsx'),/CARD_INSPECT_MODES\.map/);
 assert.equal((src('TcgDeckBuilder.tsx').match(/showImages=\{showImages\} inspectMode=\{inspectMode\}/g)||[]).length,2);
});

test('starlight uses a root-level source-image filter even with the library hidden',()=>{
 const app=src('TcgDeckBuilder.tsx');
 assert.match(app,/id="seneternal-card-starlight"/);
 assert.match(app,/result="luminance"/);
 assert.match(app,/in="pearl" in2="bright" operator="in"/);
});
