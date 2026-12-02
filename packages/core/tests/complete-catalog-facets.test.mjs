import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFilterGroups,quickFilterGroup} from '../../../apps/web/src/lib/deckFilterGroups.ts';
import {normalizeTcgCard,enrichLorcanaCards} from '../../../apps/web/src/lib/tcgCatalog.ts';
import {matchesCardFilters,cardValues,FILTER_KEYS} from '../../../apps/web/src/lib/cardFilters.ts';
import {tagSuggestions} from '../../../apps/web/src/lib/deckSearchTags.ts';
const card=(id,extra={})=>normalizeTcgCard('lorcana',{id,name:'Test '+id,ink:'Amber',type:['Character'],set:{code:'99',name:'New Set'},collector_number:id,...extra});
test('uncapped tags equal all filter options including >200 values',()=>{
 const cards=Array.from({length:310},(_,i)=>card(String(i),{classifications:['Novel Class '+i],keywords:['Novel Keyword '+i]}));
 const groups=makeFilterGroups(cards,'lorcana'),expected=groups.flatMap(g=>g.options.map(o=>g.key+':'+o.value));
 const actual=tagSuggestions(groups,{},'').map(x=>x.tag.key+':'+x.tag.value);
 assert.deepEqual(new Set(actual),new Set(expected));assert.equal(actual.length,expected.length);
 assert.ok(tagSuggestions(groups,{},'','classifications').length>310);
 assert.equal(tagSuggestions(groups,{},'Novel Class 309')[0].tag.value,'Novel Class 309');
});
test('exact numeric API values including zero and high values are available',()=>{
 const c=card('1',{cost:12,strength:14,willpower:0,lore:7,move_cost:4});
 const g=makeFilterGroups([c],'lorcana');
 for(const [key,value] of [['cost','12'],['strength','14'],['willpower','0'],['lore','7'],['movement','4']]){
  assert.ok(g.find(x=>x.key===key).options.some(o=>o.value===value));assert.ok(matchesCardFilters(c,{[key]:[value]}));
 }
 assert.ok(quickFilterGroup(g.find(x=>x.key==='cost')).options.every(o=>o.value!=='12'));
 assert.ok(matchesCardFilters(c,{cost:['9+']}));
});
test('Lorcast and supplemental metadata are preserved and filterable',()=>{
 const c=card('1',{ink:['Amber','Ruby'],illustrators:['First Artist','Second Artist'],layout:'normal',lang:'en',released_at:'2026-01-01',legalities:{core:'banned'},classifications:['Hero'],keywords:['Rush']});
 const [e]=enrichLorcanaCards([c],{cards:[{setCode:'99',number:'1',story:'New Story',subtypes:['New Class'],keywords:['New Keyword'],colors:['Amber','Ruby']}]});
 assert.ok(matchesCardFilters(e,{inkCount:['Multi Ink'],artist:['Second Artist'],layout:['normal'],language:['en'],releaseDate:['2026-01-01'],banned:['Core Constructed'],classifications:['Hero'],keywords:['New Keyword'],franchise:['New Story']}));
 assert.ok(matchesCardFilters(e,{classifications:['New Class'],keywords:['Rush']}));
 const g=makeFilterGroups([e],'lorcana');for(const k of FILTER_KEYS)for(const v of cardValues(e,k).filter(Boolean))assert.ok(g.find(x=>x.key===k)?.options.some(o=>o.value.toLowerCase().replace(/_/g,' ')===v.toLowerCase().replace(/_/g,' ')),k+': '+v);
});
test('other TCGs expose normalized game-specific metadata',()=>{
 const c=normalizeTcgCard('gundam',{card_number:'A',name:'Test',ap:4,hp:7,trait:['Earth','Pilot'],level:3});
 const g=makeFilterGroups([c],'gundam');for(const k of ['ap','hp','traits','level'])assert.ok(g.some(x=>x.key===k));assert.ok(matchesCardFilters(c,{traits:['Pilot'],ap:['4']}));
});
test('case variants collapse without losing new options',()=>{
 const g=makeFilterGroups([card('1',{classifications:['Hero','hero','Novel']})],'lorcana');
 assert.equal(g.find(x=>x.key==='classifications').options.filter(o=>o.value.toLowerCase()==='hero').length,1);
 assert.ok(tagSuggestions(g,{classifications:['hero']},'','classifications').every(x=>x.tag.value.toLowerCase()!=='hero'));
});
