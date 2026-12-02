import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STARLIGHT_TEMPLATES,starlightFrame,costBadgeFrame,emblemDigitLayout} from '../../../apps/web/src/lib/starlightTemplates.ts';
import {CARD_SYMBOL_PATHS} from '../../../apps/web/src/lib/cardSymbolPaths.ts';
const trace=readFileSync(new URL('../../../apps/web/src/components/StarlightCard.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../../../apps/web/src/components/DeckCardTile.css',import.meta.url),'utf8');
for(const width of [85,120,180,240,360])for(const inkable of [false,true])for(const value of ['4','12']){
 test('cost registration '+width+'px '+(inkable?'inkable':'uninkable')+' '+value,()=>{
  const frame=starlightFrame(width,width*7/5,5/7);
  const badge=costBadgeFrame(frame,STARLIGHT_TEMPLATES.character.cost);
  // Reference: standard portrait cards, emblem centered near x=10.75%, y=8.343%.
  assert.ok(Math.abs((badge.left+badge.size/2)/width-.1075)<1e-8);
  assert.ok(Math.abs((badge.top+badge.size/2)/frame.height-.0834285714285)<1e-8);
  assert.ok(Math.abs(badge.size/width-.165)<1e-8);
  assert.ok(badge.left>=0&&badge.top>=0&&badge.left+badge.size<=width*.20);
  const digit=emblemDigitLayout('cost',value,inkable);
  assert.equal(digit.x,50);assert.equal(digit.y,50);assert.equal(digit.weight,300);
  assert.ok(digit.size<=43);
  assert.ok(Math.abs(badge.left+badge.size*digit.x/100-(badge.left+badge.size/2))<1e-8);
  assert.ok(Math.abs(badge.top+badge.size*digit.y/100-(badge.top+badge.size/2))<1e-8);
  assert.doesNotMatch(trace,/feMorphology|operator="erode"/);
  assert.match(trace,/translate\(\.71 6\.91\) scale\(\.775\)/);
  assert.match(trace,/M63\.6 16\.5 97\.6 36\.1/);
  assert.match(trace,/M66\.4 96\.5 97 78\.8a/);
  assert.match(trace,/M61\.6 14\.7 36\.4 29a/);
  assert.match(trace,/fontWeight=\{digit.weight\}/);
  assert.match(css,/sl-cost-number\{[^}]*font-weight:300;stroke:none!important/);
  assert.match(CARD_SYMBOL_PATHS.cost,/M50 9\.2L85\.5 29\.3/);
  for(const type of ['action','song','item'])assert.deepEqual(STARLIGHT_TEMPLATES[type].cost,STARLIGHT_TEMPLATES.character.cost);
  assert.ok(STARLIGHT_TEMPLATES.location.cost[0]<83&&STARLIGHT_TEMPLATES.location.cost[1]<4);
 });
}
