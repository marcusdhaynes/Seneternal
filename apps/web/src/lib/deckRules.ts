import type {SavedDeck} from './deckWorkspace.ts';
import type {CatalogCard} from './tcgCatalog.ts';
export const MAX_DECK_LUA=30000;
export type DeckRuleNotice={severity:'error'|'warning'|'notice';message:string;blocking?:boolean};
export type LuaDeckResult={status:'empty'|'checking'|'valid'|'invalid'|'unverified'|'error';notices:DeckRuleNotice[];error?:string};
export const emptyLuaResult:LuaDeckResult={status:'empty',notices:[]};
export const cleanDeckLua=(value:unknown):string=>typeof value==='string'?value.slice(0,MAX_DECK_LUA):'';
/** Import text source only, never bytecode; reject rather than truncate. */
export async function readDeckLuaFile(file:Pick<File,'name'|'size'|'arrayBuffer'>):Promise<string>{
 if(!/\.lua$/i.test(file.name))throw Error('Choose a .lua source file.');
 if(file.size>MAX_DECK_LUA*4+3)throw Error('Lua file exceeds the 30,000 character limit.');
 const bytes=await file.arrayBuffer();
 let source:string;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw Error('Lua files must contain UTF-8 text.');}
 if(source.includes('\u0000')||source.charCodeAt(0)===27)throw Error('Compiled Lua bytecode is not supported. Import Lua text source.');
 if(source.length>MAX_DECK_LUA)throw Error('Lua file exceeds the 30,000 character limit.');
 return source;
}
export const canonicalCardName=(name:string)=>name.normalize('NFKC').toLowerCase().replace(/[–—−]/g,'-').replace(/\s*-\s*/g,' - ').trim();
const cardData=(c:CatalogCard)=>({id:c.id,name:c.name,full_name:canonicalCardName(c.name),game:c.game,set:c.set,set_code:c.attributes?.['Set Code']||'',release_date:c.attributes?.['Release Date']||'',number:c.number,type:c.type,types:c.types||[],colors:c.colors||[],classifications:(c.attributes?.Classifications||'').split('|').filter(Boolean),text:c.text||'',legalities:c.legalities||{},attributes:c.attributes||{}});
export function deckLuaContext(deck:SavedDeck,catalog:CatalogCard[],catalogComplete:boolean,phase:'edit'|'final'='final'){
 const wanted=new Set(deck.entries.map(e=>canonicalCardName(e.card.name)));
 const printings=catalog.filter(c=>c.game===deck.game&&wanted.has(canonicalCardName(c.name))).map(c=>({full_name:canonicalCardName(c.name),set:c.set,set_code:c.attributes?.['Set Code']||'',release_date:c.attributes?.['Release Date']||'',legalities:c.legalities||{}}));
 return {api_version:1,phase,game:deck.game,name:deck.name,format:deck.format,entries:deck.entries.map(e=>({quantity:e.quantity,section:e.section,owned:e.owned,card:cardData(e.card)})),printings,catalog_complete:catalogComplete};
}
// A data-only Lua literal. No user text can escape its quoted value.
export function luaLiteral(value:unknown):string{
 if(value===null||value===undefined)return 'nil';
 if(typeof value==='boolean')return String(value);
 if(typeof value==='number')return Number.isFinite(value)?String(value):'nil';
 if(typeof value==='string')return '"'+value.replace(/[\\"\x00-\x1f\x7f]/g,c=>c==='\\'?'\\\\':c==='"'?'\\"':'\\'+String(c.charCodeAt(0)).padStart(3,'0'))+'"';
 if(Array.isArray(value))return '{'+value.map(luaLiteral).join(',')+'}';
 if(typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>'['+luaLiteral(k)+']='+luaLiteral(v)).join(',')+'}';
 return 'nil';
}
export function runDeckLua(script:string,context:ReturnType<typeof deckLuaContext>,signal?:AbortSignal):Promise<LuaDeckResult>{
 if(!script.trim())return Promise.resolve(emptyLuaResult);
 if(script.length>MAX_DECK_LUA)return Promise.resolve({status:'error',notices:[],error:'Lua script exceeds 30,000 characters.'});
 return new Promise(resolve=>{
  const worker=new Worker(new URL('./deckRules.worker.ts',import.meta.url),{type:'module'});
  let done=false;
  const finish=(result:LuaDeckResult)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);worker.terminate();resolve(result);};
  const fail=(error:string)=>finish({status:'error',notices:[],error});
  const cancel=()=>fail('Validation cancelled');
  // Separate initialization (WASM download/compile) from the execution
  // budget. Cold workers must not lose their first rule on slower devices.
  let timer=setTimeout(()=>fail('Lua runtime initialization timed out'),15000);
  worker.onmessage=(e:MessageEvent<LuaDeckResult|{status:'ready'}>)=>{
   if(e.data.status==='ready'){
    clearTimeout(timer);timer=setTimeout(()=>fail('Lua validation timed out'),2500);
   }else finish(e.data);
  };
  worker.onerror=e=>fail(e.message||'Lua worker failed');
  if(signal?.aborted){cancel();return;}
  signal?.addEventListener('abort',cancel,{once:true});
  worker.postMessage({script,context});
 });
}

/** Reject newly introduced errors, but allow construction and repair of
 * incomplete decks. Final validation always requires a valid result. */
export function deckEditBlockReason(before:LuaDeckResult,after:LuaDeckResult):string|undefined{
 if(after.status==='error'||before.status==='error')return after.error||before.error||'Lua rules could not execute.';
 if(after.status!=='invalid')return undefined;
 const errors=after.notices.filter(n=>n.severity==='error');
 const prior=before.notices.filter(n=>n.severity==='error');
 const hard=errors.filter(n=>n.blocking),priorHard=prior.filter(n=>n.blocking);
 if(hard.length&&hard.length>=priorHard.length)return hard.map(n=>n.message).join(' · ');
 if(before.status!=='invalid'||errors.length>prior.length)return errors.map(n=>n.message).join(' · ')||'Deck rules rejected this addition.';
 return undefined;
}
