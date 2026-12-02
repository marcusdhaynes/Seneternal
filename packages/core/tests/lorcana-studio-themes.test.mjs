import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LORCANA_INKS,STUDIO_THEMES,STUDIO_GOLD,STUDIO_TEXT,normalizeStudioTheme,studioThemeStyle} from '../../../apps/web/src/lib/lorcanaStudioTheme.ts';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
const css=src('components/LorcanaDeckStudio.css'),app=src('components/TcgDeckBuilder.tsx');
function luminance(hex){const v=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const [id,p] of Object.entries(STUDIO_THEMES)){
 test(id+' design: all seven representative surface colors preserve readable text',()=>{
  for(const role of ['frame','browse','deck','header','control','panel','active'])assert.ok(contrast(STUDIO_TEXT,p[role])>=4.5,role);
 });
 test(id+' design: gold outlines contrast with resting and active controls',()=>{
  for(const role of ['control','panel','active'])assert.ok(contrast(STUDIO_GOLD,p[role])>=3,role);
 });
}
for(const ink of Object.keys(LORCANA_INKS)){
 test(ink+' design: sampled reference ink is available with a distinct paired palette',()=>{
  const p=STUDIO_THEMES[ink];assert.equal(p.primary,ink);assert.notEqual(p.primary,p.secondary);
  assert.ok(p.swatches.includes(ink));assert.equal(studioThemeStyle(ink)['--studio-accent'],LORCANA_INKS[ink]);
  assert.notEqual(p.header,p.browse);assert.notEqual(p.control,p.active);
 });
}
test('settings persist valid selections, fall back safely, and scope themes to Lorcana',()=>{
 assert.equal(normalizeStudioTheme(null),'spectrum');assert.equal(normalizeStudioTheme('__proto__'),'spectrum');
 for(const id of Object.keys(STUDIO_THEMES))assert.equal(normalizeStudioTheme(id),id);
 assert.match(app,/localStorage.getItem\(STUDIO_THEME_KEY\)/);
 assert.match(app,/localStorage.setItem\(STUDIO_THEME_KEY,studioTheme\)/);
 assert.match(app,/data-studio-theme=\{game==='lorcana'\?studioTheme:undefined\}/);
 assert.match(app,/aria-pressed=\{studioTheme===id\}/);
});
test('gold control outlines and original 2K metal texture layers are retained',()=>{
 assert.match(css,/outline:1px solid var\(--studio-outline\);outline-offset:-1px/);
 assert.match(css,/focus-visible\{outline:2px solid #fff4cb/);
 assert.match(css,/background-blend-mode:normal,color,normal/);
 assert.match(css,/1024px 1024px/);
 assert.match(css,/button:not\(\.tcgb-card-hit\):not\(\.tcgb-deck-handle\)/);
 assert.deepEqual(new Set(STUDIO_THEMES.spectrum.swatches),new Set(Object.keys(LORCANA_INKS)));
});
