import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deckShareFromPointer,deckSplitColumns,snapDeckShare,toggleDeckShare,DECK_RAIL_WIDTH} from '../../../apps/web/src/lib/deckSplit.ts';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const app=src('components/TcgDeckBuilder.tsx'),handle=src('components/DeckSplitHandle.tsx'),css=src('styles.css');
const theme=css.slice(css.indexOf('/* Inklands visual language:'));
test('aesthetic pass 1: reference palette across all games',()=>{assert.match(theme,/--ink-night:#100d2b/);assert.match(theme,/--ink-gold:#d9bd85/);assert.match(theme,/\.tcg-builder\[data-game\]/);assert.doesNotMatch(theme,/#1d352f|#365947/);});
test('aesthetic pass 2: compact header and themed controls',()=>{assert.match(theme,/\.tcgb-header\{background:linear-gradient/);assert.match(theme,/button:hover:not\(:disabled\)/);assert.match(theme,/focus-visible/);});
test('aesthetic pass 3: no browse/deck buttons, initial rail at right',()=>{assert.doesNotMatch(app,/tcgb-mobile-navigation|mobilePanel/);assert.match(app,/\[deckShare,setDeckShare\]=useState\(0\)/);assert.match(theme,/height:84px;min-width:18px/);});
test('aesthetic pass 4: click opens exactly half of available workspace',()=>{assert.equal(toggleDeckShare(0),.5);assert.equal(toggleDeckShare(.5),0);assert.equal(toggleDeckShare(1),.5);assert.match(deckSplitColumns(.5),/calc\(50% - 9px\)/);});
test('aesthetic pass 5: pointer movement reaches both edges on phone and desktop',()=>{for(const width of [320,390,768,1280,1920]){const l=20;assert.equal(deckShareFromPointer(l+width-DECK_RAIL_WIDTH/2,l,width),0);assert.equal(deckShareFromPointer(l+DECK_RAIL_WIDTH/2,l,width),1);assert.equal(deckShareFromPointer(l+width/2,l,width),.5);assert.equal(snapDeckShare(.98),1);assert.equal(snapDeckShare(.02),0);}});
test('aesthetic pass 6: touch, keyboard and cancellation are supported',()=>{assert.match(handle,/setPointerCapture/);assert.match(handle,/onPointerCancel/);assert.match(handle,/cancel\?g.initial/);assert.match(handle,/ArrowLeft/);assert.match(theme,/touch-action:none/);});
test('aesthetic pass 7: full-deck and full-browser states remove hidden panels',()=>{assert.match(theme,/data-deck-share=closed\]>\.tcgb-deck/);assert.match(theme,/data-deck-share=full\]>\.tcgb-library\{display:none!important\}/);assert.match(app,/gridTemplateColumns:deckSplitColumns\(deckShare\)/);});
test('aesthetic pass 8: borderless artwork and three-pixel gallery gutters',()=>{assert.match(theme,/\.tcgb-results\.tcgb-card-gallery\{gap:3px!important;padding:3px!important/);assert.match(theme,/\.tcgb-card-gallery \.tcgb-result\{border:0!important;border-radius:0!important;background:transparent!important/);assert.match(app,/\[cardsPerRow,setCardsPerRow\]=useState\(3\)/);});
test('aesthetic pass 9: notes and quantity controls overlay the artwork without hiding the illustration',()=>{const tile=src('components/DeckCardTile.tsx');assert.match(app,/<DeckCardTile key=\{c.id\}/);assert.match(tile,/tcgb-notes-only/);assert.match(tile,/Deck Notes &amp; Details/);assert.doesNotMatch(tile,/tcgb-card-title/);assert.match(tile,/Remove one/);assert.match(tile,/Add one/);assert.match(tile,/inert=\{!active\}/);});
test('aesthetic pass 10: theme includes menus, filters, details and responsive split',()=>{for(const part of ['tcgb-filter-panel','tcgb-view-menu','tcgb-settings-pane','tcgb-preview','tcgb-actions','tcgb-list-layout','tcgb-deckbody'])assert.ok(theme.includes(part),part);assert.match(theme,/@container\(max-width:340px\)/);});

test('divider motion coalesces pointer samples into one frame and commits only settled values',()=>{
 assert.match(handle,/pending.current=deckShareFromPointer/);
 assert.match(handle,/if\(frame.current===null\)frame.current=requestAnimationFrame/);
 assert.match(handle,/commit.current\(value\)/);
 assert.doesNotMatch(handle,/onChange\(value\)/);
 assert.match(handle,/left:rect.left,width:rect.width/);
 assert.match(handle,/el.style.gridTemplateColumns=deckSplitColumns\(next\)/);assert.match(handle,/g.moved\?pending.current:toggleDeckShare/);assert.doesNotMatch(handle,/clipPath|l\.rail\.style\.transform|l\.deck\.style\.transform/);
});
