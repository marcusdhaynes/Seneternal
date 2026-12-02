import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const css=src('components/DeckBuilderSearch.css'),theme=src('components/LorcanaDeckStudio.css'),hook=src('lib/useIlluminaryField.ts'),browse=src('components/DeckBrowseControls.tsx');
test('quick filters share the main toolbar background across every metal theme',()=>{
 assert.doesNotMatch(theme,/\.tcgb-quick-facets/);assert.doesNotMatch(hook,/\.tcgb-quick-facets/);
 assert.match(css,/\.tcgb-unified-toolbar>\.tcgb-quick-facets\{[^}]*background:transparent!important;box-shadow:none!important/);
 assert.match(css,/\.tcgb-unified-toolbar \.tcgb-icon-group\{[^}]*gap:1px;padding:0;margin:0;border:0!important/);
});
test('bare quick icons have no gold boxes in resting or selected states and retain surrounding shadows',()=>{
 assert.match(css,/button\.tcgb-facet\{[^}]*margin:0;border:0!important;outline:none!important;box-shadow:none!important;background:transparent!important/);
 assert.match(css,/button\.tcgb-facet\.icon-only\{width:22px;min-width:22px/);
 assert.match(css,/drop-shadow\(0 0 2px #000e\)/);
 assert.match(css,/:has\(button\[aria-pressed=true\]\) button\[aria-pressed=false\]\{opacity:\.60\}/);
 assert.match(css,/button\.tcgb-facet:focus-visible\{outline:1px dotted #fff!important/);
});
test('toolbar keeps view, quick symbols, inspection and filters in order',()=>{
 assert.ok(browse.indexOf('ref={viewAnchor}')<browse.indexOf('className="tcgb-quick-facets"'));
 assert.ok(browse.indexOf('className="tcgb-quick-facets"')<browse.indexOf('className="tcgb-inspect-pill"'));
 assert.ok(browse.indexOf('className="tcgb-inspect-pill"')<browse.indexOf('aria-expanded={p.showFilters}'));
 assert.match(theme,/outline:1px solid var\(--studio-outline\)/);
});
