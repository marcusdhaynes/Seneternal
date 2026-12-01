import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {splitCardName,cardInfo,fitCardRect,cardRectTransform,CARD_HOLD_MS,CARD_HOLD_SLOP} from '../../../apps/web/src/lib/cardPresentation.ts';
import {normalizeTcgCard} from '../../../apps/web/src/lib/tcgCatalog.ts';
test('names and subtitles split at the first spaced delimiter only',()=>{
 assert.deepEqual(splitCardName('Abuelita - Loving Grandmother'),{name:'Abuelita',subtitle:'Loving Grandmother'});
 assert.deepEqual(splitCardName('Spider-Man'),{name:'Spider-Man',subtitle:''});
 assert.deepEqual(splitCardName('Elsa — Snow Queen'),{name:'Elsa',subtitle:'Snow Queen'});
});
test('Lorcana information preserves zero stats and full rules, omits duplicated classifications and keywords',()=>{
 const rules='Ward (Example)\n'+'More rules. '.repeat(70);
 const c=normalizeTcgCard('lorcana',{id:'1',name:'Abuelita',version:'Loving Grandmother',ink:'Amber',cost:0,inkwell:false,type:['Character'],strength:0,willpower:4,lore:2,classifications:['Character','Hero'],keywords:['Ward','Support'],text:rules});
 const info=cardInfo(c);assert.deepEqual(info.stats.map(s=>s.value),['0','0','4','2']);
 assert.equal(info.inkable,false);assert.deepEqual(info.classifications,['Hero']);assert.deepEqual(info.keywords,['Support']);assert.equal(info.rules,rules.trim());
});
for(const [w,h,ratio] of [[390,844,5/7],[844,390,5/7],[1920,1080,5/7],[320,568,7/5],[1366,768,7/5]])test('zoom fits artwork with five pixel buffer '+w+'x'+h+' '+ratio,()=>{
 const r=fitCardRect({left:0,top:0,width:w,height:h},ratio);
 assert.ok(r.left>=5-1e-8&&r.top>=5-1e-8);
 assert.ok(r.width<=w-10+1e-8&&r.height<=h-10+1e-8);
 assert.ok(Math.abs(r.width/r.height-ratio)<1e-8);
 assert.ok(Math.abs(r.width-(w-10))<1e-8||Math.abs(r.height-(h-10))<1e-8);
 assert.equal(cardRectTransform(r,r),'translate(0px,0px) scale(1,1)');
});
test('hold threshold distinguishes scrolling from a stationary press',()=>{assert.ok(CARD_HOLD_MS>=250&&CARD_HOLD_MS<=450);assert.ok(CARD_HOLD_SLOP<12);});
test('both galleries share a fixed art footprint, aligned controls and reversible zoom',()=>{
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const app=src('components/TcgDeckBuilder.tsx'),tile=src('components/DeckCardTile.tsx'),css=src('styles.css');
 assert.equal((app.match(/<DeckCardTile /g)||[]).length,2);
 assert.match(css,/grid-template-rows:auto minmax\(0,1fr\) auto/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(20px,24%\) minmax\(0,1fr\)/);
 assert.match(css,/tcgb-smoke-flow/);assert.match(tile,/onPointerCancel=\{clear\}/);
 assert.match(tile,/imageRect\(request.art\)/);assert.match(tile,/cardRectTransform\(destination,from\)/);
 assert.match(tile,/request.origin.classList.remove\('tcgb-zoom-origin'\)/);
});

test('information stays mounted until the smoky fade-out completes',()=>{
 const tile=readFileSync(new URL('../../../apps/web/src/components/DeckCardTile.tsx',import.meta.url),'utf8');
 assert.match(tile,/infoActive\|\|keepInfo/);assert.match(tile,/setKeepInfo\(false\),270/);
});
