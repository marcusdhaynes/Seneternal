import {useEffect,useRef,useState} from 'react';
import {Upload,X} from 'lucide-react';
import {MAX_DECK_LUA,readDeckLuaFile,type LuaDeckResult} from '../lib/deckRules';
import type {SavedDeck} from '../lib/deckWorkspace';
export function DeckRulesEditor({deck,result,onChange,onClose}:{deck:SavedDeck;result:LuaDeckResult;onChange:(source:string)=>void;onClose:()=>void}){
 const input=useRef<HTMLInputElement>(null),revision=useRef(0);
 const [fileStatus,setFileStatus]=useState<{message:string;error:boolean}|null>(null);
 useEffect(()=>()=>{revision.current++;},[]);
 const change=(source:string)=>{revision.current++;setFileStatus(null);onChange(source);};
 const importFile=async(file:File)=>{
  const id=++revision.current;
  setFileStatus({message:'Reading '+file.name+'…',error:false});
  try{
   const source=await readDeckLuaFile(file);
   if(id!==revision.current)return;
   onChange(source);
   setFileStatus({message:file.name+' imported · Auto-saved · Validating',error:false});
  }catch(error){
   if(id===revision.current)setFileStatus({message:error instanceof Error?error.message:String(error),error:true});
  }
 };
 return <div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="tcgb-settings-pane tcgb-rules-pane" role="dialog" aria-modal="true" aria-label="Deck Rules">
 <div className="tcgb-settings-heading"><div><strong>Deck Rules · Lua 5.4</strong><small>{deck.name} · {deck.format} · Auto-Save</small></div><button aria-label="Close deck rules" onClick={onClose}><X size={17}/></button></div>
 <div className="tcgb-settings-content tcgb-rules-content">
 <section><h3>Lua Script</h3><p>Paste Lua source here. Every edit is saved immediately, including incomplete source. Rules run immediately after each change in an isolated worker. New errors and hard constraints block additions; invalid or unverified decks cannot load onto the table. Existing errors can be repaired. For minimum deck size, use report("error", ...) only when deck.phase == "final".</p>
 <textarea aria-label="Deck rule Lua" spellCheck={false} maxLength={MAX_DECK_LUA} value={deck.rulesLua||''} onChange={e=>change(e.target.value)} placeholder="-- Enter Lua deck rules here"/>
 <small>{(deck.rulesLua||'').length.toLocaleString()} / {MAX_DECK_LUA.toLocaleString()} characters</small>
 <div className="tcgb-lua-import">
  <button type="button" onClick={()=>input.current?.click()} title="Replace the current script with a Lua source file"><Upload size={14}/> Import Lua</button>
  <input ref={input} type="file" accept=".lua" aria-label="Import Lua file" hidden onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void importFile(file);}}/>
  <small>Choose a .lua file to replace the current script. It is saved and validated automatically.</small>
  {fileStatus&&<small role={fileStatus.error?'alert':'status'} className={fileStatus.error?'tcgb-warning':''}>{fileStatus.message}</small>}
 </div>
 <p role="status">Validation: {result.status}{result.error?' · '+result.error:''}</p>
 {result.notices.map((n,i)=><p key={i} className={n.severity==='notice'?'tcgb-help':'tcgb-warning'}>{n.message}</p>)}
 </section><section><h3>Rules API v1</h3><p><code>deck.game</code>, <code>deck.format</code>, <code>deck.entries</code>, <code>deck.printings</code>, <code>deck.catalog_complete</code>, <code>deck.phase</code> (edit or final). Entries provide quantity, section, owned, and card metadata (full_name, colors, types, classifications, set_code, legalities, text).</p><p>Use <code>report("error", "message")</code> to fail final validation, <code>report("constraint", "message")</code> for a hard edit constraint (such as a copy limit), <code>report("unknown", "message")</code> for missing evidence, or <code>report("notice", "message")</code> for information. No script can move cards or access application data beyond the supplied deck snapshot.</p></section>
 </div></section></div>;
}
