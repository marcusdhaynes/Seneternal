import test from 'node:test';
import assert from 'node:assert/strict';
import {costNumeral} from '../../../apps/web/src/lib/costNumeral.ts';
import {centeredGlyphBaseline,splitExertText} from '../../../apps/web/src/lib/starlightGlyphs.ts';
import {readFileSync} from 'node:fs';
const trace=readFileSync(new URL('../../../apps/web/src/components/StarlightCard.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../../../apps/web/src/components/DeckCardTile.css',import.meta.url),'utf8');
test('rarity is independent of variable footer text and horizontally centered',()=>{
 assert.match(trace,/className="sl-rarity-anchor"/);
 assert.match(css,/sl-rarity-anchor\{position:absolute;left:50%;transform:translate\(-50%,-50%\)/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\);column-gap:18%/);
});
test('exert markers retain surrounding text and render as supplied SVG',()=>{
 assert.deepEqual(splitExertText('A {E}, {e}: B'),[{text:'A ',exert:false},{text:'{E}',exert:true},{text:', ',exert:false},{text:'{e}',exert:true},{text:': B',exert:false}]);
 assert.match(trace,/className="sl-exert-symbol"/);assert.match(trace,/aria-label="Exert"/);assert.match(trace,/<RulesText text=\{paragraph\}/);
});
for(const inkable of [false,true])for(let digit=0;digit<10;digit++){
 test('painted numeral centering '+(inkable?'inkable':'uninkable')+' '+digit,()=>{
  const scale=8,m={actualBoundingBoxLeft:-8+digit,actualBoundingBoxRight:170+digit*4,actualBoundingBoxAscent:235+digit,actualBoundingBoxDescent:3-digit};
  const p=centeredGlyphBaseline(m,50,50,scale);
  assert.ok(Math.abs(p.x+(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/(2*scale)-50)<1e-10);
  assert.ok(Math.abs(p.y+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/(2*scale)-50)<1e-10);
  assert.match(trace,/centerCostGlyph\(el,digit.x,digit.y\)/);
 });
}

for(const inkable of [false,true])for(const value of ['0','1','2','3','4','5','6','7','8','9','10','12','99']){
 test('vector cost glyph exact geometric center '+inkable+' '+value,()=>{
  const n=costNumeral(value,value.length===1?43:31,inkable);
  assert.ok(n);
  const {x0,y0,x1,y1}=n.bounds;
  const left=n.center+(x0-n.midX)*n.scale,right=n.center+(x1-n.midX)*n.scale;
  const top=n.center-(y1-n.midY)*n.scale,bottom=n.center-(y0-n.midY)*n.scale;
  assert.ok(Math.abs((left+right)/2-n.center)<1e-12);
  assert.ok(Math.abs((top+bottom)/2-n.center)<1e-12);
  assert.ok(left>20&&right<80&&top>20&&bottom<80);
  assert.equal(n.paths.length,value.length);
  assert.match(trace,/sl-cost-vector-number/);
 });
}
