import {useDeferredValue,useEffect,useMemo,useRef,useState,type ChangeEvent} from 'react';
import {BarChart3,Check,Download,FileInput,Layers,Plus,RefreshCw,ChevronDown,Settings2,Trash2,Upload,X} from 'lucide-react';
import {bestCardImage,configFor,detailCard,loadTcgCatalog,TCGS,type CatalogCard,type CatalogUpdate,type TcgId} from '../lib/tcgCatalog';
import {changeDeckEntry,deckChecks,deckQuantity,deckStats,newDeck,patchDeckEntry,readDecks,saveDecks,toTextDeck,type SavedDeck} from '../lib/deckWorkspace';
import {parseDeckImport,detectDeckGame,matchDeckImport,type ImportData,type ImportMatch,type Detection} from '../lib/universalDeckImport';
import {DeckBrowseControls,makeFilterGroups} from './DeckBrowseControls';
import {DeckTagSearch} from './DeckTagSearch';
import {rememberDeckboxGame} from '../lib/deckboxContext';
import './DeckBuilderSearch.css';
import './LorcanaDeckStudio.css';
import {useIlluminaryField} from '../lib/useIlluminaryField';
import {LORCANA_INKS,STUDIO_THEMES,STUDIO_THEME_KEY,normalizeStudioTheme,studioThemeStyle,type StudioTheme} from '../lib/lorcanaStudioTheme';
import {DeckSplitHandle} from './DeckSplitHandle';
import {DeckCardTile,CardArtworkZoom,type CardZoomRequest} from './DeckCardTile';
import type {CardInspectMode} from '../lib/cardInspectMode';
import {deckSplitColumns} from '../lib/deckSplit';
import {InkIcon,RarityIcon} from './LorcanaIcons';
import {matchesCardFilters,sortCards,toggleFilter,type CardFilters,type FilterKey} from '../lib/cardFilters';
type Props={onClose:()=>void;onLoadOnTable:(deck:SavedDeck)=>void;initialGame?:TcgId;initialDeckId?:string;
 snapMerged:boolean;onSnapMerged:(value:boolean)=>void;
 mergeHoverMs:number;onMergeHoverMs:(value:number)=>void;};

function download(name:string,content:string,type='text/plain'){
 const uri=URL.createObjectURL(new Blob([content],{type}));
 const link=document.createElement('a');link.href=uri;link.download=name;link.click();
 window.setTimeout(()=>URL.revokeObjectURL(uri),1000);
}
export default function TcgDeckBuilder({onClose,onLoadOnTable,initialGame=TCGS[0].id,initialDeckId,
 snapMerged,onSnapMerged,mergeHoverMs,onMergeHoverMs}:Props){
 const [decks,setDecks]=useState<SavedDeck[]>(readDecks);
 const [activeId,setActiveId]=useState(()=>{
  if(initialDeckId)return initialDeckId;
  try{return localStorage.getItem('seneternal.deck-active.v1')||'';}catch{return '';}
 });
 // Start on the first selectable TCG (Disney Lorcana) instead of the
 // previous Pokémon preference. A specific initialGame prop still overrides.
 const [game,setGame]=useState<TcgId>(initialGame);
 useEffect(()=>rememberDeckboxGame(game),[game]);
 const [cards,setCards]=useState<CatalogCard[]>([]);
 const [loading,setLoading]=useState(false);
 const [status,setStatus]=useState('Ready');
 const [error,setError]=useState('');
 const [query,setQuery]=useState(''),search=useDeferredValue(query);
 const [filters,setFilters]=useState<CardFilters>({});
 const [sort,setSort]=useState('color'),[descending,setDescending]=useState(false);
 const [layout,setLayout]=useState<'grid'|'list'>('grid');
 const [ownedOnly,setOwnedOnly]=useState(false);
 const [section,setSection]=useState('Main'),[page,setPage]=useState(1);
 const [chosen,setChosen]=useState<CatalogCard|null>(null);
 const [cardZoom,setCardZoom]=useState<CardZoomRequest|null>(null);
 const [view,setView]=useState<'cards'|'stats'|'import'|'export'>('cards');
 const [deckShare,setDeckShare]=useState(0);
 useEffect(()=>{if(initialDeckId)setDeckShare(.5);},[initialDeckId]);
 const txtUpload=useRef<HTMLInputElement>(null),jsonUpload=useRef<HTMLInputElement>(null);
 const splitRef=useRef<HTMLDivElement>(null);
 const builderRef=useRef<HTMLElement>(null);
 useEffect(()=>{const preload=new Image();preload.src=import.meta.env.BASE_URL+'card-water-v3.png';},[]);

 const [showFilters,setShowFilters]=useState(false);
 const [settingsOpen,setSettingsOpen]=useState(false);
 const [studioTheme,setStudioTheme]=useState<StudioTheme>(()=>{try{return normalizeStudioTheme(localStorage.getItem(STUDIO_THEME_KEY));}catch{return 'spectrum';}});
 useIlluminaryField(builderRef,game==='lorcana'&&studioTheme==='spectrum');
 useEffect(()=>{try{localStorage.setItem(STUDIO_THEME_KEY,studioTheme);}catch{/* ephemeral */}},[studioTheme]);
 useEffect(()=>{
  if((!settingsOpen&&!chosen)||cardZoom||showFilters)return;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();if(settingsOpen)setSettingsOpen(false);else setChosen(null);}};
  document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
 },[settingsOpen,chosen,cardZoom,showFilters]);
 const [showImages,setShowImages]=useState(()=>{
  try{return localStorage.getItem('seneternal.tcg.images.v1')!=='off';}catch{return true;}
 });
 const [riotEndpoint,setRiotEndpoint]=useState(()=>{
  try{return localStorage.getItem('seneternal.tcg.riftbound.endpoint.v1')||'';}catch{return '';}
 });
 const [compact,setCompact]=useState(()=>{
  try{return localStorage.getItem('seneternal.tcg.compact.v1')!=='off';}catch{return true;}
 });
 const [importText,setImportText]=useState('');
 const [cardsPerRow,setCardsPerRow]=useState(3);
 const [inspectMode,setInspectMode]=useState<CardInspectMode>('hover');
 const [importChoice,setImportChoice]=useState<TcgId|'auto'>('auto');
 const [importPending,setImportPending]=useState<{parsed:ImportData;game:TcgId;detection:Detection}|null>(null);
 const [importResolved,setImportResolved]=useState<ImportMatch|null>(null);
 const [importStatus,setImportStatus]=useState('');
 const [importRunning,setImportRunning]=useState(false);
 const [notice,setNotice]=useState(''),[refresh,setRefresh]=useState(0);
 const controller=useRef<AbortController|null>(null);
 const importAbort=useRef<AbortController|null>(null);
 const forceReload=useRef(false);
 const config=configFor(game);
 const active=decks.find(d=>d.id===activeId&&d.game===game);
 const message=(msg:string)=>{setNotice(msg);window.setTimeout(()=>setNotice(s=>s===msg?'':s),4000);};
 const edit=(fn:(deck:SavedDeck)=>SavedDeck)=>setDecks(old=>old.map(d=>d.id===activeId?fn(d):d));
 const create=(id:TcgId)=>{
  const entry=newDeck(id);setDecks(old=>[entry,...old]);setActiveId(entry.id);setSection('Main');
 };
 useEffect(()=>{saveDecks(decks);},[decks]);
 useEffect(()=>{try{localStorage.setItem('seneternal.tcg.riftbound.endpoint.v1',riotEndpoint);}catch{/* ephemeral */}},[riotEndpoint]);
 useEffect(()=>{try{localStorage.setItem('seneternal.tcg.images.v1',showImages?'on':'off');}catch{/* ephemeral */}},[showImages]);
 useEffect(()=>{try{localStorage.setItem('seneternal.tcg.compact.v1',compact?'on':'off');}catch{/* ephemeral */}},[compact]);
 useEffect(()=>{try{localStorage.setItem('seneternal.deck-active.v1',activeId);}catch{/* ephemeral */}},[activeId]);
 useEffect(()=>{
  if(active)return;
  const existing=decks.find(d=>d.game===game);
  if(existing){setActiveId(existing.id);return;}
  create(game);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[game,activeId,active?.id]);
 useEffect(()=>{
  const abort=new AbortController();controller.current?.abort();controller.current=abort;
  setCards([]);setChosen(null);setStatus('Connecting to '+config.provider+'…');setError('');setLoading(true);
  const shouldForce=forceReload.current;
  forceReload.current=false;
  void loadTcgCatalog(game,abort.signal,(update:CatalogUpdate)=>{
   if(abort.signal.aborted)return;
   setStatus(update.label);
   if(update.partial)setCards(update.partial);
  },shouldForce).then(all=>{
   if(abort.signal.aborted)return;
   setCards(all);setStatus(all.length.toLocaleString()+' indexed cards');
  }).catch((e:unknown)=>{
   if(abort.signal.aborted)return;
   const failure=e instanceof Error?e.message:String(e);
   setError(failure);
   setStatus(failure.startsWith('One Piece partial catalogue:')?
    'One Piece · incomplete catalogue':'Catalogue unavailable');
  }).finally(()=>{if(!abort.signal.aborted)setLoading(false);});
  return()=>abort.abort();
 },[game,config.provider,refresh]);
 const groups=useMemo(()=>makeFilterGroups(cards,game),[cards,game]);
 const ownedIds=useMemo(()=>new Set(decks.filter(d=>d.game===game).flatMap(d=>d.entries.filter(e=>e.owned>0).map(e=>e.card.id))),[decks,game]);
 const matches=useMemo(()=>{
  const fragments=search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return sortCards(cards.filter(c=>{
   if(!matchesCardFilters(c,filters)||ownedOnly&&!ownedIds.has(c.id))return false;
   const hay=(c.name+' '+c.number+' '+c.set+' '+c.type+' '+c.text+' '+Object.values(c.attributes).join(' ')).toLowerCase();
   return fragments.every(f=>hay.includes(f));
  }),sort,descending);
 },[cards,search,filters,ownedOnly,ownedIds,sort,descending]);
 useEffect(()=>setPage(1),[search,filters,ownedOnly,sort,descending,game]);
 const missingMetadata=game==='lorcana'&&cards.length>0&&!cards.some(c=>c.attributes.Franchise);
 const entries=useMemo(()=>active?.entries.filter(e=>e.section===section)
  .sort((a,b)=>a.card.name.localeCompare(b.card.name))||[],[active,section]);
 const stats=useMemo(()=>active?deckStats(active):null,[active]);
 const warnings=useMemo(()=>active?deckChecks(active):[],[active]);
 const PAGE=80,pages=Math.max(1,Math.ceil(matches.length/PAGE));
 const add=(card:CatalogCard,step=1,to=section)=>{
  edit(d=>changeDeckEntry(d,card,to,step));
 };
 const chooseCard=(c:CatalogCard)=>{
  setChosen(c);
  if(c.game==='pokemon'&&!c.type){
   const abort=new AbortController();
   void detailCard(c.game,c.id,abort.signal).then(full=>{
    if(full)setChosen(old=>old?.id===c.id?{...old,...full}:old);
   }).catch(()=>{});
  }
 };
 const pickGame=(id:TcgId)=>{
  forceReload.current=false;
  setGame(id);setActiveId(decks.find(d=>d.game===id)?.id||'');
  setSection('Main');setQuery('');setFilters({});setOwnedOnly(false);setSort(id==='lorcana'?'color':'name');setPage(1);
 };
 const exportDeck=(extension:'txt'|'json')=>{
  if(!active)return;
  const basename=active.name.replace(/[^a-z0-9 _-]/gi,'_')||'Seneternal deck';
  download(basename+'.'+extension,extension==='txt'?toTextDeck(active):JSON.stringify(active,null,2),
   extension==='json'?'application/json':'text/plain');
 };

 const startImport=async(text:string,source:string)=>{
  importAbort.current?.abort();
  const cancel=new AbortController();importAbort.current=cancel;
  setImportPending(null);setImportResolved(null);setImportRunning(true);
  setImportStatus('Reading deck format and identifying the TCG…');
  try{
   if(source.toLowerCase().endsWith('.json')||text.trim().startsWith('{')){
    try{
     const raw=JSON.parse(text) as SavedDeck;
     if(TCGS.some(t=>t.id===raw.game)&&Array.isArray(raw.entries)&&
       raw.entries.every(e=>e?.card?.game===raw.game&&e.card.id&&e.quantity>0)){
      // Native Seneternal exports contain all card metadata, so restore them
      // with full fidelity even if the provider API is temporarily offline.
      const copy:SavedDeck={...newDeck(raw.game),name:String(raw.name||'Imported deck').slice(0,90),
       format:String(raw.format||configFor(raw.game).formats[0]),
       description:String(raw.description||'').slice(0,1000),
       entries:raw.entries.slice(0,1000).map(e=>({...e,quantity:Math.min(99,e.quantity)}))};
      setDecks(d=>[copy,...d]);pickGame(copy.game);setActiveId(copy.id);
      setImportStatus('Native Seneternal deck restored · '+copy.entries.length+' entries');
      message('Restored '+configFor(copy.game).name+' deck with all card details');
      return;
     }
    }catch{/* Use the cross-platform importer for other JSON exports. */}
   }
   const parsed=parseDeckImport(text,source);
   if(!parsed.rows.length){
    setImportStatus(parsed.ignored.join(' · ')||'No card entries found in this decklist.');return;
   }
   const recognition:Detection=importChoice==='auto'
     ?await detectDeckGame(parsed,{[game]:cards},cancel.signal)
     :{game:importChoice,confidence:'certain',reason:'TCG selected by you'};
   if(cancel.signal.aborted)return;
   if(!recognition.game){
    setImportStatus(recognition.reason+' Choose a TCG below and retry.');return;
   }
   const target=recognition.game;
   setImportPending({parsed,game:target,detection:recognition});
   setImportStatus('Detected '+configFor(target).name+' · '+recognition.reason+
     '. Matching '+parsed.rows.length+' entries against the card catalogue…');
   // Switching the game loads that provider's full catalogue. Do not
   // import into the previously selected game by accident.
   if(target!==game)pickGame(target);
  }catch(e){
   if(!cancel.signal.aborted)setImportStatus(e instanceof Error?e.message:String(e));
  }finally{
   if(!cancel.signal.aborted)setImportRunning(false);
  }
 };
 useEffect(()=>{
  if(!importPending||importPending.game!==game||loading)return;
  if(!cards.length||cards[0].game!==game){
   if(error)setImportStatus('Could not load '+config.name+': '+error+
     '. Refresh its catalogue, then retry the import.');
   return;
  }
  const resolved=matchDeckImport(importPending.parsed,cards,game);
  setImportResolved(resolved);
  setImportStatus(config.name+' identified · '+resolved.matched.length+
    ' matched lines · '+resolved.missing.length+' need review.');
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[importPending,game,cards,loading,error]);
 const commitImport=()=>{
  if(!importPending||!importResolved?.matched.length)return;
  const {parsed,game:target}=importPending;
  const fresh=newDeck(target);
  fresh.name=(parsed.name||'Imported '+configFor(target).name+' deck').slice(0,90);
  if(configFor(target).formats.some(f=>f.toLowerCase()===parsed.format.toLowerCase()))
   fresh.format=parsed.format;
  const finished=importResolved.matched.reduce((deck,{row,card,section})=>
   changeDeckEntry(deck,card,section,row.quantity),fresh);
  setDecks(prev=>[finished,...prev]);pickGame(target);setActiveId(finished.id);
  setImportStatus('Saved new '+configFor(target).name+' deck · '+
   importResolved.matched.length+' card lines');
  setDeckShare(1);
  message('Imported deck · '+importResolved.matched.length+' matched, '+
   importResolved.missing.length+' unmatched');
  setImportPending(null);setImportResolved(null);setView('cards');
 };
 const importFile=async(event:ChangeEvent<HTMLInputElement>)=>{
  const file=event.target.files?.[0];event.target.value='';if(!file)return;
  try{
   if(file.size>3_000_000)throw Error('Deck file is too large (3 MB limit).');
   // Binary MTGO .dek exports may be zipped; we never guess at them.
   const content=await file.text();
   if(content.includes('\uFFFD')&&file.name.toLowerCase().endsWith('.dek'))
    throw Error('Binary .dek cannot be read directly; export a text/CSV/XML decklist.');
   setImportText(content);
   await startImport(content,file.name);
  }catch(e){setImportStatus(e instanceof Error?e.message:String(e));}
 };
 return <div className="tcg-builder-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
 <section ref={builderRef} className="tcg-builder" data-game={game} data-studio-theme={game==='lorcana'?studioTheme:undefined} style={game==='lorcana'?studioThemeStyle(studioTheme) as React.CSSProperties:undefined} role="dialog" aria-modal="true" aria-label="Universal TCG deck builder">

  <header className="tcgb-header">
   <div className="tcgb-brand"><div className="tcgb-icon">{game==='lorcana'?<svg viewBox="0 0 32 32" width="23" height="23" fill="none" aria-hidden="true"><path d="M16 2 19 12 30 16 19 20 16 30 12 20 2 16 12 12Z" stroke="currentColor" strokeWidth="1.1"/><path d="M16 7Q20 13 24 16Q20 19 16 25Q12 19 8 16Q12 13 16 7Z" stroke="currentColor" strokeWidth=".75"/><circle cx="16" cy="16" r="3" fill="currentColor"/></svg>:<Settings2 size={18}/>}</div><div><b>Deck Builder</b><small>{game==='lorcana'?'Illumine · Collect · Create':'Universal deck builder'}</small></div></div>
   <div className="tcgb-pickers">
    <label className="tcgb-game-picker">TCG<span className="tcgb-game-select"><select aria-label="Select trading card game" value={game} onChange={e=>pickGame(e.target.value as TcgId)}>
     {TCGS.map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select><span className="tcgb-game-count" title={matches.length.toLocaleString()+' matching cards'} aria-live="polite">{matches.length.toLocaleString()} Cards{loading?' · …':''}</span><ChevronDown size={12} className="tcgb-game-chevron" aria-hidden="true"/></span></label>
    <label>Deck<select aria-label="Select saved deck" value={activeId} onChange={e=>setActiveId(e.target.value)}>
     {decks.filter(d=>d.game===game).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
    <button title="Create new deck" aria-label="Create new deck" onClick={()=>create(game)}><Plus size={18}/></button>
   </div>
   <button className={settingsOpen?'is-active':''} title="TCG and deck builder settings"
    onClick={()=>{setShowFilters(false);setChosen(null);setSettingsOpen(v=>!v);}} aria-expanded={settingsOpen} aria-label="Open TCG settings"><Settings2 size={16}/><span>Settings</span></button>
   <button title="Close" aria-label="Close TCG settings" onClick={onClose}><X size={19}/></button>
  </header>
  <div ref={splitRef} className="tcgb-main tcgb-split" data-deck-share={deckShare===0?'closed':deckShare===1?'full':'split'} style={{gridTemplateColumns:deckSplitColumns(deckShare)}}>
   <section className="tcgb-library" aria-hidden={deckShare===1?true:undefined}>
    <div className="tcgb-searchrow">
     <DeckTagSearch query={query} setQuery={setQuery} groups={groups} filters={filters} toggle={(key,value)=>setFilters(old=>toggleFilter(old,key,value))} clear={()=>{setQuery('');setFilters({});setOwnedOnly(false);}}/>
     <button disabled={loading} onClick={()=>{forceReload.current=true;setRefresh(v=>v+1);}} title="Refresh the complete card catalogue"><RefreshCw size={17}/></button>
    </div>
    <DeckBrowseControls inspectMode={inspectMode} setInspectMode={setInspectMode} panelRoot={builderRef} groups={groups} game={game} filters={filters} toggle={(key:FilterKey,value)=>setFilters(old=>toggleFilter(old,key,value))} reset={()=>{setFilters({});setOwnedOnly(false);}} ownedOnly={ownedOnly} setOwnedOnly={setOwnedOnly} showFilters={showFilters} setShowFilters={setShowFilters} count={matches.length} loading={loading} cardsPerRow={cardsPerRow} setCardsPerRow={setCardsPerRow} layout={layout} setLayout={setLayout} sort={sort} setSort={setSort} descending={descending} setDescending={setDescending} missingMetadata={missingMetadata}/>
    {error&&cards.length>0&&<div className="tcgb-provider-warning" role="alert">
     <span>{error}</span>
     <button disabled={loading} onClick={()=>{forceReload.current=true;setRefresh(v=>v+1);}}>
      Retry incomplete categories</button>
    </div>}
    <div className={'tcgb-results tcgb-card-gallery'+(compact?' dense':'')+(layout==='list'?' tcgb-list-layout':'')} style={{'--cards-per-row':cardsPerRow} as React.CSSProperties}>
     {matches.slice((page-1)*PAGE,page*PAGE).map(c=><DeckCardTile key={c.id} card={c} showImages={showImages} inspectMode={inspectMode}
      quantity={active?.entries.filter(e=>e.card.id===c.id&&e.section===section).reduce((n,e)=>n+e.quantity,0)??0}
      onQuantity={step=>add(c,step)} onDetails={()=>chooseCard(c)} onZoom={setCardZoom}/>)}
     {!matches.length&&<div className="tcgb-empty">
      {loading?'Loading card catalogue…':game==='riftbound'&&error?
       <p>Official Riftbound cards require a Riot-approved application. <a href={config.url} target="_blank" rel="noreferrer">Request Riot approval</a>, then configure the authorized catalog in TCG Settings. No public key or unofficial mirror is used.</p>
       :error||'No cards match your filters.'}
     </div>}
    </div>
    <footer className="tcgb-pagination"><span>{status}</span><nav>
     <button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>‹</button><small>{page} / {pages}</small>
     <button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>›</button>
    </nav></footer>
   </section>
   <DeckSplitHandle share={deckShare} onChange={setDeckShare} container={splitRef}/>
   <aside className="tcgb-deck" aria-hidden={deckShare===0?true:undefined}>
    <div className="tcgb-deckhead"><div className="tcgb-deckmeta tcgb-compact-meta">
     <label className="tcgb-deck-name">Deck Name<input maxLength={90} value={active?.name||''} onChange={e=>edit(d=>({...d,name:e.target.value,updated:Date.now()}))}/></label>
     <label className="tcgb-deck-section">Section<select aria-label="Deck Section" value={section} onChange={e=>setSection(e.target.value)}>{config.sections.map(s=><option value={s} key={s}>{s==='Sideboard'?'Side':s==='Maybeboard'?'Maybe':s} · {active?deckQuantity(active,s):0}</option>)}</select></label>
     <label className="tcgb-deck-format">Format<select value={active?.format||config.formats[0]} onChange={e=>edit(d=>({...d,format:e.target.value,updated:Date.now()}))}>
      {config.formats.map(f=><option key={f}>{f}</option>)}</select></label>
    </div>
    <div className="tcgb-numbers tcgb-compact-numbers">
     <span>{active?deckQuantity(active):0} Cards</span><span>{stats?.unique||0} Uniques</span><span>{stats?.unknownPrices?'Price From </span>
     <span className={warnings.some(w=>w.severity==='warning')?'tcgb-alert':''}>{warnings.length} Notices</span>
    </div></div>
    <div className="tcgb-deckbody">
     {view==='cards'&&<div className="tcgb-card-gallery tcgb-owned-gallery" style={{'--cards-per-row':cardsPerRow} as React.CSSProperties}>
      {entries.map(e=><DeckCardTile key={e.card.id+e.section} card={e.card} showImages={showImages} inspectMode={inspectMode}
       quantity={e.quantity} onQuantity={step=>add(e.card,step,e.section)} onDetails={()=>chooseCard(e.card)} onZoom={setCardZoom}/>)}
      {!entries.length&&<div className="tcgb-empty">Choose cards from the left and press + to add them to {section}.</div>}
     </div>}
     {view==='stats'&&stats&&<div className="tcgb-statistics">
      <div className="tcgb-statline"><span>Total</span><b>{stats.total}</b><span>Unique</span><b>{stats.unique}</b></div>
      <h4>Cost Curve</h4><div className="tcgb-bars">{stats.costBuckets.map(b=><div key={b.label} title={b.label+': '+b.value}>
       <div style={{height:Math.max(2,100*b.value/Math.max(1,...stats.costBuckets.map(v=>v.value)))+'%'}}/><small>{b.label}</small></div>)}</div>
      <h4>Colors</h4><div className="tcgb-stats-list">{stats.colors.map(([name,count])=><div key={name}><span className="tcgb-result-meta">{game==='lorcana'&&<InkIcon ink={name} size={13}/>}{name}</span><b>{count}</b></div>)}</div>
      <h4>Types</h4><div className="tcgb-stats-list">{stats.types.map(([name,count])=><div key={name}>{name}<b>{count}</b></div>)}</div>
      <h4>Deck Checks</h4>{warnings.length?warnings.map((w,i)=><p className="tcgb-warning" key={i}>{w.message}</p>):
       <p className="tcgb-help">No structural warnings. Check the latest official format rules before competitive play.</p>}
      <label>Notes<textarea rows={3} value={active?.description||''} onChange={e=>edit(d=>({...d,description:e.target.value,updated:Date.now()}))}/></label>
     </div>}
     {(view==='import'||view==='export')&&<div className="tcgb-import">
      <div className="tcgb-format-transfers">{(['txt','json'] as const).map(extension=><div className="tcgb-transfer-row" key={extension}>
       <strong>{extension.toUpperCase()}</strong><button type="button" title={'Import '+extension.toUpperCase()} aria-label={'Import '+extension.toUpperCase()} onClick={()=>{setView('import');(extension==='txt'?txtUpload:jsonUpload).current?.click();}}><Upload size={15}/></button>
       <button type="button" title={'Export '+extension.toUpperCase()} aria-label={'Export '+extension.toUpperCase()} disabled={!active} onClick={()=>exportDeck(extension)}><Download size={15}/></button>
      </div>)}</div>
      {view==='import'&&<>
      <p className="tcgb-help">Auto-detects the TCG from card names, set identifiers, or the file format. Paste card lists, or upload TXT, CSV, JSON, YDK, DEC, DCK, XML, COD and Markdown deck exports.</p>
      <textarea rows={9} value={importText} aria-label="Universal decklist input"
       onChange={e=>{setImportText(e.target.value);setImportPending(null);setImportResolved(null);setImportStatus('');}}
       placeholder={'4 Mother Gothel - Selfish Manipulator\n4 The Queen\'s Castle - Mirror Chamber\n2 Jafar - Striking Illusionist'}/>
      <label>Identify Game<select aria-label="Deck import game detection" value={importChoice}
       onChange={e=>setImportChoice(e.target.value as TcgId|'auto')}>
       <option value="auto">Auto-Detect TCG</option>
       {TCGS.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <div className="tcgb-import-actions">
       <button onClick={()=>void startImport(importText,'Pasted decklist')}
        disabled={importRunning||!importText.trim()}>
        <FileInput size={14}/>{importRunning?'Identifying…':'Detect & Preview'}</button>
       <label className="tcgb-file"><Upload size={14}/> Upload Deck File
        <input type="file" accept=".txt,.csv,.json,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck"
         onChange={event=>void importFile(event)}/></label>
      </div>
      {importStatus&&<p className="tcgb-import-status" role="status">{importStatus}</p>}
      {importPending&&<div className="tcgb-import-preview">
       <strong>{configFor(importPending.game).name}</strong>
       <small>{importPending.detection.confidence} detection · {importPending.parsed.rows.length} lines</small>
       {importResolved&&<>
        <div className="tcgb-import-counts">
         <span>{importResolved.matched.length} matched</span>
         <span>{importResolved.missing.length} unmatched</span>
        </div>
        {importResolved.missing.length>0&&<div className="tcgb-missing">
         <b>Needs review — these cards will NOT be silently replaced:</b>
         {importResolved.missing.slice(0,60).map((row,i)=><small key={i}>{row.raw}</small>)}
        </div>}
        {importPending.parsed.ignored.length>0&&<div className="tcgb-missing">
         <b>Unrecognized lines:</b>
         {importPending.parsed.ignored.slice(0,20).map((row,i)=><small key={i}>{row}</small>)}
        </div>}
        <button className="tcgb-load" disabled={!importResolved.matched.length}
         onClick={commitImport}>Create New Deck With {importResolved.matched.length} Matched Lines</button>
       </>}
      </div>}
      <p className="tcgb-help">Imports never overwrite existing decks. If a provider or format cannot be recognized, choose a TCG manually. Private deck URLs and proprietary binary formats require an export file.</p>
     </>}
     </div>}
    </div>
    <input ref={txtUpload} hidden type="file" accept=".txt,.csv,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck" onChange={event=>void importFile(event)}/>
    <input ref={jsonUpload} hidden type="file" accept=".json,application/json" onChange={event=>void importFile(event)}/>
    <footer className="tcgb-actions tcgb-compact-actions">
     <button type="button" onClick={()=>setView(v=>v==='cards'?'stats':'cards')} title={view==='cards'?'Show Stats':'Show Cards'}>{view==='cards'?<BarChart3 size={14}/>:<Layers size={14}/>} {view==='cards'?'Stats':'Cards'}</button>
     <button type="button" className={view==='import'?'is-active':''} onClick={()=>setView(v=>v==='import'?'cards':'import')}><Upload size={14}/> Import</button>
     <button type="button" className={view==='export'?'is-active':''} onClick={()=>setView(v=>v==='export'?'cards':'export')}><Download size={14}/> Export</button>
     <button type="button" className="tcgb-delete" title="Delete Deck" aria-label="Delete Deck" onClick={()=>{
      if(active&&window.confirm('Delete deck '+active.name+'?')){setDecks(ds=>ds.filter(d=>d.id!==active.id));setActiveId('');}
     }}><Trash2 size={14}/> Trash</button></footer>
   </aside>
  </div>
  <footer className="tcgb-footnote"><span><a href={config.url} target="_blank" rel="noreferrer">{config.provider}</a> · {game==='riftbound'?'Riot authorization required':'Locally cached · 24h'} · Unofficial catalogue viewer</span>
   {notice&&<span role="status"><Check size={13}/>{notice}</span>}</footer>
  {settingsOpen&&<div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setSettingsOpen(false);}}><div className="tcgb-settings-pane" role="dialog" aria-modal="true" aria-label="TCG settings">
   <div className="tcgb-settings-heading"><div><strong>TCG & Deck Builder Settings</strong>
    <small>Table interactions · card browser · catalogue</small></div>
    <button onClick={()=>setSettingsOpen(false)} aria-label="Return to deck builder"><X size={17}/></button></div>
   <div className="tcgb-settings-content">
    {game==='lorcana'&&<section className="tcgb-studio-themes"><h3>Lorcana Theme</h3>
     <p>Six enchanted inks, high-resolution metallic finishes, and gold detailing. Changes apply instantly.</p>
     <div className="tcgb-theme-options" role="group" aria-label="Lorcana color theme">
      {(Object.keys(STUDIO_THEMES) as StudioTheme[]).map(id=>{const palette=STUDIO_THEMES[id];return <button type="button" key={id} className="tcgb-theme-option" aria-pressed={studioTheme===id} onClick={()=>setStudioTheme(id)}>
       <span className="tcgb-theme-swatch" aria-hidden="true">{palette.swatches.map(ink=><span key={ink} style={{backgroundColor:LORCANA_INKS[ink]}}/>)}</span>
       <span className="tcgb-theme-copy"><b>{palette.name}</b><small>{palette.description}</small></span>{studioTheme===id&&<Check size={14} aria-hidden="true"/>}
      </button>;})}
     </div>
    </section>}
    <section><h3>Table Interactions</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={snapMerged}
      onChange={e=>onSnapMerged(e.target.checked)}/>
      <span><b>Snap While Merged</b><small>Use the 13 horizontal card positions even when play zones are merged.</small></span></label>
     <p><strong>Card selection hold: 250 ms (fixed)</strong> — keep the pointer still to select; tap further cards once. Drag past the 13 px resistance to move your selection, or hold a selected card to open the wheel.</p>
     <label>Merge Hover Delay <strong>{mergeHoverMs} ms</strong>
      <input type="range" min="0" max="3000" step="100" value={mergeHoverMs}
       onChange={e=>onMergeHoverMs(Number(e.target.value))}/></label>
    </section>
    <section><h3>Card Browser</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={showImages}
      onChange={e=>setShowImages(e.target.checked)}/>
      <span><b>Show Card Artwork</b><small>Load image thumbnails lazily for visible catalogue cards.</small></span></label>
     <label className="tcgb-toggle"><input type="checkbox" checked={compact}
      onChange={e=>setCompact(e.target.checked)}/>
      <span><b>Dense Results</b><small>Fit more cards onscreen with smaller rows.</small></span></label>
     <div className="tcgb-setting-actions">
      <button onClick={()=>{
       try{localStorage.setItem('seneternal.tcg.preferred.v1',game);}catch{/* ephemeral */}
       message(config.name+' set as preferred TCG');
      }}>Save {config.name} as default</button>
      <button disabled={loading} onClick={()=>{forceReload.current=true;setSettingsOpen(false);setRefresh(v=>v+1);}}>Refresh {config.provider} catalogue</button>
     </div>
    </section>
    <section><h3>Decks & Providers</h3>
     <p>Decks autosave in this browser. Export JSON to preserve full card and section data, or TXT for portable card counts and names.</p>
     <p>Card filters and sections adapt to each TCG. Structural checks are advisory; format rules and banned lists can change.</p>
     <p>Riftbound uses only officially authorized Riot content. An approved application and a secure server-side catalogue endpoint are required; API keys must not be embedded in this website.</p>
     <label>Approved Riot catalogue endpoint (URL only)
      <input value={riotEndpoint} placeholder="https://your-relay.example/api/tcg/riftbound/catalog"
       onChange={e=>setRiotEndpoint(e.target.value)} aria-label="Authorized Riftbound catalogue URL"/></label>
     <button disabled={loading} onClick={()=>{
      try{
       if(riotEndpoint.trim()){
        const endpoint=new URL(riotEndpoint.trim());
        if(endpoint.protocol!=='https:'&&endpoint.hostname!=='localhost')throw Error('HTTPS required');
        localStorage.setItem('seneternal.tcg.riftbound.endpoint.v1',endpoint.href);
       }else localStorage.removeItem('seneternal.tcg.riftbound.endpoint.v1');
       message('Riot endpoint saved (no secret stored)');
       if(game==='riftbound'){setSettingsOpen(false);forceReload.current=true;setRefresh(v=>v+1);}
      }catch(e){message(e instanceof Error?e.message:'Invalid endpoint URL');}
     }}>Apply Riot endpoint</button>
     <a target="_blank" rel="noreferrer" href={config.url}>View {config.provider} API documentation ↗</a>
    </section>
   </div>
  </div></div>}
  {cardZoom&&<CardArtworkZoom request={cardZoom} onClose={()=>setCardZoom(null)}/>}
  {chosen&&!settingsOpen&&<div className="tcgb-preview-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setChosen(null);}}>
   <aside className="tcgb-preview"><header><b>{chosen.name}</b><button onClick={()=>setChosen(null)} aria-label="Close details"><X size={17}/></button></header>
    <div className="tcgb-preview-content">
     {showImages&&chosen.image&&<img src={bestCardImage(chosen.image)} loading="lazy" alt={chosen.name}
       onError={e=>{const el=e.currentTarget;if(el.src!==chosen.image)el.src=chosen.image;}}/>}
     <div><small>{chosen.set} · {chosen.number}</small><p className="tcgb-result-meta">{game==='lorcana'&&chosen.colors.map(ink=><InkIcon key={ink} ink={ink} size={14}/>)}{game==='lorcana'&&chosen.rarity&&<RarityIcon rarity={chosen.rarity} size={14}/>}{[chosen.type,chosen.colors.join('/'),chosen.rarity].filter(Boolean).join(' · ')}</p>
      {chosen.cost&&<p>Cost: {chosen.cost}</p>}
      {chosen.text&&<pre>{chosen.text}</pre>}
      {Object.entries(chosen.attributes).filter(([,v])=>v).map(([k,v])=><div className="tcgb-attribute" key={k}><span>{k}</span><b>{v}</b></div>)}
      <button className="tcgb-load" onClick={()=>{add(chosen);setChosen(null);}}><Plus size={16}/> Add to {section}</button>
      {active?.entries.filter(e=>e.card.id===chosen.id).map(e=><div className="tcgb-card-notes" key={e.section}>
       <h4>{e.section} · {e.quantity} copies</h4>
       <label>Owned<input type="number" value={e.owned} min="0" max="999"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{owned:Number(event.target.value)}))}/></label>
       <label>Tags<input value={e.tags.join(', ')} placeholder="Combo, draw, synergy…"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{tags:event.target.value.split(',').map(t=>t.trim()).filter(Boolean)}))}/></label>
       <label>Notes<input value={e.notes} placeholder="Notes"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{notes:event.target.value}))}/></label>
      </div>)}
     </div>
    </div>
   </aside></div>}
 </section></div>;
}
:'Price </span>
     <span className={warnings.some(w=>w.severity==='warning')?'tcgb-alert':''}>{warnings.length} Notices</span>
    </div></div>
    <div className="tcgb-deckbody">
     {view==='cards'&&<div className="tcgb-card-gallery tcgb-owned-gallery" style={{'--cards-per-row':cardsPerRow} as React.CSSProperties}>
      {entries.map(e=><DeckCardTile key={e.card.id+e.section} card={e.card} showImages={showImages} inspectMode={inspectMode}
       quantity={e.quantity} onQuantity={step=>add(e.card,step,e.section)} onDetails={()=>chooseCard(e.card)} onZoom={setCardZoom}/>)}
      {!entries.length&&<div className="tcgb-empty">Choose cards from the left and press + to add them to {section}.</div>}
     </div>}
     {view==='stats'&&stats&&<div className="tcgb-statistics">
      <div className="tcgb-statline"><span>Total</span><b>{stats.total}</b><span>Unique</span><b>{stats.unique}</b></div>
      <h4>Cost Curve</h4><div className="tcgb-bars">{stats.costBuckets.map(b=><div key={b.label} title={b.label+': '+b.value}>
       <div style={{height:Math.max(2,100*b.value/Math.max(1,...stats.costBuckets.map(v=>v.value)))+'%'}}/><small>{b.label}</small></div>)}</div>
      <h4>Colors</h4><div className="tcgb-stats-list">{stats.colors.map(([name,count])=><div key={name}><span className="tcgb-result-meta">{game==='lorcana'&&<InkIcon ink={name} size={13}/>}{name}</span><b>{count}</b></div>)}</div>
      <h4>Types</h4><div className="tcgb-stats-list">{stats.types.map(([name,count])=><div key={name}>{name}<b>{count}</b></div>)}</div>
      <h4>Deck Checks</h4>{warnings.length?warnings.map((w,i)=><p className="tcgb-warning" key={i}>{w.message}</p>):
       <p className="tcgb-help">No structural warnings. Check the latest official format rules before competitive play.</p>}
      <label>Notes<textarea rows={3} value={active?.description||''} onChange={e=>edit(d=>({...d,description:e.target.value,updated:Date.now()}))}/></label>
     </div>}
     {(view==='import'||view==='export')&&<div className="tcgb-import">
      <div className="tcgb-format-transfers">{(['txt','json'] as const).map(extension=><div className="tcgb-transfer-row" key={extension}>
       <strong>{extension.toUpperCase()}</strong><button type="button" title={'Import '+extension.toUpperCase()} aria-label={'Import '+extension.toUpperCase()} onClick={()=>{setView('import');(extension==='txt'?txtUpload:jsonUpload).current?.click();}}><Upload size={15}/></button>
       <button type="button" title={'Export '+extension.toUpperCase()} aria-label={'Export '+extension.toUpperCase()} disabled={!active} onClick={()=>exportDeck(extension)}><Download size={15}/></button>
      </div>)}</div>
      {view==='import'&&<>
      <p className="tcgb-help">Auto-detects the TCG from card names, set identifiers, or the file format. Paste card lists, or upload TXT, CSV, JSON, YDK, DEC, DCK, XML, COD and Markdown deck exports.</p>
      <textarea rows={9} value={importText} aria-label="Universal decklist input"
       onChange={e=>{setImportText(e.target.value);setImportPending(null);setImportResolved(null);setImportStatus('');}}
       placeholder={'4 Mother Gothel - Selfish Manipulator\n4 The Queen\'s Castle - Mirror Chamber\n2 Jafar - Striking Illusionist'}/>
      <label>Identify Game<select aria-label="Deck import game detection" value={importChoice}
       onChange={e=>setImportChoice(e.target.value as TcgId|'auto')}>
       <option value="auto">Auto-Detect TCG</option>
       {TCGS.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <div className="tcgb-import-actions">
       <button onClick={()=>void startImport(importText,'Pasted decklist')}
        disabled={importRunning||!importText.trim()}>
        <FileInput size={14}/>{importRunning?'Identifying…':'Detect & Preview'}</button>
       <label className="tcgb-file"><Upload size={14}/> Upload Deck File
        <input type="file" accept=".txt,.csv,.json,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck"
         onChange={event=>void importFile(event)}/></label>
      </div>
      {importStatus&&<p className="tcgb-import-status" role="status">{importStatus}</p>}
      {importPending&&<div className="tcgb-import-preview">
       <strong>{configFor(importPending.game).name}</strong>
       <small>{importPending.detection.confidence} detection · {importPending.parsed.rows.length} lines</small>
       {importResolved&&<>
        <div className="tcgb-import-counts">
         <span>{importResolved.matched.length} matched</span>
         <span>{importResolved.missing.length} unmatched</span>
        </div>
        {importResolved.missing.length>0&&<div className="tcgb-missing">
         <b>Needs review — these cards will NOT be silently replaced:</b>
         {importResolved.missing.slice(0,60).map((row,i)=><small key={i}>{row.raw}</small>)}
        </div>}
        {importPending.parsed.ignored.length>0&&<div className="tcgb-missing">
         <b>Unrecognized lines:</b>
         {importPending.parsed.ignored.slice(0,20).map((row,i)=><small key={i}>{row}</small>)}
        </div>}
        <button className="tcgb-load" disabled={!importResolved.matched.length}
         onClick={commitImport}>Create New Deck With {importResolved.matched.length} matched lines</button>
       </>}
      </div>}
      <p className="tcgb-help">Imports never overwrite existing decks. If a provider or format cannot be recognized, choose a TCG manually. Private deck URLs and proprietary binary formats require an export file.</p>
     </>}
     </div>}
    </div>
    <input ref={txtUpload} hidden type="file" accept=".txt,.csv,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck" onChange={event=>void importFile(event)}/>
    <input ref={jsonUpload} hidden type="file" accept=".json,application/json" onChange={event=>void importFile(event)}/>
    <footer className="tcgb-actions tcgb-compact-actions">
     <button type="button" onClick={()=>setView(v=>v==='cards'?'stats':'cards')} title={view==='cards'?'Show Stats':'Show Cards'}>{view==='cards'?<BarChart3 size={14}/>:<Layers size={14}/>} {view==='cards'?'Stats':'Cards'}</button>
     <button type="button" className={view==='import'?'is-active':''} onClick={()=>setView(v=>v==='import'?'cards':'import')}><Upload size={14}/> Import</button>
     <button type="button" className={view==='export'?'is-active':''} onClick={()=>setView(v=>v==='export'?'cards':'export')}><Download size={14}/> Export</button>
     <button type="button" className="tcgb-delete" title="Delete Deck" aria-label="Delete Deck" onClick={()=>{
      if(active&&window.confirm('Delete deck '+active.name+'?')){setDecks(ds=>ds.filter(d=>d.id!==active.id));setActiveId('');}
     }}><Trash2 size={14}/> Trash</button></footer>
   </aside>
  </div>
  <footer className="tcgb-footnote"><span><a href={config.url} target="_blank" rel="noreferrer">{config.provider}</a> · {game==='riftbound'?'Riot authorization required':'Locally cached · 24h'} · Unofficial catalogue viewer</span>
   {notice&&<span role="status"><Check size={13}/>{notice}</span>}</footer>
  {settingsOpen&&<div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setSettingsOpen(false);}}><div className="tcgb-settings-pane" role="dialog" aria-modal="true" aria-label="TCG settings">
   <div className="tcgb-settings-heading"><div><strong>TCG & Deck Builder Settings</strong>
    <small>Table interactions · card browser · catalogue</small></div>
    <button onClick={()=>setSettingsOpen(false)} aria-label="Return to deck builder"><X size={17}/></button></div>
   <div className="tcgb-settings-content">
    {game==='lorcana'&&<section className="tcgb-studio-themes"><h3>Lorcana Theme</h3>
     <p>Six enchanted inks, high-resolution metallic finishes, and gold detailing. Changes apply instantly.</p>
     <div className="tcgb-theme-options" role="group" aria-label="Lorcana color theme">
      {(Object.keys(STUDIO_THEMES) as StudioTheme[]).map(id=>{const palette=STUDIO_THEMES[id];return <button type="button" key={id} className="tcgb-theme-option" aria-pressed={studioTheme===id} onClick={()=>setStudioTheme(id)}>
       <span className="tcgb-theme-swatch" aria-hidden="true">{palette.swatches.map(ink=><span key={ink} style={{backgroundColor:LORCANA_INKS[ink]}}/>)}</span>
       <span className="tcgb-theme-copy"><b>{palette.name}</b><small>{palette.description}</small></span>{studioTheme===id&&<Check size={14} aria-hidden="true"/>}
      </button>;})}
     </div>
    </section>}
    <section><h3>Table Interactions</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={snapMerged}
      onChange={e=>onSnapMerged(e.target.checked)}/>
      <span><b>Snap While Merged</b><small>Use the 13 horizontal card positions even when play zones are merged.</small></span></label>
     <p><strong>Card selection hold: 250 ms (fixed)</strong> — keep the pointer still to select; tap further cards once. Drag past the 13 px resistance to move your selection, or hold a selected card to open the wheel.</p>
     <label>Merge Hover Delay <strong>{mergeHoverMs} ms</strong>
      <input type="range" min="0" max="3000" step="100" value={mergeHoverMs}
       onChange={e=>onMergeHoverMs(Number(e.target.value))}/></label>
    </section>
    <section><h3>Card Browser</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={showImages}
      onChange={e=>setShowImages(e.target.checked)}/>
      <span><b>Show Card Artwork</b><small>Load image thumbnails lazily for visible catalogue cards.</small></span></label>
     <label className="tcgb-toggle"><input type="checkbox" checked={compact}
      onChange={e=>setCompact(e.target.checked)}/>
      <span><b>Dense Results</b><small>Fit more cards onscreen with smaller rows.</small></span></label>
     <div className="tcgb-setting-actions">
      <button onClick={()=>{
       try{localStorage.setItem('seneternal.tcg.preferred.v1',game);}catch{/* ephemeral */}
       message(config.name+' set as preferred TCG');
      }}>Save {config.name} as default</button>
      <button disabled={loading} onClick={()=>{forceReload.current=true;setSettingsOpen(false);setRefresh(v=>v+1);}}>Refresh {config.provider} catalogue</button>
     </div>
    </section>
    <section><h3>Decks & Providers</h3>
     <p>Decks autosave in this browser. Export JSON to preserve full card and section data, or TXT for portable card counts and names.</p>
     <p>Card filters and sections adapt to each TCG. Structural checks are advisory; format rules and banned lists can change.</p>
     <p>Riftbound uses only officially authorized Riot content. An approved application and a secure server-side catalogue endpoint are required; API keys must not be embedded in this website.</p>
     <label>Approved Riot catalogue endpoint (URL only)
      <input value={riotEndpoint} placeholder="https://your-relay.example/api/tcg/riftbound/catalog"
       onChange={e=>setRiotEndpoint(e.target.value)} aria-label="Authorized Riftbound catalogue URL"/></label>
     <button disabled={loading} onClick={()=>{
      try{
       if(riotEndpoint.trim()){
        const endpoint=new URL(riotEndpoint.trim());
        if(endpoint.protocol!=='https:'&&endpoint.hostname!=='localhost')throw Error('HTTPS required');
        localStorage.setItem('seneternal.tcg.riftbound.endpoint.v1',endpoint.href);
       }else localStorage.removeItem('seneternal.tcg.riftbound.endpoint.v1');
       message('Riot endpoint saved (no secret stored)');
       if(game==='riftbound'){setSettingsOpen(false);forceReload.current=true;setRefresh(v=>v+1);}
      }catch(e){message(e instanceof Error?e.message:'Invalid endpoint URL');}
     }}>Apply Riot endpoint</button>
     <a target="_blank" rel="noreferrer" href={config.url}>View {config.provider} API documentation ↗</a>
    </section>
   </div>
  </div></div>}
  {cardZoom&&<CardArtworkZoom request={cardZoom} onClose={()=>setCardZoom(null)}/>}
  {chosen&&!settingsOpen&&<div className="tcgb-preview-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setChosen(null);}}>
   <aside className="tcgb-preview"><header><b>{chosen.name}</b><button onClick={()=>setChosen(null)} aria-label="Close details"><X size={17}/></button></header>
    <div className="tcgb-preview-content">
     {showImages&&chosen.image&&<img src={bestCardImage(chosen.image)} loading="lazy" alt={chosen.name}
       onError={e=>{const el=e.currentTarget;if(el.src!==chosen.image)el.src=chosen.image;}}/>}
     <div><small>{chosen.set} · {chosen.number}</small><p className="tcgb-result-meta">{game==='lorcana'&&chosen.colors.map(ink=><InkIcon key={ink} ink={ink} size={14}/>)}{game==='lorcana'&&chosen.rarity&&<RarityIcon rarity={chosen.rarity} size={14}/>}{[chosen.type,chosen.colors.join('/'),chosen.rarity].filter(Boolean).join(' · ')}</p>
      {chosen.cost&&<p>Cost: {chosen.cost}</p>}
      {chosen.text&&<pre>{chosen.text}</pre>}
      {Object.entries(chosen.attributes).filter(([,v])=>v).map(([k,v])=><div className="tcgb-attribute" key={k}><span>{k}</span><b>{v}</b></div>)}
      <button className="tcgb-load" onClick={()=>{add(chosen);setChosen(null);}}><Plus size={16}/> Add to {section}</button>
      {active?.entries.filter(e=>e.card.id===chosen.id).map(e=><div className="tcgb-card-notes" key={e.section}>
       <h4>{e.section} · {e.quantity} copies</h4>
       <label>Owned<input type="number" value={e.owned} min="0" max="999"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{owned:Number(event.target.value)}))}/></label>
       <label>Tags<input value={e.tags.join(', ')} placeholder="Combo, draw, synergy…"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{tags:event.target.value.split(',').map(t=>t.trim()).filter(Boolean)}))}/></label>
       <label>Notes<input value={e.notes} placeholder="Notes"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{notes:event.target.value}))}/></label>
      </div>)}
     </div>
    </div>
   </aside></div>}
 </section></div>;
}
}{(stats?.price||0).toFixed(2)}</span>
     <span className={warnings.some(w=>w.severity==='warning')?'tcgb-alert':''}>{warnings.length} Notices</span>
    </div></div>
    <div className="tcgb-deckbody">
     {view==='cards'&&<div className="tcgb-card-gallery tcgb-owned-gallery" style={{'--cards-per-row':cardsPerRow} as React.CSSProperties}>
      {entries.map(e=><DeckCardTile key={e.card.id+e.section} card={e.card} showImages={showImages} inspectMode={inspectMode}
       quantity={e.quantity} onQuantity={step=>add(e.card,step,e.section)} onDetails={()=>chooseCard(e.card)} onZoom={setCardZoom}/>)}
      {!entries.length&&<div className="tcgb-empty">Choose cards from the left and press + to add them to {section}.</div>}
     </div>}
     {view==='stats'&&stats&&<div className="tcgb-statistics">
      <div className="tcgb-statline"><span>Total</span><b>{stats.total}</b><span>Unique</span><b>{stats.unique}</b></div>
      <h4>Cost Curve</h4><div className="tcgb-bars">{stats.costBuckets.map(b=><div key={b.label} title={b.label+': '+b.value}>
       <div style={{height:Math.max(2,100*b.value/Math.max(1,...stats.costBuckets.map(v=>v.value)))+'%'}}/><small>{b.label}</small></div>)}</div>
      <h4>Colors</h4><div className="tcgb-stats-list">{stats.colors.map(([name,count])=><div key={name}><span className="tcgb-result-meta">{game==='lorcana'&&<InkIcon ink={name} size={13}/>}{name}</span><b>{count}</b></div>)}</div>
      <h4>Types</h4><div className="tcgb-stats-list">{stats.types.map(([name,count])=><div key={name}>{name}<b>{count}</b></div>)}</div>
      <h4>Deck Checks</h4>{warnings.length?warnings.map((w,i)=><p className="tcgb-warning" key={i}>{w.message}</p>):
       <p className="tcgb-help">No structural warnings. Check the latest official format rules before competitive play.</p>}
      <label>Notes<textarea rows={3} value={active?.description||''} onChange={e=>edit(d=>({...d,description:e.target.value,updated:Date.now()}))}/></label>
     </div>}
     {(view==='import'||view==='export')&&<div className="tcgb-import">
      <div className="tcgb-format-transfers">{(['txt','json'] as const).map(extension=><div className="tcgb-transfer-row" key={extension}>
       <strong>{extension.toUpperCase()}</strong><button type="button" title={'Import '+extension.toUpperCase()} aria-label={'Import '+extension.toUpperCase()} onClick={()=>{setView('import');(extension==='txt'?txtUpload:jsonUpload).current?.click();}}><Upload size={15}/></button>
       <button type="button" title={'Export '+extension.toUpperCase()} aria-label={'Export '+extension.toUpperCase()} disabled={!active} onClick={()=>exportDeck(extension)}><Download size={15}/></button>
      </div>)}</div>
      {view==='import'&&<>
      <p className="tcgb-help">Auto-detects the TCG from card names, set identifiers, or the file format. Paste card lists, or upload TXT, CSV, JSON, YDK, DEC, DCK, XML, COD and Markdown deck exports.</p>
      <textarea rows={9} value={importText} aria-label="Universal decklist input"
       onChange={e=>{setImportText(e.target.value);setImportPending(null);setImportResolved(null);setImportStatus('');}}
       placeholder={'4 Mother Gothel - Selfish Manipulator\n4 The Queen\'s Castle - Mirror Chamber\n2 Jafar - Striking Illusionist'}/>
      <label>Identify Game<select aria-label="Deck import game detection" value={importChoice}
       onChange={e=>setImportChoice(e.target.value as TcgId|'auto')}>
       <option value="auto">Auto-Detect TCG</option>
       {TCGS.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <div className="tcgb-import-actions">
       <button onClick={()=>void startImport(importText,'Pasted decklist')}
        disabled={importRunning||!importText.trim()}>
        <FileInput size={14}/>{importRunning?'Identifying…':'Detect & Preview'}</button>
       <label className="tcgb-file"><Upload size={14}/> Upload Deck File
        <input type="file" accept=".txt,.csv,.json,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck"
         onChange={event=>void importFile(event)}/></label>
      </div>
      {importStatus&&<p className="tcgb-import-status" role="status">{importStatus}</p>}
      {importPending&&<div className="tcgb-import-preview">
       <strong>{configFor(importPending.game).name}</strong>
       <small>{importPending.detection.confidence} detection · {importPending.parsed.rows.length} lines</small>
       {importResolved&&<>
        <div className="tcgb-import-counts">
         <span>{importResolved.matched.length} matched</span>
         <span>{importResolved.missing.length} unmatched</span>
        </div>
        {importResolved.missing.length>0&&<div className="tcgb-missing">
         <b>Needs review — these cards will NOT be silently replaced:</b>
         {importResolved.missing.slice(0,60).map((row,i)=><small key={i}>{row.raw}</small>)}
        </div>}
        {importPending.parsed.ignored.length>0&&<div className="tcgb-missing">
         <b>Unrecognized lines:</b>
         {importPending.parsed.ignored.slice(0,20).map((row,i)=><small key={i}>{row}</small>)}
        </div>}
        <button className="tcgb-load" disabled={!importResolved.matched.length}
         onClick={commitImport}>Create New Deck With {importResolved.matched.length} matched lines</button>
       </>}
      </div>}
      <p className="tcgb-help">Imports never overwrite existing decks. If a provider or format cannot be recognized, choose a TCG manually. Private deck URLs and proprietary binary formats require an export file.</p>
     </>}
     </div>}
    </div>
    <input ref={txtUpload} hidden type="file" accept=".txt,.csv,.ydk,.dec,.dek,.dck,.xml,.cod,.md,.tsv,.deck" onChange={event=>void importFile(event)}/>
    <input ref={jsonUpload} hidden type="file" accept=".json,application/json" onChange={event=>void importFile(event)}/>
    <footer className="tcgb-actions tcgb-compact-actions">
     <button type="button" onClick={()=>setView(v=>v==='cards'?'stats':'cards')} title={view==='cards'?'Show Stats':'Show Cards'}>{view==='cards'?<BarChart3 size={14}/>:<Layers size={14}/>} {view==='cards'?'Stats':'Cards'}</button>
     <button type="button" className={view==='import'?'is-active':''} onClick={()=>setView(v=>v==='import'?'cards':'import')}><Upload size={14}/> Import</button>
     <button type="button" className={view==='export'?'is-active':''} onClick={()=>setView(v=>v==='export'?'cards':'export')}><Download size={14}/> Export</button>
     <button type="button" className="tcgb-delete" title="Delete Deck" aria-label="Delete Deck" onClick={()=>{
      if(active&&window.confirm('Delete deck '+active.name+'?')){setDecks(ds=>ds.filter(d=>d.id!==active.id));setActiveId('');}
     }}><Trash2 size={14}/> Trash</button></footer>
   </aside>
  </div>
  <footer className="tcgb-footnote"><span><a href={config.url} target="_blank" rel="noreferrer">{config.provider}</a> · {game==='riftbound'?'Riot authorization required':'Locally cached · 24h'} · Unofficial catalogue viewer</span>
   {notice&&<span role="status"><Check size={13}/>{notice}</span>}</footer>
  {settingsOpen&&<div className="tcgb-settings-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setSettingsOpen(false);}}><div className="tcgb-settings-pane" role="dialog" aria-modal="true" aria-label="TCG settings">
   <div className="tcgb-settings-heading"><div><strong>TCG & Deck Builder Settings</strong>
    <small>Table interactions · card browser · catalogue</small></div>
    <button onClick={()=>setSettingsOpen(false)} aria-label="Return to deck builder"><X size={17}/></button></div>
   <div className="tcgb-settings-content">
    {game==='lorcana'&&<section className="tcgb-studio-themes"><h3>Lorcana Theme</h3>
     <p>Six enchanted inks, high-resolution metallic finishes, and gold detailing. Changes apply instantly.</p>
     <div className="tcgb-theme-options" role="group" aria-label="Lorcana color theme">
      {(Object.keys(STUDIO_THEMES) as StudioTheme[]).map(id=>{const palette=STUDIO_THEMES[id];return <button type="button" key={id} className="tcgb-theme-option" aria-pressed={studioTheme===id} onClick={()=>setStudioTheme(id)}>
       <span className="tcgb-theme-swatch" aria-hidden="true">{palette.swatches.map(ink=><span key={ink} style={{backgroundColor:LORCANA_INKS[ink]}}/>)}</span>
       <span className="tcgb-theme-copy"><b>{palette.name}</b><small>{palette.description}</small></span>{studioTheme===id&&<Check size={14} aria-hidden="true"/>}
      </button>;})}
     </div>
    </section>}
    <section><h3>Table Interactions</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={snapMerged}
      onChange={e=>onSnapMerged(e.target.checked)}/>
      <span><b>Snap While Merged</b><small>Use the 13 horizontal card positions even when play zones are merged.</small></span></label>
     <p><strong>Card selection hold: 250 ms (fixed)</strong> — keep the pointer still to select; tap further cards once. Drag past the 13 px resistance to move your selection, or hold a selected card to open the wheel.</p>
     <label>Merge Hover Delay <strong>{mergeHoverMs} ms</strong>
      <input type="range" min="0" max="3000" step="100" value={mergeHoverMs}
       onChange={e=>onMergeHoverMs(Number(e.target.value))}/></label>
    </section>
    <section><h3>Card Browser</h3>
     <label className="tcgb-toggle"><input type="checkbox" checked={showImages}
      onChange={e=>setShowImages(e.target.checked)}/>
      <span><b>Show Card Artwork</b><small>Load image thumbnails lazily for visible catalogue cards.</small></span></label>
     <label className="tcgb-toggle"><input type="checkbox" checked={compact}
      onChange={e=>setCompact(e.target.checked)}/>
      <span><b>Dense Results</b><small>Fit more cards onscreen with smaller rows.</small></span></label>
     <div className="tcgb-setting-actions">
      <button onClick={()=>{
       try{localStorage.setItem('seneternal.tcg.preferred.v1',game);}catch{/* ephemeral */}
       message(config.name+' set as preferred TCG');
      }}>Save {config.name} as default</button>
      <button disabled={loading} onClick={()=>{forceReload.current=true;setSettingsOpen(false);setRefresh(v=>v+1);}}>Refresh {config.provider} catalogue</button>
     </div>
    </section>
    <section><h3>Decks & Providers</h3>
     <p>Decks autosave in this browser. Export JSON to preserve full card and section data, or TXT for portable card counts and names.</p>
     <p>Card filters and sections adapt to each TCG. Structural checks are advisory; format rules and banned lists can change.</p>
     <p>Riftbound uses only officially authorized Riot content. An approved application and a secure server-side catalogue endpoint are required; API keys must not be embedded in this website.</p>
     <label>Approved Riot catalogue endpoint (URL only)
      <input value={riotEndpoint} placeholder="https://your-relay.example/api/tcg/riftbound/catalog"
       onChange={e=>setRiotEndpoint(e.target.value)} aria-label="Authorized Riftbound catalogue URL"/></label>
     <button disabled={loading} onClick={()=>{
      try{
       if(riotEndpoint.trim()){
        const endpoint=new URL(riotEndpoint.trim());
        if(endpoint.protocol!=='https:'&&endpoint.hostname!=='localhost')throw Error('HTTPS required');
        localStorage.setItem('seneternal.tcg.riftbound.endpoint.v1',endpoint.href);
       }else localStorage.removeItem('seneternal.tcg.riftbound.endpoint.v1');
       message('Riot endpoint saved (no secret stored)');
       if(game==='riftbound'){setSettingsOpen(false);forceReload.current=true;setRefresh(v=>v+1);}
      }catch(e){message(e instanceof Error?e.message:'Invalid endpoint URL');}
     }}>Apply Riot endpoint</button>
     <a target="_blank" rel="noreferrer" href={config.url}>View {config.provider} API documentation ↗</a>
    </section>
   </div>
  </div></div>}
  {cardZoom&&<CardArtworkZoom request={cardZoom} onClose={()=>setCardZoom(null)}/>}
  {chosen&&!settingsOpen&&<div className="tcgb-preview-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)setChosen(null);}}>
   <aside className="tcgb-preview"><header><b>{chosen.name}</b><button onClick={()=>setChosen(null)} aria-label="Close details"><X size={17}/></button></header>
    <div className="tcgb-preview-content">
     {showImages&&chosen.image&&<img src={bestCardImage(chosen.image)} loading="lazy" alt={chosen.name}
       onError={e=>{const el=e.currentTarget;if(el.src!==chosen.image)el.src=chosen.image;}}/>}
     <div><small>{chosen.set} · {chosen.number}</small><p className="tcgb-result-meta">{game==='lorcana'&&chosen.colors.map(ink=><InkIcon key={ink} ink={ink} size={14}/>)}{game==='lorcana'&&chosen.rarity&&<RarityIcon rarity={chosen.rarity} size={14}/>}{[chosen.type,chosen.colors.join('/'),chosen.rarity].filter(Boolean).join(' · ')}</p>
      {chosen.cost&&<p>Cost: {chosen.cost}</p>}
      {chosen.text&&<pre>{chosen.text}</pre>}
      {Object.entries(chosen.attributes).filter(([,v])=>v).map(([k,v])=><div className="tcgb-attribute" key={k}><span>{k}</span><b>{v}</b></div>)}
      <button className="tcgb-load" onClick={()=>{add(chosen);setChosen(null);}}><Plus size={16}/> Add to {section}</button>
      {active?.entries.filter(e=>e.card.id===chosen.id).map(e=><div className="tcgb-card-notes" key={e.section}>
       <h4>{e.section} · {e.quantity} copies</h4>
       <label>Owned<input type="number" value={e.owned} min="0" max="999"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{owned:Number(event.target.value)}))}/></label>
       <label>Tags<input value={e.tags.join(', ')} placeholder="Combo, draw, synergy…"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{tags:event.target.value.split(',').map(t=>t.trim()).filter(Boolean)}))}/></label>
       <label>Notes<input value={e.notes} placeholder="Notes"
        onChange={event=>edit(d=>patchDeckEntry(d,e.section,e.card.id,{notes:event.target.value}))}/></label>
      </div>)}
     </div>
    </div>
   </aside></div>}
 </section></div>;
}
