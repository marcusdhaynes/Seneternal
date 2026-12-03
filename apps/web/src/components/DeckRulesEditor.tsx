import {useState} from 'react';
import {X,Plus,Trash2} from 'lucide-react';
import {deckRuleTemplate,defaultDeckRules,evaluateDeckRules,storedDeckRules,validateDeckRules,type DeckRule,type DeckRuleSet} from '../lib/deckRules';
import type {SavedDeck} from '../lib/deckWorkspace';
const kinds:Record<DeckRule['kind'],string>={count:'Section card count',copies:'Maximum copies',colors:'Maximum colors',banned:'Banned cards',required:'Required cards','allowed-colors':'Allowed colors'};
export function DeckRulesEditor({deck,onChange,onClose}:{deck:SavedDeck;onChange:(rules:DeckRuleSet)=>void;onClose:()=>void}){
 const set=storedDeckRules(deck.rules);
 const [kind,setKind]=useState<DeckRule['kind']>('count');
 const [source,setSource]=useState(()=>JSON.stringify(set,null,2));
 const [error,setError]=useState('');
 const change=(next:DeckRuleSet)=>{try{validateDeckRules(next);onChange(next);setSource(JSON.stringify(next,null,2));setError('');}catch(e){setError(String(e));}};
 const results=evaluateDeckRules(deck,set);
 return <div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="tcgb-settings-pane tcgb-rules-pane" role="dialog" aria-modal="true" aria-label="Deck Rules">
  <div className="tcgb-settings-heading"><div><strong>Deck Rules</strong><small>{deck.name} · {deck.format} · Auto-Save</small></div><button aria-label="Close deck rules" onClick={onClose}><X size={17}/></button></div>
  <div className="tcgb-settings-content tcgb-rules-content">
   <section><h3>Rule Set</h3><p>Rules are attached to this deck. They are checked live, not executed as scripts. The Maybeboard is excluded.</p><label><input type="checkbox" checked={set.useDefaultChecks} onChange={e=>change({...set,useDefaultChecks:e.target.checked})}/> Include built-in advisory checks</label>
   <div className="tcgb-rules-add"><select aria-label="Rule type" value={kind} onChange={e=>setKind(e.target.value as DeckRule['kind'])}>{Object.entries(kinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><button disabled={set.rules.length>=100} onClick={()=>change({...set,rules:[...set.rules,deckRuleTemplate(kind)]})}><Plus size={14}/> Add Rule</button></div>
   {results.map((result,i)=><div className="tcgb-rule-line" key={i}><span><b>{kinds[set.rules[i].kind]}</b><small data-passed={result.passed}>{result.passed?'Pass':'Fail'} · {result.message}</small></span><button aria-label={'Remove rule '+(i+1)} onClick={()=>change({...set,rules:set.rules.filter((_,j)=>j!==i)})}><Trash2 size={14}/></button></div>)}
   {!results.length&&<p>No custom rules yet. Add a rule to begin.</p>}</section>
   <section><h3>Rule Code · JSON v1</h3><p>Edit the declarative rule parameters here. Valid changes save immediately; invalid text never overwrites the last valid rules.</p><textarea aria-label="Deck rule JSON" spellCheck={false} value={source} onChange={e=>{const text=e.target.value;setSource(text);try{const valid=validateDeckRules(JSON.parse(text));onChange(valid);setError('');}catch(err){setError(err instanceof Error?err.message:String(err));}}}/>{error?<p role="alert" className="tcgb-alert">{error} · Last valid rules retained.</p>:<p role="status">Valid rule code · saved with deck</p>}
   <button onClick={()=>{if(window.confirm('Reset custom deck rules?'))change(defaultDeckRules());}}>Reset Rules</button></section>
   <p>These checks assess the configured rules, not official tournament legality. Gameplay enforcement will use a separate rules engine.</p>
  </div>
 </section></div>;
}
