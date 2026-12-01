import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesCardFilters,toggleFilter,sortCards,extractLorcanaKeywords} from '../../../apps/web/src/lib/cardFilters.ts';
import {normalizeTcgCard,enrichLorcanaCards} from '../../../apps/web/src/lib/tcgCatalog.ts';
const card=(extra={})=>normalizeTcgCard('lorcana',{id:'example',name:'Elsa',version:'Winter',ink:'Amethyst',cost:9,inkwell:false,type:['Character'],classifications:['Floodborn','Queen'],strength:4,willpower:6,lore:3,move_cost:2,rarity:'Super_rare',text:'Shift 6 (Example)\nWard (Example)',set:{code:'1',name:'The First Chapter'},collector_number:'1',legalities:{core:'legal'},...extra});
test('filter groups combine with AND and alternatives within a group with OR',()=>{
 const c=card();
 assert.ok(matchesCardFilters(c,{colors:['Amethyst','Ruby'],cost:['9+'],inkwell:['Uninkable'],rarity:['Super Rare'],strength:['4'],keywords:['Ward'],classifications:['Queen'],legality:['Core Constructed']}));
 assert.equal(matchesCardFilters(c,{colors:['Amber']}),false);
 assert.equal(matchesCardFilters(c,{franchise:['Frozen']}),false);
 assert.deepEqual(toggleFilter({colors:['Amber']},'colors','Amber'),{colors:[]});
 assert.deepEqual(extractLorcanaKeywords('Draw a card with Ward.\nRush (Example)'),['Rush']);
});
test('supplement uses exact printing and name, retains base identity and unknown metadata',()=>{
 const c=card();
 const [full]=enrichLorcanaCards([c],{cards:[{setCode:'1',number:'1',fullName:'Elsa - Winter',story:'Frozen',keywords:['Ward'],subtypes:['Queen'],allowedInFormats:{Infinity:{allowed:true},Core:{allowed:false}}}]});
 assert.equal(full.id,c.id);
 assert.ok(matchesCardFilters(full,{franchise:['Frozen'],legality:['Infinity']}));
 assert.equal(matchesCardFilters(full,{legality:['Core Constructed']}),false);
 assert.equal(enrichLorcanaCards([c],{cards:[{setCode:'1',number:'1',fullName:'Wrong',story:'Fake'}]})[0].attributes.Franchise,'');
});
test('color sorting follows ink order and numeric sorting handles 9+',()=>{
 const amber=card({id:'amber',ink:'Amber',cost:2}),ruby=card({id:'ruby',ink:'Ruby',cost:10});
 assert.deepEqual(sortCards([ruby,amber],'color').map(c=>c.id),[amber.id,ruby.id]);
 assert.deepEqual(sortCards([amber,ruby],'cost',true).map(c=>c.id),[ruby.id,amber.id]);
});
