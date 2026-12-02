import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../../../apps/web/src/components/LorcanaDeckStudio.css',import.meta.url),'utf8');
const start=css.indexOf('/* Illuminary only');
const rules=css.slice(start).split('}').map(s=>s.trim()).filter(Boolean);
const scope='.tcg-builder[data-game="lorcana"].tcg-builder[data-studio-theme="spectrum"]';
const expected=[{"ink":"amethyst","color":"#9c287c","shade":"#421536","glaze":"#802060","light":"#e38dc9","metal":"amethyst","selector":".tcgb-header","selectors":[".tcgb-header",".tcgb-view-menu",".tcgb-settings-heading",".tcgb-preview>header"]},{"ink":"sapphire","color":"#137eaf","shade":"#10334f","glaze":"#125b87","light":"#88d5ff","metal":"gunmetal","selector":".tcgb-searchrow","selectors":[".tcgb-searchrow",".tcgb-results",".tcgb-filter-panel>header"]},{"ink":"emerald","color":"#198c51","shade":"#103b29","glaze":"#156740","light":"#8fe8ad","metal":"titanium","selector":".tcgb-inspect-toolbar","selectors":[".tcgb-inspect-toolbar",".tcgb-quick-facets",".tcgb-deckhead",".tcgb-owned-gallery",".tcgb-sections"]},{"ink":"ruby","color":"#bb3440","shade":"#491c28","glaze":"#862b33","light":"#ff9b96","metal":"bronze","selector":".tcgb-pagination","selectors":[".tcgb-pagination",".tcgb-actions",".tcgb-import-preview"]},{"ink":"steel","color":"#8593a9","shade":"#303b4a","glaze":"#536176","light":"#cbd9ed","metal":"titanium","selector":".tcgb-resultbar","selectors":[".tcgb-resultbar",".tcgb-footnote",".tcgb-tabs",".tcgb-filter-panel",".tcgb-settings-pane",".tcgb-preview",".tcgb-facet-group",".tcgb-settings-content section",".tcgb-card-notes"]},{"ink":"amber","color":"#d8a02b","shade":"#4b3516","glaze":"#86601e","light":"#ffe2a0","metal":"gold","selector":".tcgb-inspect-pill","selectors":[".tcgb-inspect-pill",".tcgb-icon",".tcgb-deck-rail"]}];
const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const r of expected){
 test('Illuminary '+r.ink+' has a distinct always-present surface role',()=>{
  const rule=rules.find(s=>s.includes('--illum-ink:'+r.color+';'));
  assert.ok(rule,r.ink);for(const selector of r.selectors)assert.ok(rule.includes(selector),selector);
  assert.ok(rule.includes('--illum-metal:var(--studio-'+r.metal+')'));
 });
 test('Illuminary '+r.ink+' dark alloy and gold trim remain readable',()=>{
  assert.ok(contrast('#fff5e8',r.shade)>=4.5);assert.ok(contrast('#e5c48a',r.shade)>=3);
 });
 test('Illuminary '+r.ink+' retains a distinct lighter reflection',()=>{
  assert.ok(lum(r.light)>lum(r.glaze));assert.ok(contrast('#fff5e8',r.glaze)>=4.5);
 });
}
test('Illuminary scoped overrides do not affect any other theme',()=>{
 assert.ok(start>=0);
 for(const rule of rules){const selector=rule.slice(0,rule.indexOf('{'));assert.ok(selector.includes(scope),selector);}
 assert.equal(new Set(expected.map(r=>r.color)).size,6);
});
test('Illuminary retains gold outlines, real metal layers and excludes card hit targets',()=>{
 assert.match(css.slice(start),/background-blend-mode:normal,normal,color,normal/);
 assert.match(css.slice(start),/1024px 1024px/);
 assert.match(css.slice(start),/not\(\.tcgb-card-hit\)/);
 assert.match(css.slice(0,start),/outline:1px solid var\(--studio-outline\)/);
});
