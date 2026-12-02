import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const app=src('components/TcgDeckBuilder.tsx'),browse=src('components/DeckBrowseControls.tsx'),css=src('components/LorcanaDeckStudio.css');
test('Lorcana-specific materials cover shell, gallery, toolbars, panels and controls without changing card art',()=>{
 assert.match(app,/import '\.\/LorcanaDeckStudio\.css'/);
 for(const part of ['tcgb-library','tcgb-deckbody','tcgb-results','tcgb-owned-gallery','tcgb-header','tcgb-searchrow','tcgb-inspect-toolbar','tcgb-filter-panel','tcgb-view-menu','tcgb-preview','tcgb-settings-pane','tcgb-actions','tcgb-deck-rail'])assert.ok(css.includes(part),part);
 for(const texture of ['titanium','gunmetal','amethyst','obsidian','champagne','bronze'])assert.ok(css.includes('assets/metal/'+texture+'.png'),texture);
 assert.doesNotMatch(css,/studio-paper|studio-cloth|studio-engraving/);
 assert.match(src('../scripts/generate-studio-metal.mjs'),/anisotropic roughness/);
 assert.match(src('../package.json'),/generate-studio-metal\.mjs/);
 assert.match(css,/\[data-game="lorcana"\]/);assert.match(app,/<b>Deck Builder<\/b>/);
 assert.match(css,/not\(\.tcgb-card-hit\)/);
});
test('View closes on outside pointerdown including touch, but inside and its own trigger remain interactive',()=>{
 assert.match(browse,/ref=\{viewAnchor\}/);assert.match(browse,/!e\.composedPath\(\)\.includes\(anchor\)/);
 assert.match(browse,/addEventListener\('pointerdown',outside,true\)/);
 assert.match(browse,/removeEventListener\('pointerdown',outside,true\)/);
 assert.match(browse,/setViewOpen\(!viewOpen\)/);
 assert.match(browse,/e\.key==='Escape'/);
});
test('settings, filters and card details close on backdrop pointerdown, not on panel interactions',()=>{
 assert.match(app,/tcgb-settings-backdrop" onPointerDown=\{e=>\{if\(e.target===e.currentTarget\)setSettingsOpen\(false\)/);
 assert.match(app,/tcgb-preview-backdrop" onPointerDown=\{e=>\{if\(e.target===e.currentTarget\)setChosen\(null\)/);
 assert.match(browse,/tcgb-filter-overlay" onPointerDown=\{e=>\{if\(e.target===e.currentTarget\)p.setShowFilters\(false\)/);
 assert.match(css,/tcgb-settings-backdrop>\.tcgb-settings-pane\{position:relative;inset:auto!important/);
});
