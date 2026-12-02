import {useEffect,useRef,useState,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {ChevronDown,Grid2X2,List,Minus,Plus,SlidersHorizontal,X} from 'lucide-react';
import {INKS,COSTS,RARITIES,SETS,KEYWORDS,CLASSIFICATIONS,FRANCHISES,FILTER_KEYS,cardValues,canonical,type CardFilters,type FilterKey} from '../lib/cardFilters';
import type {CatalogCard,TcgId} from '../lib/tcgCatalog';
import {FilterIcon,hasFilterIcon} from './LorcanaIcons';
import {CARD_INSPECT_MODES,toggleCardInspectMode,type CardInspectMode} from '../lib/cardInspectMode';
type Option={value:string;label?:string};
const opts=(xs:string[]):Option[]=>xs.map(value=>({value}));
const ink=opts(['Uninkable','Inkable']),cost=opts(COSTS),colors=opts(INKS),rarities=opts(RARITIES);
const nums=(from:number,to:number,plus=false)=>opts([...Array.from({length:to-from+1},(_,i)=>String(i+from)),...(plus?['9+']:[])]);
type Group={key:FilterKey;title:string;options:Option[];visual?:boolean};
function mergeOptions(base:Option[],extra:string[]){
 const seen=new Set(base.map(x=>canonical(x.value)));
 return [...base,...extra.filter(v=>v&&!seen.has(canonical(v))&&!(v==='promo'&&seen.has('special'))).map(value=>({value}))];
}
export function makeFilterGroups(cards:CatalogCard[],game:TcgId):Group[]{
 const distinct=(key:FilterKey)=>[...new Set(cards.flatMap(c=>cardValues(c,key)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const group=(key:FilterKey,title:string,base:Option[]=[],visual=false):Group=>({key,title,options:mergeOptions(base,distinct(key)),visual});
 if(game!=='lorcana')return [group('colors','Colors'),group('types','Types'),group('cost','Cost'),group('set','Set'),group('rarity','Rarity'),group('legality','Legality')].filter(g=>g.options.length);
 return [
 group('colors','Colors',colors,true),group('types','Types',opts(['Action','Character','Item','Location','Song'])),
 // Numeric buckets are fixed; values >=9 never add duplicate chips.
 {key:'cost',title:'Cost',options:cost,visual:true},
 {key:'inkwell',title:'Inkwell',options:ink,visual:true},
 group('legality','Legality',opts(['Infinity','Core Constructed'])),
 group('set','Set',opts(SETS)),group('rarity','Rarity',rarities,true),
 {key:'strength',title:'Strength',options:nums(0,8,true),visual:true},
 {key:'willpower',title:'Willpower',options:nums(1,8,true),visual:true},
 {key:'lore',title:'Lore',options:nums(1,5),visual:true},
 {key:'movement',title:'Movement',options:opts(['1','2','3','6']),visual:true},
 group('keywords','Keywords',opts(KEYWORDS)),group('classifications','Classifications',opts(CLASSIFICATIONS)),
 group('franchise','Franchise',opts(FRANCHISES))
 ];
}
type Props={inspectMode:CardInspectMode;setInspectMode:(mode:CardInspectMode)=>void;panelRoot:RefObject<HTMLElement|null>;groups:Group[];game:TcgId;filters:CardFilters;toggle:(key:FilterKey,value:string)=>void;reset:()=>void;ownedOnly:boolean;setOwnedOnly:(v:boolean)=>void;showFilters:boolean;setShowFilters:(v:boolean)=>void;count:number;loading:boolean;cardsPerRow:number;setCardsPerRow:(v:number)=>void;layout:'grid'|'list';setLayout:(v:'grid'|'list')=>void;sort:string;setSort:(v:string)=>void;descending:boolean;setDescending:(v:boolean)=>void;missingMetadata:boolean};
export function DeckBrowseControls(p:Props){
 const [viewOpen,setViewOpen]=useState(false),[filterSearch,setFilterSearch]=useState('');
 const viewAnchor=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!viewOpen)return;
  const outside=(e:PointerEvent)=>{const anchor=viewAnchor.current;if(anchor&&!e.composedPath().includes(anchor))setViewOpen(false);};
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setViewOpen(false);viewAnchor.current?.querySelector('button')?.focus({preventScroll:true});}};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);};
 },[viewOpen]);
 useEffect(()=>{
  if(!p.showFilters)return;
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();p.setShowFilters(false);}};
  document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);
 },[p.showFilters,p.setShowFilters]);
 const active=FILTER_KEYS.reduce((n,key)=>n+(p.filters[key]?.length??0),p.ownedOnly?1:0);
 const buttons=(group:Group)=>group.options.map(option=>{
  const selected=p.filters[group.key]?.includes(option.value)??false;
  const icon=p.game==='lorcana'&&hasFilterIcon(group.key,option.value)
   ?<FilterIcon group={group.key} value={option.value}/>:null;
  return <button key={option.value} type="button" className={'tcgb-facet'+(selected?' chosen':'')+(icon?' icon-only':'')} title={option.label??option.value} aria-label={group.title+': '+option.value} aria-pressed={selected} onClick={()=>p.toggle(group.key,option.value)}>
   {icon??(option.label??option.value)}
  </button>;
 });
 return <>
 <div className="tcgb-resultbar tcgb-dense-bar">
  <div ref={viewAnchor} className="tcgb-view-anchor"><button type="button" className={viewOpen?'is-active':''} onClick={()=>setViewOpen(!viewOpen)} aria-expanded={viewOpen}>View <ChevronDown size={12}/></button>
   {viewOpen&&<div className="tcgb-view-menu"><b>Layout</b><div><button aria-pressed={p.layout==='grid'} onClick={()=>p.setLayout('grid')} title="Grid"><Grid2X2 size={15}/></button><button aria-pressed={p.layout==='list'} onClick={()=>p.setLayout('list')} title="List"><List size={15}/></button></div>
   <b>Zoom</b><div><button onClick={()=>p.setCardsPerRow(Math.max(1,p.cardsPerRow-1))} aria-label="Fewer cards per row"><Plus size={14}/></button><span>{p.cardsPerRow}/Row</span><button onClick={()=>p.setCardsPerRow(Math.min(8,p.cardsPerRow+1))} aria-label="More cards per row"><Minus size={14}/></button></div>
   <b>Sort By</b><select aria-label="Sort cards" value={p.sort} onChange={e=>p.setSort(e.target.value)}>
   {['color','name','cost','set','rarity','type','price',...(p.game==='lorcana'?['Strength','Willpower','Lore','Movement']:[])].map(s=><option value={s} key={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select>
   <button onClick={()=>p.setDescending(!p.descending)}>{p.descending?'Descending ↓':'Ascending ↑'}</button><button onClick={()=>setViewOpen(false)}>Done</button></div>}
  </div>
  <span className="tcgb-result-count">{p.count.toLocaleString()} Cards{p.loading?' · …':''}</span>
  <button className={p.showFilters?'is-active':''} aria-expanded={p.showFilters} onClick={()=>{p.setShowFilters(!p.showFilters);setViewOpen(false)}}><SlidersHorizontal size={13}/> Filters{active?' ('+active+')':''}</button>
 </div>
 <div className="tcgb-inspect-toolbar">
  {p.game==='lorcana'&&<div className="tcgb-quick-facets" aria-label="Quick Filters">{(['inkwell','cost','colors'] as FilterKey[]).map(k=>{const g=p.groups.find(x=>x.key===k);return g&&<div key={k} className="tcgb-icon-group">{buttons(g)}</div>})}</div>}
  <div className="tcgb-inspect-pill" role="group" aria-label="Card inspection mode">
   {CARD_INSPECT_MODES.map((mode,i)=><button key={mode} type="button" aria-pressed={p.inspectMode===mode} aria-label={['Condensed information on hover or tap','Starlight original card on hover or tap','Starlight on every card'][i]} title={['Information','Starlight on hover or tap','Starlight on all cards'][i]} onClick={()=>p.setInspectMode(toggleCardInspectMode(p.inspectMode,mode))}>{['Info','✧','✧ All'][i]}</button>)}
  </div>
 </div>

 {p.showFilters&&p.panelRoot.current&&createPortal(<div className="tcgb-filter-overlay" onPointerDown={e=>{if(e.target===e.currentTarget)p.setShowFilters(false)}}>
 <section className="tcgb-filter-panel" aria-label="Filters">
  <header><strong>Filters</strong><input aria-label="Find filter option" placeholder="Find Filter…" value={filterSearch} onChange={e=>setFilterSearch(e.target.value)}/><button onClick={()=>p.setShowFilters(false)} aria-label="Close filters"><X size={15}/></button></header>
  <div className="tcgb-filter-body">
   <label className="tcgb-collection-check"><input type="checkbox" checked={p.ownedOnly} onChange={e=>p.setOwnedOnly(e.target.checked)}/>Only Show Cards in My Collection</label>
   {p.missingMetadata&&<small className="tcgb-metadata-note">Some franchise and advanced metadata may be unavailable from the current catalogue. Unknown values are not guessed.</small>}
   <div className="tcgb-filter-groups">{p.groups.map(group=>{
    const needle=filterSearch.trim().toLowerCase();
    const options=group.title.toLowerCase().includes(needle)?group.options:group.options.filter(o=>o.value.toLowerCase().includes(needle));
    if(!options.length)return null;
    return <details key={group.key} open={needle?true:undefined} className={'tcgb-facet-group'+(group.visual?' visual':'')}><summary>{group.title}<small>{p.filters[group.key]?.length||''}</small></summary>
     <div className={group.visual?'tcgb-facet-icons':'tcgb-facet-checks'}>{group.visual?buttons({...group,options}):options.map(o=><label key={o.value}><input type="checkbox" checked={p.filters[group.key]?.includes(o.value)??false} onChange={()=>p.toggle(group.key,o.value)}/>{o.value}</label>)}</div>
    </details>;
   })}</div>
  </div>
  <footer><button onClick={()=>{p.reset();setFilterSearch('')}}>Reset</button><span>{p.count.toLocaleString()} Cards</span><button className="is-active" onClick={()=>p.setShowFilters(false)}>Done</button></footer>
 </section></div>,p.panelRoot.current)}
 </>;
}
