import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const css=src('components/LorcanaDeckStudio.css'),field=src('assets/illuminary-lightfield.svg'),hook=src('lib/useIlluminaryField.ts'),app=src('components/TcgDeckBuilder.tsx');
const start=css.indexOf('/* Illuminary only'),rules=css.slice(start).split('}').map(s=>s.trim()).filter(Boolean);
for(const ink of ['amber','amethyst','emerald','ruby','sapphire','steel']){
 test('continuous field includes '+ink+' with smooth fading edges',()=>{
  const gradient=field.match(new RegExp('<radialGradient id="'+ink+'"[^>]*>(.*?)</radialGradient>','s'));
  assert.ok(gradient);assert.match(gradient[1],/stop-opacity="0"/);
  assert.ok(field.includes('fill="url(#'+ink+')"'));
 });
}
for(const surface of ['tcgb-header','tcgb-searchrow','tcgb-results','tcgb-owned-gallery','tcgb-inspect-toolbar','tcgb-actions','tcgb-settings-pane','tcgb-filter-panel']){
 test(surface+' uses stationary field through translucent metal finish',()=>{
  assert.ok(css.slice(start).includes('.'+surface));
 });
}
test('one continuous root field replaces per-surface geometry registration',()=>{
 assert.match(css.slice(start),/background:linear-gradient\(145deg,#f0e5d714,transparent 45%,#08081345\),var\(--illum-field\),var\(--studio-titanium\)/);
 assert.doesNotMatch(css.slice(start),/--illum-field-[xywh]|background-position:0 0/);
 assert.doesNotMatch(app,/useIlluminaryField/);
 assert.match(css.slice(start),/\.tcgb-main,\.tcgb-library,\.tcgb-deck,\.tcgb-deckbody\)\{\s*background:transparent/);
});
test('all Illuminary overrides are strictly scoped',()=>{
 assert.ok(start>=0);for(const rule of rules)assert.ok(rule.slice(0,rule.indexOf('{')).includes('[data-studio-theme="spectrum"]'));
});
test('original gold outlines and high resolution materials are preserved',()=>{
 assert.match(css.slice(0,start),/outline:1px solid var\(--studio-outline\)/);
 assert.match(css.slice(start),/1024px 1024px/);assert.match(css.slice(start),/var\(--studio-titanium\)/);
});
test('card artwork and quantity controls are not recolored',()=>{
 assert.match(css.slice(start),/not\(\.tcgb-card-hit\)/);assert.match(css.slice(start),/not\(\.tcgb-card-quantity button\)/);
 assert.doesNotMatch(css.slice(start),/--illum-ink:/);
});
