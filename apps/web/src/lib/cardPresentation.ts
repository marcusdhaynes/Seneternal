import type {CatalogCard} from './tcgCatalog.ts';
export function splitCardName(name:string){
 const match=/\s+[-–—]\s+/.exec(name);
 if(!match||match.index===0)return {name,subtitle:''};
 const main=name.slice(0,match.index).trim(),subtitle=name.slice(match.index+match[0].length).trim();
 return subtitle?{name:main,subtitle}:{name,subtitle:''};
}
const words=(v:string|undefined)=>(v??'').split('|').map(x=>x.trim()).filter(Boolean);
const canon=(v:string)=>v.trim().toLowerCase().replace(/_/g,' ');
const distinct=(values:string[])=>[...new Map(values.filter(Boolean).map(v=>[canon(v),v])).values()];
export type CardFact={label:string;value:string};
export function cardInfo(card:CatalogCard){
 const a=card.attributes,types=distinct(card.types.length?card.types:card.type?[card.type]:[]);
 const stats:CardFact[]=[];
 const push=(label:string,value:string|undefined)=>{if(value!==undefined&&value!=='')stats.push({label,value});};
 push('Cost',card.cost);
 const classifications=distinct(words(a.Classifications)).filter(v=>!types.some(t=>canon(t)===canon(v)));
 if(card.game==='lorcana'){
  for(const key of ['Strength','Willpower','Lore','Movement'])push(key,a[key]);
 }else{
  const omit=new Set(['set code','artist','mtgo id','keywords','classifications','franchise','inkable']);
  for(const [k,v] of Object.entries(a))if(!omit.has(canon(k))&&!(canon(k)==='mana'&&v===card.cost))push(k,v);
 }
 const rules=card.text.trim();
 const keywords=distinct(words(a.Keywords)).filter(k=>!rules.toLowerCase().includes(k.toLowerCase()));
 const legality=Object.entries(card.legalities).filter(([,v])=>['legal','true','restricted','banned','not_legal','false'].includes(canon(v).replace(/ /g,'_'))).map(([k,v])=>({label:canon(k)==='core'?'Core Constructed':k.replace(/_/g,' '),value:canon(v)==='true'?'Legal':canon(v)==='false'?'Not Legal':v.replace(/_/g,' ')}));
 return {types,stats,classifications,keywords,rules,legality,franchise:distinct(words(a.Franchise)),inkable:a.Inkable==='true'?true:a.Inkable==='false'?false:null,
  printing:[card.set,card.number].filter(Boolean).join(' · '),rarity:card.rarity.replace(/_/g,' '),price:card.price===null?'':'$'+card.price.toFixed(2)};
}
export type CardRect={left:number;top:number;width:number;height:number};
export function fitCardRect(viewport:CardRect,aspect:number,buffer=5):CardRect{
 const ratio=Number.isFinite(aspect)&&aspect>0?aspect:5/7;
 const width=Math.max(1,viewport.width-buffer*2),height=Math.max(1,viewport.height-buffer*2);
 const w=Math.min(width,height*ratio),h=w/ratio;
 return {left:viewport.left+(viewport.width-w)/2,top:viewport.top+(viewport.height-h)/2,width:w,height:h};
}
export function cardRectTransform(from:CardRect,to:CardRect){
 return 'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+(from.width/to.width)+','+(from.height/to.height)+')';
}
export const CARD_HOLD_MS=360;
export const CARD_HOLD_SLOP=9;
