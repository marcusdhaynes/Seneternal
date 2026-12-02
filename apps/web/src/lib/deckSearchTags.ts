import {canonical,type CardFilters,type FilterKey} from './cardFilters.ts';
export type TagGroup={key:FilterKey;title:string;options:{value:string;label?:string}[]};
export type SearchTag={key:FilterKey;title:string;value:string;label:string};
const normalize=(s:string)=>canonical(s).replace(/\s+/g,' ');
const aliases:Record<string,FilterKey>={color:'colors',ink:'colors',type:'types',keyword:'keywords',classification:'classifications',franchise:'franchise',set:'set',rarity:'rarity',cost:'cost',inkable:'inkwell',inkwell:'inkwell',legal:'legality',legality:'legality',strength:'strength',willpower:'willpower',lore:'lore',movement:'movement',artist:'artist',illustrator:'artist',language:'language',layout:'layout',release:'releaseDate',setcode:'setCode',number:'number',cn:'number',banned:'banned',inkcount:'inkCount',format:'legality'};
export function selectedSearchTags(groups:TagGroup[],filters:CardFilters):SearchTag[]{
 return Object.entries(filters).flatMap(([key,values])=>(values??[]).map(value=>{
  const group=groups.find(g=>g.key===key),option=group?.options.find(o=>normalize(o.value)===normalize(value));
  return {key:key as FilterKey,title:group?.title??key,value,label:option?.label??option?.value??value};
 }));
}
export function tagSuggestions(groups:TagGroup[],filters:CardFilters,query:string,category:FilterKey|'all'='all'){
 const input=query.trimEnd(),colon=/(?:^|\s)([a-z]+):\s*([^:]*)$/i.exec(input);
 const qualified=colon?aliases[colon[1].toLowerCase()]??groups.find(g=>normalize(g.key)===normalize(colon[1])||normalize(g.title).replace(/ /g,'')===normalize(colon[1]))?.key:undefined;
 const prefix=qualified&&colon?input.slice(0,colon.index).trimEnd():undefined;
 const needle=qualified&&colon?normalize(colon[2]):normalize(input);
 const words=needle.split(' ').filter(Boolean);
 const suffixes=words.map((_,i)=>words.slice(i).join(' '));
 const pool:{tag:SearchTag;score:number;remainder:string}[]=[];
 for(const g of groups){
  if(qualified&&g.key!==qualified||category!=='all'&&g.key!==category)continue;
  const seen=new Set<string>(),selected=new Set((filters[g.key]??[]).map(normalize));
  for(const o of g.options){
   const v=normalize(o.value);if(!v||seen.has(v)||selected.has(v))continue;seen.add(v);
   const label=o.label??o.value,hay=normalize(label),title=normalize(g.title);
   let score=0,remainder=input;
   if(needle){
    const matching=suffixes.find(s=>hay.startsWith(s)||v.startsWith(s)||hay.includes(s)||v.includes(s));
    if(matching){
     score=(hay===matching||v===matching?100:hay.startsWith(matching)||v.startsWith(matching)?70:40)+matching.length;
     const removeWords=matching.split(' ').length;
     remainder=input.split(/\s+/).slice(0,-removeWords).join(' ');
    }else if(title.startsWith(needle)||normalize(g.key).startsWith(needle)){score=15;remainder='';}
    else continue;
   }
   if(qualified)remainder=prefix??'';
   pool.push({tag:{key:g.key,title:g.title,value:o.value,label},score,remainder});
  }
 }
 return pool.sort((a,b)=>b.score-a.score);
}
