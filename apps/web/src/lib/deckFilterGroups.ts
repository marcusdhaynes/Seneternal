import {INKS,COSTS,RARITIES,SETS,KEYWORDS,CLASSIFICATIONS,FRANCHISES,FILTER_KEYS,cardValues,canonical,type FilterKey} from './cardFilters.ts';
import type {CatalogCard,TcgId} from './tcgCatalog.ts';
export type Group={key:FilterKey;title:string;options:{value:string;label?:string}[];visual?:boolean};
const titles:Record<FilterKey,string>={"colors":"Colors","types":"Types","cost":"Cost","inkwell":"Inkwell","legality":"Legality","set":"Set","rarity":"Rarity","strength":"Strength","willpower":"Willpower","lore":"Lore","movement":"Movement","keywords":"Keywords","classifications":"Classifications","franchise":"Franchise","artist":"Illustrators","language":"Language","layout":"Layout","releaseDate":"Release Date","setCode":"Set Code","power":"Power","toughness":"Toughness","hp":"HP","ap":"AP","level":"Level","traits":"Traits","counter":"Counter","attribute":"Attribute","life":"Life","stage":"Stage","dex":"Pokédex Number","mana":"Mana","energy":"Energy","might":"Might","tags":"Tags","atk":"ATK","def":"DEF","race":"Race","archetype":"Archetype","inkCount":"Ink Count","number":"Collector Number","banned":"Banned In","notLegal":"Not Legal In","banStatus":"Ban Status"};
const bases:Partial<Record<FilterKey,string[]>>={colors:INKS,types:['Action','Character','Item','Location','Song'],cost:COSTS,inkwell:['Uninkable','Inkable'],legality:['Infinity','Core Constructed'],set:SETS,rarity:RARITIES,strength:['0','9+'],willpower:['9+'],keywords:KEYWORDS,classifications:CLASSIFICATIONS,franchise:FRANCHISES};
const visual=new Set<FilterKey>(['colors','cost','inkwell','rarity','strength','willpower','lore','movement']);
export function makeFilterGroups(cards:CatalogCard[],game:TcgId):Group[]{
 const maps=new Map(FILTER_KEYS.map(k=>[k,new Map<string,string>()]));
 const insert=(key:FilterKey,value:string)=>{const v=value.trim(),id=canonical(v);if(!id)return;const map=maps.get(key)!;if(!map.has(id))map.set(id,v);};
 if(game==='lorcana')for(const key of FILTER_KEYS)for(const value of bases[key]??[])insert(key,value);
 for(const card of cards)if(card.game===game)for(const key of FILTER_KEYS)for(const value of cardValues(card,key))insert(key,value);
 return FILTER_KEYS.flatMap(key=>{
  const map=maps.get(key)!;if(!map.size)return [];
  const base=game==='lorcana'?bases[key]??[]:[];
  const priority=new Set(base.map(canonical));
  const extra=[...map.values()].filter(v=>!priority.has(canonical(v))).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const values=['cost','strength','willpower','lore','movement'].includes(key)?[...map.values()].sort((a,b)=>a==='9+'?1:b==='9+'?-1:a.localeCompare(b,undefined,{numeric:true})):[...base,...extra];
  return [{key,title:titles[key],options:values.map(value=>({value})),visual:game==='lorcana'&&visual.has(key)}];
 });
}
export function quickFilterGroup(group:Group):Group{
 return {...group,options:group.options.filter(o=>group.key==='cost'?COSTS.includes(o.value)||o.value==='0':group.key==='colors'?INKS.includes(o.value):true)};
}
