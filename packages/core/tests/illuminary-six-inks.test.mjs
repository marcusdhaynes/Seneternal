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
 test(surface+' samples the same lightfield and maintains its own metallic surface',()=>{
  assert.ok(hook.includes('.'+surface));assert.ok(css.slice(start).includes('.'+surface));
  assert.match(css.slice(start),/background-image:var\(--illum-veil\),var\(--illum-field\),var\(--illum-alloy\)/);
 });
}
test('all Illuminary overrides are strictly scoped',()=>{
 assert.ok(start>=0);for(const rule of rules)assert.ok(rule.slice(0,rule.indexOf('{')).includes('[data-studio-theme="spectrum"]'));
 assert.match(app,/useIlluminaryField\(builderRef,game==='lorcana'&&studioTheme==='spectrum'\)/);
});
test('global field coordinates are registered to builder, not each panel',()=>{
 assert.match(hook,/host.getBoundingClientRect\(\)/);assert.match(hook,/r.left-b.left/);assert.match(hook,/r.top-b.top/);
 assert.match(css.slice(start),/var\(--illum-field-w\) var\(--illum-field-h\)/);
});
test('registration responds to split resizing, scroll and popups',()=>{
 assert.match(hook,/ResizeObserver/);assert.match(hook,/MutationObserver/);assert.match(hook,/addEventListener\('scroll',onScroll,true\)/);
});
test('registration removes its inline state when leaving Illuminary',()=>{
 assert.match(hook,/mutations.disconnect\(\)/);assert.match(hook,/style.removeProperty\(key\)/);
});
test('original gold outlines and high resolution materials are preserved',()=>{
 assert.match(css.slice(0,start),/outline:1px solid var\(--studio-outline\)/);
 assert.match(css.slice(start),/1024px 1024px/);assert.match(css.slice(start),/var\(--studio-gunmetal\)/);
});
test('card artwork and quantity controls are not recolored',()=>{
 assert.match(hook,/not\(\.tcgb-card-hit\)/);assert.match(hook,/not\(\.tcgb-card-quantity button\)/);
 assert.doesNotMatch(css.slice(start),/--illum-ink:/);
});
