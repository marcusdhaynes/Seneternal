import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STARLIGHT_TEMPLATES,starlightTemplate,starlightFrame,emblemDigitLayout} from '../../../apps/web/src/lib/starlightTemplates.ts';
import {CARD_SYMBOL_PATHS} from '../../../apps/web/src/lib/cardSymbolPaths.ts';
const css=readFileSync(new URL('../../../apps/web/src/components/DeckCardTile.css',import.meta.url),'utf8');
const trace=readFileSync(new URL('../../../apps/web/src/components/StarlightCard.tsx',import.meta.url),'utf8');
const right=z=>z[0]+z[2],bottom=z=>z[1]+z[3];
for(const type of ['character','action','song','item','location'])for(const width of [85,150,240,360]){
 test('registered symbol geometry '+type+' at '+width+'px',()=>{
  const layout=STARLIGHT_TEMPLATES[type],ratio=type==='location'?7/5:5/7;
  assert.equal(starlightTemplate({game:'lorcana',type,types:[type]}),type);
  const frame=starlightFrame(width,width*7/5,ratio);
  for(const [name,z] of Object.entries(layout)){
   const [x,y,w,h]=z;
   assert.ok(x>=0&&y>=0&&right(z)<=100&&bottom(z)<=100,name);
   assert.ok(w*frame.width/100>0&&h*frame.height/100>0,name);
  }
  assert.ok(bottom(layout.cost)<=layout.name[1]);
  assert.ok(bottom(layout.rules)<=layout.footer[1]);
  assert.ok(layout.crest[2]*frame.width/100>=width*.10);
  assert.ok(layout.crest[3]*frame.height/100>=width*.025);
  for(const kind of ['cost','strength','willpower','movement'])for(const value of ['0','3','12','100']){
   const d=emblemDigitLayout(kind,value,true);assert.equal(d.x,50);assert.ok(d.y>=44&&d.y<=51);assert.ok(d.size>=22&&d.size<=46);
  }
  assert.match(trace,/getBBox\(\)/);assert.match(trace,/StarlightInkCrest/);assert.match(trace,/Math.max\(4,base\*\.65\)/);
  if(type==='character'){assert.ok(right(layout.name)<=layout.stats[0]);assert.ok(right(layout.rules)<=layout.lore[0]);}
  if(type==='location'){assert.ok(layout.movement[0]<layout.name[0]);assert.ok(layout.stats[0]>layout.name[0]);assert.ok(right(layout.rules)<=layout.lore[0]);}
  for(const name of ['willpower','movement','cost','lore','strength'])assert.match(CARD_SYMBOL_PATHS[name],/^M.*Z$/);
  assert.match(trace,/CARD_SYMBOL_PATHS\[kind\]/);
  assert.match(trace,/CARD_SYMBOL_PATHS\.cost/);
 });
}
for(const width of [75,90,110,125,150,180,220,260,300,420]){
 test('quantity strip geometry at '+width+'px',()=>{
  assert.match(css,/trace-visible \.tcgb-card-quantity\{height:min\(30px,10cqw\)/);
  assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(0,\.56fr\) minmax\(0,1fr\)/);
  const height=width*7/5,strip=Math.min(30,width*.1),padding=width*.05,gap=width*.03;
  const side=(width-padding*2-gap*2)/2.56,center=side*.56;
  assert.ok(height-strip>=height*.925-1e-8);
  assert.ok(side>0&&center>0);
  assert.ok(Math.abs(padding+side+gap+center/2-width/2)<1e-8);
 });
}
