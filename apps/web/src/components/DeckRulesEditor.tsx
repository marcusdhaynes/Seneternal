import {X} from 'lucide-react';
import {MAX_DECK_LUA,type LuaDeckResult} from '../lib/deckRules';
import type {SavedDeck} from '../lib/deckWorkspace';
export function DeckRulesEditor({deck,result,onChange,onClose}:{deck:SavedDeck;result:LuaDeckResult;onChange:(source:string)=>void;onClose:()=>void}){
 return <div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="tcgb-settings-pane tcgb-rules-pane" role="dialog" aria-modal="true" aria-label="Deck Rules">
 <div className="tcgb-settings-heading"><div><strong>Deck Rules · Lua 5.4</strong><small>{deck.name} · {deck.format} · Auto-Save</small></div><button aria-label="Close deck rules" onClick={onClose}><X size={17}/></button></div>
 <div className="tcgb-settings-content tcgb-rules-content">
 <section><h3>Lua Script</h3><p>Paste Lua source here. Every edit is saved immediately, including incomplete source. Validation runs automatically in an isolated worker.</p>
 <textarea aria-label="Deck rule Lua" spellCheck={false} maxLength={MAX_DECK_LUA} value={deck.rulesLua||''} onChange={e=>onChange(e.target.value)} placeholder="-- Enter Lua deck rules here"/>
 <small>{(deck.rulesLua||'').length.toLocaleString()} / {MAX_DECK_LUA.toLocaleString()} characters</small>
 <p role="status">Validation: {result.status}{result.error?' · '+result.error:''}</p>
 {result.notices.map((n,i)=><p key={i} className={n.severity==='warning'?'tcgb-warning':'tcgb-help'}>{n.message}</p>)}
 </section><section><h3>Rules API v1</h3><p><code>deck.game</code>, <code>deck.format</code>, <code>deck.entries</code>, <code>deck.printings</code>, <code>deck.catalog_complete</code>. Entries provide quantity, section, owned, and card metadata (full_name, colors, types, classifications, set_code, legalities, text).</p><p>Use <code>report("error", "message")</code> to fail validation, <code>report("unknown", "message")</code> for missing evidence, or <code>report("notice", "message")</code> for information. No script can move cards or access application data beyond the supplied deck snapshot.</p></section>
 </div></section></div>;
}
