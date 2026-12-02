import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Layers,Play,X} from 'lucide-react';
import {bestCardImage,configFor,type TcgId} from '../lib/tcgCatalog';
import {readDecks,deckQuantity,type SavedDeck} from '../lib/deckWorkspace';
import {savedDecksForGame} from '../lib/deckboxContext';
import {DECKBOX_HOLD_MS,DECKBOX_DRAG_SLOP} from '../lib/deckboxGesture';
import './SavedDeckbox.css';
export function SavedDeckbox({game,onClose,onLoad,onEdit}:{game:TcgId;onClose:()=>void;onLoad:(deck:SavedDeck)=>Promise<void>|void;onEdit:(deck:SavedDeck)=>void}){
 const [decks]=useState(()=>savedDecksForGame(readDecks(),game));
 const [loading,setLoading]=useState<string|null>(null),[error,setError]=useState('');
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();onClose();}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[onClose]);
 const press=useRef<{id:number;x:number;y:number;timer:number}|null>(null);
 const clearPress=()=>{if(press.current){window.clearTimeout(press.current.timer);press.current=null;}};
 const suppressClick=useRef(false);
 useEffect(()=>()=>clearPress(),[]);
 const load=async(deck:SavedDeck)=>{if(loading)return;setLoading(deck.id);setError('');try{await onLoad(deck);onClose();}catch(e){setError(e instanceof Error?e.message:'Unable to load deck.');setLoading(null);}};
 return createPortal(<div className="saved-deckbox-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section className="saved-deckbox" role="dialog" aria-modal="true" aria-label={configFor(game).name+' saved decks'}>
   <div className="saved-deckbox-lid"><div className="saved-deckbox-seal" aria-hidden="true">✧</div><div><h2>Saved Decks</h2><p>{configFor(game).name} · {decks.length} {decks.length===1?'Deck':'Decks'}</p></div><button type="button" aria-label="Close deck box" onClick={onClose}><X size={18}/></button></div>
   <div className="saved-deckbox-hinge" aria-hidden="true"><i/><i/></div>
   <div className="saved-deckbox-well">
    <div className="saved-deckbox-grid">{decks.map(deck=>{
     const cover=deck.entries.find(e=>e.section==='Main'&&e.card.image)?.card.image??deck.entries.find(e=>e.card.image)?.card.image;
     const count=deckQuantity(deck);
     return <button className="saved-deckbox-stack" key={deck.id} type="button" disabled={!!loading} onPointerDown={e=>{if(e.button!==0)return;clearPress();suppressClick.current=false;e.currentTarget.setPointerCapture(e.pointerId);press.current={id:e.pointerId,x:e.clientX,y:e.clientY,timer:window.setTimeout(()=>{suppressClick.current=true;clearPress();onEdit(deck);},DECKBOX_HOLD_MS)};}} onPointerMove={e=>{const p=press.current;if(p&&p.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>DECKBOX_DRAG_SLOP){suppressClick.current=true;clearPress();}}} onPointerUp={clearPress} onPointerCancel={()=>{suppressClick.current=true;clearPress();}} onLostPointerCapture={clearPress} onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if(e.key==='F2'){e.preventDefault();onEdit(deck);}}} onClick={e=>{if(e.detail!==0&&suppressClick.current){suppressClick.current=false;return;}if(deck.entries.some(e=>e.section!=='Maybeboard'&&e.quantity>0))void load(deck);else setError('This Deck Has No Playable Cards. Hold to Edit.');}} aria-label={'Load '+deck.name+' onto table; hold or F2 to edit'} title="Tap to Load · Hold to Edit">
      <span className="saved-deckbox-card">{cover?<img src={bestCardImage(cover)} alt="" loading="lazy" draggable={false}/>:<Layers size={28}/>}</span>
      <span className="saved-deckbox-label"><strong>{deck.name}</strong><small>{count} Cards · {deck.format}</small><span className="saved-deckbox-load"><Play size={11}/>{loading===deck.id?'Loading…':count?'Load Deck':'Edit Empty Deck'}</span></span>
     </button>;
    })}</div>
    {!decks.length&&<div className="saved-deckbox-empty"><Layers size={38}/><strong>No saved decks for this TCG</strong><span>Close the box and hold it to open the Deck Builder.</span></div>}
    {error&&<p role="alert" className="saved-deckbox-error">{error}</p>}
   </div>
   <footer>Tap a Deck to Load · Hold a Deck to Edit</footer>
  </section>
 </div>,document.body);
}
