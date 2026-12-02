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
test('Info preserves artwork and shows only Deck Notes & Details and quantity controls',()=>{
 assert.match(tile,/tcgb-notes-only/);
 assert.match(tile,/Deck Notes &amp; Details/);
 assert.doesNotMatch(tile,/function CardInformation|tcgb-card-title|tcgb-card-rules/);
 assert.match(css,/linear-gradient\(to top,#080511fa/);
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
 for(const symbol of ['strength','willpower','lore','movement','cost'])assert.ok(trace.toLowerCase().includes(symbol),symbol);
 assert.match(trace,/inkable=\{info\.inkable===true\}/);
 assert.match(trace,/\{inkable&&<>/);
});

test('starlight explicitly animates two smoke layers and real semantic glyphs',()=>{
 assert.match(tile,/<CardFluid\/>/);
 assert.match(src('CardFluid.tsx'),/card-water-v3\.png/);
 assert.doesNotMatch(src('CardFluid.tsx'),/requestAnimationFrame|IntersectionObserver\(/);
 assert.match(src('StarlightCard.tsx'),/data-template=\{kind\}/);
});

test('numeric emblems render in their own SVG coordinate space and never enter text shrink fitting',()=>{
 const trace=src('StarlightCard.tsx');
 assert.match(trace,/<text className=\{'sl-emblem-number'/);
 assert.match(trace,/value=\{card.cost\}/);
 assert.match(trace,/value=\{value\}/);
 assert.match(trace,/data-sl-fit=\{fixed\?undefined:true\}/);
 assert.match(css,/trace-visible \.tcgb-card-quantity\{top:auto;bottom:0/);
 assert.match(trace,/sl-ornament-divider/);
});

test('info mode is non-strobing and off immediately hides all inspection layers',()=>{
 assert.match(css,/info-visible \.tcgb-card-quantity span\{animation:none!important\}/);
 assert.match(css,/info-visible \.tcgb-card-smoke:after,/);
 assert.match(css,/inspection-off \.tcgb-card-smoke\{pointer-events:none!important/);
 assert.match(src('DeckBrowseControls.tsx'),/toggleCardInspectMode\(p.inspectMode,mode\)/);
 assert.match(tile,/inspectMode!=='off'&&\(revealed\|\|hovered\|\|focused\)/);
});

test('inkable cost uses the supplied white silhouette, transparent hexagonal center, and separately rendered number',()=>{
 const trace=src('StarlightCard.tsx');
 assert.match(trace,/\{!inkable&&<path/);
 assert.match(trace,/className="sl-inkable-reference"[^>]*fill="#fff" fillRule="evenodd" stroke="none"/);
 assert.match(trace,/translate\(\.71 6\.91\) scale\(\.775\)/);
 assert.match(trace,/<text className=\{'sl-emblem-number'/);
});

test('supplied symbols replace generic shapes and both trace directions fade',()=>{
 const trace=src('StarlightCard.tsx');
 assert.match(trace,/CARD_SYMBOL_PATHS\[kind\]/);
 assert.match(trace,/CARD_SYMBOL_PATHS\.cost/);
 assert.match(tile,/traceReady&&<div className="tcgb-card-trace"/);
 assert.match(css,/transition:opacity \.28s ease/);
 assert.match(src('CardFluid.tsx'),/<img className="sl-fluid-canvas"/);
});

test('digits use measured optical centering and a lightweight face, while crests cannot shrink with the text',()=>{
 const trace=src('StarlightCard.tsx');
 assert.match(trace,/el\.getBBox\(\)/);
 assert.match(trace,/digit\.x-b\.x-b\.width\/2/);
 assert.match(trace,/fontWeight=\{digit.weight\}/);
 assert.match(trace,/Math\.max\(4,base\*\.65\)/);
 assert.match(trace,/className="sl-crest-zone"/);
 assert.match(css,/\.sl-ink-crest:only-child\{max-width:100%\}/);
});

test('All reuses warmed semantic DOM rather than mounting every card at selection time',()=>{
 assert.match(tile,/const traceReady=canTrace&&\(prepared\|\|inspection\.trace&&active\)/);
 assert.match(tile,/rootMargin:'280px'/);
 assert.match(src('StarlightCard.tsx'),/StarlightCard=memo\(/);
 assert.match(src('StarlightCard.tsx'),/schedule\(\);const observer=new ResizeObserver/);assert.match(src('StarlightCard.tsx'),/if\(resizing\(\)\)return/);
 assert.match(css,/trace-all-mode\.trace-visible \.tcgb-card-trace\{transition:opacity \.09s/);
 assert.match(src('TcgDeckBuilder.tsx'),/preload.src=import.meta.env.BASE_URL\+'card-water-v3\.png'/);
});
test('fixed rectangular artwork opening feathers only the water layer, preserving card data',()=>{
 const mask=readFileSync(new URL('../../../apps/web/src/assets/starlight-art-window.svg',import.meta.url),'utf8');
 assert.match(mask,/rect x="8" y="8" width="84" height="61"/);
 assert.match(mask,/feGaussianBlur stdDeviation="2.8"/);
 assert.match(tile,/<div className="sl-water-window" style=\{pocket\?/);
 assert.match(css,/sl-water-window\{[^}]*mask-image:url\('\.\.\/assets\/starlight-art-window.svg'\)/);
 assert.match(css,/\.tcgb-starlight-card\{container-type:size\}/);
});

test('art reaches the equal eight-unit top margin and a round feathered water pocket follows the cost',()=>{
 assert.match(tile,/costWaterPocket\(starlightTemplate\(card\),imageAspect\)/);
 assert.match(css,/radial-gradient\(circle at var\(--sl-cost-x/);
 assert.match(css,/mask-composite:add/);
 assert.match(css,/-webkit-mask-composite:source-over/);
 assert.match(tile,/card.cost!==''\?1:0/);
});

test('flat paper fibers share the water mask and never cover the revealed artwork',()=>{
 const texture=readFileSync(new URL('../../../apps/web/src/assets/starlight-cardstock.svg',import.meta.url),'utf8');
 assert.doesNotMatch(texture,/feDiffuseLighting|feSpecularLighting|surfaceScale/);
 assert.match(texture,/id="paper-grain"/);
 assert.match(texture,/stitchTiles="stitch"/);
 assert.match(texture,/result="shadow"/);assert.match(texture,/result="highlight"/);
 assert.match(texture,/id="fibers"/);assert.match(texture,/stroke-width="\.6"|stroke-width="0\.6"/);
 assert.match(tile,/<CardFluid\/><div className="sl-cardstock sl-trace-cardstock" aria-hidden="true"\/><\/div>/);
 assert.match(tile,/<CardFluid\/><div className="sl-cardstock sl-info-cardstock" aria-hidden="true"\/>/);
 assert.ok(tile.indexOf('className="sl-cardstock sl-trace-cardstock"')<tile.indexOf('<StarlightCard card='));
 assert.match(css,/sl-water-window\{[^}]*mask-image:url/);
 assert.match(css,/sl-trace-cardstock\{z-index:1\}/);
 assert.match(css,/\.tcgb-starlight-card\{z-index:2\}/);
 assert.match(css,/tcgb-card-overlays\{[^}]*z-index:3/);
 assert.match(css,/sl-cardstock\{[^}]*pointer-events:none[^}]*opacity:\.84/);
 assert.match(css,/sl-info-cardstock\{z-index:1;mask-image:linear-gradient/);
});
