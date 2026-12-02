import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {Layers,Play,X} from 'lucide-react';
import {bestCardImage,configFor,type TcgId} from '../lib/tcgCatalog';
import {readDecks,deckQuantity,type SavedDeck} from '../lib/deckWorkspace';
import {savedDecksForGame} from '../lib/deckboxContext';
import './SavedDeckbox.css';
export function SavedDeckbox({game,onClose,onLoad}:{game:TcgId;onClose:()=>void;onLoad:(deck:SavedDeck)=>Promise<void>|void}){
 const [decks]=useState(()=>savedDecksForGame(readDecks(),game));
 const [loading,setLoading]=useState<string|null>(null),[error,setError]=useState('');
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();onClose();}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[onClose]);
 const load=async(deck:SavedDeck)=>{if(loading)return;setLoading(deck.id);setError('');try{await onLoad(deck);onClose();}catch(e){setError(e instanceof Error?e.message:'Unable to load deck.');setLoading(null);}};
 return createPortal(<div className="saved-deckbox-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section className="saved-deckbox" role="dialog" aria-modal="true" aria-label={configFor(game).name+' saved decks'}>
   <div className="saved-deckbox-lid"><div className="saved-deckbox-seal" aria-hidden="true">✧</div><div><h2>Saved Decks</h2><p>{configFor(game).name} · {decks.length} {decks.length===1?'Deck':'Decks'}</p></div><button type="button" aria-label="Close deck box" onClick={onClose}><X size={18}/></button></div>
   <div className="saved-deckbox-hinge" aria-hidden="true"><i/><i/></div>
   <div className="saved-deckbox-well">
    <div className="saved-deckbox-grid">{decks.map(deck=>{
     const cover=deck.entries.find(e=>e.section==='Main'&&e.card.image)?.card.image??deck.entries.find(e=>e.card.image)?.card.image;
     const count=deckQuantity(deck);
     return <button className="saved-deckbox-stack" key={deck.id} type="button" disabled={!!loading||!count} onClick={()=>void load(deck)} aria-label={'Load '+deck.name+' onto table'}>
      <span className="saved-deckbox-card">{cover?<img src={bestCardImage(cover)} alt="" loading="lazy" draggable={false}/>:<Layers size={28}/>}</span>
      <span className="saved-deckbox-label"><strong>{deck.name}</strong><small>{count} Cards · {deck.format}</small><span className="saved-deckbox-load"><Play size={11}/>{loading===deck.id?'Loading…':count?'Load Deck':'Empty Deck'}</span></span>
     </button>;
    })}</div>
    {!decks.length&&<div className="saved-deckbox-empty"><Layers size={38}/><strong>No saved decks for this TCG</strong><span>Close the box and hold it to open the Deck Builder.</span></div>}
    {error&&<p role="alert" className="saved-deckbox-error">{error}</p>}
   </div>
   <footer>Hold the tabletop deck box to open the Deck Builder</footer>
  </section>
 </div>,document.body);
}
