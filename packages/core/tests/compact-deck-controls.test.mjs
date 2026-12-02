import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const builder=src('components/TcgDeckBuilder.tsx'),tag=src('components/DeckTagSearch.tsx'),hook=src('lib/useIlluminaryField.ts'),css=src('components/DeckBuilderSearch.css'),app=src('App.tsx'),box=src('components/SavedDeckbox.tsx');
test('tag scrolling never schedules per-tag illumination or mouse-driven scrolling',()=>{
 assert.match(hook,/filter\(node=>!node.closest\('\.tcgb-tag-search'\)\)/);
 assert.match(hook,/event.target.closest\('\.tcgb-tag-search'\)\)return/);
 assert.doesNotMatch(tag,/onMouseEnter=\{\(\)=>setCursor/);
 assert.match(tag,/if\(keyboardScroll.current\)/);
 assert.match(css,/\.tcgb-tag-category-items>button\{background:#382b48!important;background-image:none!important/);
});
test('compact section selector replaces tabs and summary is one line',()=>{
 assert.match(builder,/className="tcgb-deck-section"/);assert.doesNotMatch(builder,/className="tcgb-sections"|className="tcgb-tabs"/);
 assert.match(builder,/\?\x27Side\x27/);assert.match(builder,/\?\x27Maybe\x27/);
 assert.match(css,/\.tcgb-compact-numbers\{[^}]*flex-wrap:nowrap!important/);
});
test('compact footer has Stats/Cards, static format labels, four transfer actions and square trash',()=>{
 const footer=builder.slice(builder.indexOf('className="tcgb-actions tcgb-compact-actions"'),builder.indexOf('</footer>',builder.indexOf('className="tcgb-actions tcgb-compact-actions"')));
 assert.equal((footer.match(/<button /g)||[]).length,4);assert.match(footer,/<strong>\{extension.toUpperCase\(\)\}<\/strong>/);assert.doesNotMatch(footer,/> Trash<|\/> Import<|\/> Export</);assert.match(footer,/v==='cards'\?'stats':'cards'/);
 assert.match(builder,/\(\['txt','json'\] as const\).map/);assert.match(builder,/aria-label=\{'Import '\+extension.toUpperCase\(\)\}/);assert.match(builder,/aria-label=\{'Export '\+extension.toUpperCase\(\)\}/);
});
test('saved-deck hold edits the selected ID and tap loads main and side to deck and reserve',()=>{
 assert.match(box,/onEdit\(deck\)/);assert.match(box,/DECKBOX_HOLD_MS/);assert.match(box,/suppressClick.current/);
 assert.match(app,/setStudioDeckId\(deck.id\)/);assert.match(builder,/if\(initialDeckId\)return initialDeckId/);
 assert.match(app,/Main:\[1,2\],Extra:\[1,0\],Sideboard:\[1,0\]/);
 assert.match(app,/faceUp:entry.section!=='Main'&&entry.section!=='Sideboard'/);
});
