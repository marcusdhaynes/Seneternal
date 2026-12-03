// Versioned, declarative rules. No eval, network, or arbitrary user code.
import type {SavedDeck} from './deckWorkspace.ts';
export type DeckRule=
 | {kind:'count';sections:string[];min?:number;max?:number}
 | {kind:'copies';max:number;except:string[]}
 | {kind:'colors';max:number}
 | {kind:'banned';names:string[]}
 | {kind:'required';names:string[]}
 | {kind:'allowed-colors';colors:string[]};
export type DeckRuleSet={version:1;useDefaultChecks:boolean;rules:DeckRule[]};
export const defaultDeckRules=():DeckRuleSet=>({version:1,useDefaultChecks:true,rules:[]});
const norm=(s:string)=>s.normalize('NFKC').trim().toLowerCase();
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=250&&v.every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=200);
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=100000;
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validateDeckRules(value:unknown):DeckRuleSet{
 if(!obj(value)||value.version!==1||typeof value.useDefaultChecks!=='boolean'||!Array.isArray(value.rules)||value.rules.length>100)throw Error('Expected version 1, useDefaultChecks (boolean), and at most 100 rules.');
 const allowed=(o:Record<string,unknown>,keys:string[])=>{if(Object.keys(o).some(k=>!keys.includes(k)))throw Error('Unknown field.');};
 allowed(value,['version','useDefaultChecks','rules']);
 for(const [i,r] of value.rules.entries()){
  try{
   if(!obj(r))throw Error('Expected a rule object.');
   switch(r.kind){
    case 'count':allowed(r,['kind','sections','min','max']);if(!strings(r.sections)||!r.sections.length||r.sections.some(s=>norm(s)==='maybeboard')||(r.min===undefined&&r.max===undefined)||(r.min!==undefined&&!integer(r.min))||(r.max!==undefined&&!integer(r.max))||(integer(r.min)&&integer(r.max)&&r.min>r.max))throw Error('Provide sections and valid min/max card counts.');break;
    case 'copies':allowed(r,['kind','max','except']);if(!integer(r.max)||!strings(r.except))throw Error('Provide a copy limit and exception names.');break;
    case 'colors':allowed(r,['kind','max']);if(!integer(r.max))throw Error('Provide a maximum color count.');break;
    case 'banned':case 'required':allowed(r,['kind','names']);if(!strings(r.names)||!r.names.length)throw Error('Provide at least one exact card name.');break;
    case 'allowed-colors':allowed(r,['kind','colors']);if(!strings(r.colors))throw Error('Provide allowed colors.');break;
    default:throw Error('Unknown rule kind.');
   }
  }catch(e){throw Error('Rule '+(i+1)+': '+(e instanceof Error?e.message:String(e)));}
 }
 return value as DeckRuleSet;
}
export function storedDeckRules(value:unknown):DeckRuleSet{try{return validateDeckRules(value);}catch{return defaultDeckRules();}}
export type RuleResult={rule:number;passed:boolean;message:string};
export function evaluateDeckRules(deck:SavedDeck,set:DeckRuleSet):RuleResult[]{
 const entries=deck.entries.filter(e=>norm(e.section)!=='maybeboard'&&e.quantity>0);
 const totals=new Map<string,number>(),colors=new Set<string>();
 for(const e of entries){const n=norm(e.card.name);totals.set(n,(totals.get(n)||0)+e.quantity);for(const c of e.card.colors??[])colors.add(norm(c));}
 return set.rules.map((r,i)=>{
  const result=(passed:boolean,message:string):RuleResult=>({rule:i,passed,message});
  switch(r.kind){
   case 'count':{const names=new Set(r.sections.map(norm));const count=entries.filter(e=>names.has(norm(e.section))).reduce((n,e)=>n+e.quantity,0);return result((r.min===undefined||count>=r.min)&&(r.max===undefined||count<=r.max),r.sections.join(' + ')+': '+count+' cards (required '+(r.min??0)+'–'+(r.max??'unlimited')+')');}
   case 'copies':{const exceptions=new Set(r.except.map(norm));const bad=[...totals].filter(([n,q])=>q>r.max&&!exceptions.has(n));return result(!bad.length,bad.length?'Copy limit '+r.max+': '+bad.map(([n,q])=>n+' ×'+q).join(', '):'Copy limit '+r.max+' satisfied');}
   case 'colors':return result(colors.size<=r.max,colors.size+' colors (maximum '+r.max+')');
   case 'banned':{const bad=r.names.filter(n=>totals.has(norm(n)));return result(!bad.length,bad.length?'Banned: '+bad.join(', '):'No banned cards');}
   case 'required':{const missing=r.names.filter(n=>!totals.has(norm(n)));return result(!missing.length,missing.length?'Required cards missing: '+missing.join(', '):'Required cards present');}
   case 'allowed-colors':{const allowed=new Set(r.colors.map(norm));const bad=[...colors].filter(n=>!allowed.has(n));return result(!bad.length,bad.length?'Disallowed colors: '+bad.join(', '):'All colors allowed');}
  }
 });
}
export const deckRuleTemplate=(kind:DeckRule['kind']):DeckRule=>{
 switch(kind){case 'count':return {kind,sections:['Main'],min:60,max:60};case 'copies':return {kind,max:4,except:[]};case 'colors':return {kind,max:2};case 'banned':case 'required':return {kind,names:['Card Name']};case 'allowed-colors':return {kind,colors:['Amber','Amethyst']};}
};
