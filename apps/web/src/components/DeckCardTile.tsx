import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {createPortal} from 'react-dom';
import './DeckCardTile.css';
import {StarlightCard,Emblem} from './StarlightCard';
import {InkIcon,RarityIcon} from './LorcanaIcons';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {CardFluid} from './CardFluid';
import {costWaterPocket,starlightTemplate} from '../lib/starlightTemplates';
import {cardInspectState,type CardInspectMode} from '../lib/cardInspectMode';
import {bestCardImage,type CatalogCard} from '../lib/tcgCatalog';
import {fitCardRect,cardRectTransform,CARD_HOLD_MS,CARD_HOLD_SLOP,type CardRect} from '../lib/cardPresentation';
export type CardZoomRequest={card:CatalogCard;origin:HTMLElement;art:HTMLImageElement};
type TileProps={inspectMode:CardInspectMode;card:CatalogCard;showImages:boolean;quantity:number;onQuantity:(step:number)=>void;onDetails:()=>void;onZoom:(request:CardZoomRequest)=>void};
export function DeckCardTile({card,showImages,quantity,onQuantity,onDetails,onZoom,inspectMode}:TileProps){
 const root=useRef<HTMLElement>(null),art=useRef<HTMLImageElement>(null);
 const gesture=useRef<{id:number;x:number;y:number;timer:number;held:boolean;moved:boolean}|null>(null);
 const [revealed,setRevealed]=useState(false),[hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [keepInfo,setKeepInfo]=useState(false);
 const [imageAspect,setImageAspect]=useState(0);
 const [prepared,setPrepared]=useState(false);
 const canTrace=Boolean(showImages&&card.image);
 // Warm only nearby tiles, while normal artwork is being browsed. Once warm,
 // preserve the semantic DOM and its measured typography across mode changes.
 useEffect(()=>{const el=root.current;if(!el||!canTrace||prepared)return;
  if(typeof IntersectionObserver==='undefined'){setPrepared(true);return;}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();setPrepared(true);}}, {rootMargin:'280px'});
  observer.observe(el);return()=>observer.disconnect();
 },[canTrace,prepared]);
 const active=inspectMode!=='off'&&(revealed||hovered||focused);
 useEffect(()=>{if(inspectMode==='off'){setRevealed(false);}},[inspectMode]);
 const inspection=cardInspectState(inspectMode,active,Boolean(showImages&&card.image));
 const infoActive=inspection.info;
 useEffect(()=>{if(inspection.trace&&active&&!prepared)setPrepared(true);},[inspection.trace,active,prepared]);
 const traceReady=canTrace&&(prepared||inspection.trace&&active);
 const pocket=traceReady?costWaterPocket(starlightTemplate(card),imageAspect):null;
 // Leave the content mounted through the opacity transition, but avoid
 // constructing detailed information for every untouched gallery card.
 useEffect(()=>{if(infoActive){setKeepInfo(true);return;}
  const timer=window.setTimeout(()=>setKeepInfo(false),300);
  return()=>window.clearTimeout(timer);
 },[infoActive]);
 const clear=()=>{const g=gesture.current;if(g)window.clearTimeout(g.timer);gesture.current=null;};
 useEffect(()=>()=>clear(),[]);
 useEffect(()=>{
  if(!revealed)return;
  const outside=(e:globalThis.PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setRevealed(false);};
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setRevealed(false);};
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);};
 },[revealed]);
 const zoom=()=>{if(root.current&&art.current){onZoom({card,origin:root.current,art:art.current});return true;}return false;};
 const down=(e:PointerEvent<HTMLElement>)=>{
  if(e.button!==0||gesture.current||(e.target as HTMLElement).closest('button:not(.tcgb-card-hit)'))return;
  const g={id:e.pointerId,x:e.clientX,y:e.clientY,timer:0,held:false,moved:false};
  gesture.current=g;
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* Global cancellation still applies. */}
  g.timer=window.setTimeout(()=>{if(gesture.current===g&&!g.moved){g.held=zoom();if(g.held)setRevealed(false);}},CARD_HOLD_MS);
 };
 const move=(e:PointerEvent<HTMLElement>)=>{
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>CARD_HOLD_SLOP){g.moved=true;window.clearTimeout(g.timer);}
 };
 const up=(e:PointerEvent<HTMLElement>)=>{
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  move(e);clear();
  if(!g.held&&!g.moved&&inspectMode!=='off')setRevealed(v=>!v);
 };
 return <article ref={root} data-card-game={card.game} className={'tcgb-result tcgb-art-tile'+(infoActive?' info-visible':'')+(inspection.trace&&traceReady?' trace-visible':'')+(inspectMode==='trace-all'?' trace-all-mode':'')+(inspection.quantity?' quantity-visible':'')+(inspectMode==='off'?' inspection-off':'')} aria-label={card.name}
  onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')setHovered(true);}}
  onPointerLeave={()=>{if(!gesture.current)setHovered(false);}}
  onPointerDownCapture={down} onPointerMove={move} onPointerUp={up} onPointerCancel={clear} onLostPointerCapture={clear}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}
  onContextMenu={e=>e.preventDefault()}>
  <button className="tcgb-thumb tcgb-card-hit" type="button" aria-label={'Reveal '+card.name+'; hold to enlarge'} aria-expanded={infoActive||inspection.trace}
   onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setFocused(true);}}
   onClick={e=>{if(e.detail===0&&inspectMode!=='off')setRevealed(v=>!v);}}
   onKeyDown={e=>{if(e.key===' '){e.preventDefault();zoom();}}}>
   {showImages&&card.image?<img ref={art} src={bestCardImage(card.image)} loading="lazy" decoding="async" alt={card.name} draggable={false} onLoad={e=>{const img=e.currentTarget;if(img.naturalHeight)setImageAspect(img.naturalWidth/img.naturalHeight);}}
     onError={e=>{const el=e.currentTarget;if(el.getAttribute('src')!==card.image)el.src=card.image;}}/>:<span>✦</span>}
  </button>
  <div className="tcgb-card-smoke" aria-hidden="true">{(infoActive||keepInfo)&&<><CardFluid/><div className="sl-cardstock sl-info-cardstock" aria-hidden="true"/></>}</div>
  {traceReady&&<div className="tcgb-card-trace" aria-hidden={!inspection.trace}>
   <div className="sl-water-window" style={pocket?{'--sl-cost-x':pocket.x+'%','--sl-cost-y':pocket.y+'%','--sl-cost-inner':pocket.inner+'cqw','--sl-cost-outer':pocket.outer+'cqw','--sl-cost-opacity':card.cost!==''?1:0} as CSSProperties:undefined}><CardFluid/><div className="sl-cardstock sl-trace-cardstock" aria-hidden="true"/></div>
   <StarlightCard card={card} imageAspect={imageAspect}/>
  </div>}
  <div className="tcgb-card-overlays">
   <div className="tcgb-card-information tcgb-notes-only" inert={!infoActive} aria-hidden={!infoActive}>
    {(infoActive||keepInfo)&&<button type="button" className="tcgb-card-detail-link" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onDetails();}}>Deck Notes &amp; Details</button>}
   </div>
   <div className="tcgb-gallery-counter tcgb-card-quantity" inert={!active} aria-hidden={!active} onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
    <button type="button" aria-label={'Remove one '+card.name} onClick={()=>onQuantity(-1)}>−</button><span aria-label="Quantity">{quantity}</span><button type="button" aria-label={'Add one '+card.name} onClick={()=>onQuantity(1)}>+</button>
   </div>
  </div>
 </article>;
}

/** True compact list presentation: no animated full-card overlay or gallery tile. */
export function DeckCardListRow({card,showImages,quantity,onQuantity,onDetails,onZoom}:Omit<TileProps,'inspectMode'>){
 const root=useRef<HTMLElement>(null),art=useRef<HTMLImageElement>(null);
 const [expanded,setExpanded]=useState<'ability'|'flavor'|null>(null);
 const name=splitCardName(card.name),info=cardInfo(card);
 const ability=[info.rules,...info.keywords].filter(Boolean).join('\n');
 const flavor=card.attributes.Flavor||'';
 const known=['cost','strength','willpower','lore','movement'] as const;
 const factKeys=new Set(['Cost','Strength','Willpower','Lore','Movement','Flavor']);
 const openArt=()=>{if(root.current&&art.current)onZoom({card,origin:root.current,art:art.current});else onDetails();};
 return <article ref={root} className="tcgb-result tcgb-detail-row" aria-label={card.name}>
  <button type="button" className="tcgb-thumb tcgb-card-hit" aria-label={'Enlarge '+card.name} onClick={openArt}>{showImages&&card.image?<img ref={art} src={bestCardImage(card.image)} alt={card.name} loading="lazy" decoding="async" draggable={false} onError={e=>{if(e.currentTarget.getAttribute('src')!==card.image)e.currentTarget.src=card.image;}}/>:<span>✦</span>}</button>
  <button type="button" className="tcgb-row-name" title={card.name} onClick={onDetails}><strong>{name.name}</strong>{name.subtitle&&<small>{name.subtitle}</small>}</button>
  <div className="tcgb-row-data"><div className="tcgb-row-symbols">{card.game==='lorcana'?<>{known.map(kind=>{const value=kind==='cost'?card.cost:card.attributes[kind[0].toUpperCase()+kind.slice(1)]||'';return value!==''?<span key={kind} className={'tcgb-row-emblem emblem-'+kind} title={kind+' '+value}><Emblem kind={kind} value={value} inkable={info.inkable===true}/></span>:null;})}{card.colors.map(ink=><InkIcon key={ink} ink={ink} size={19}/>)}{card.rarity&&<RarityIcon rarity={card.rarity} size={18}/>}</>:<>{info.stats.filter(f=>f.label!=='Flavor').map(f=><span className="tcgb-row-fact" key={f.label} title={f.label}><b>{f.value}</b><small>{f.label}</small></span>)}{card.rarity&&<small>{info.rarity}</small>}</>}</div>
  <div className="tcgb-row-meta"><span>{[...info.types,...info.classifications].join(' · ')}</span><span>{info.printing}</span>{info.price&&<span>{info.price}</span>}{info.franchise.length>0&&<span>{info.franchise.join(' / ')}</span>}{card.attributes.Artist&&<span>{card.attributes.Artist}</span>}{card.attributes.Language&&<span>{card.attributes.Language}</span>}{card.game==='lorcana'&&info.stats.filter(f=>!factKeys.has(f.label)).map(f=><span key={f.label}>{f.label}: {f.value}</span>)}</div>
  <div className="tcgb-row-text-buttons"><button type="button" disabled={!ability} aria-expanded={expanded==='ability'} onClick={()=>setExpanded(v=>v==='ability'?null:'ability')}>Ability: {ability?ability.split(/\n/)[0].slice(0,42):'—'}</button><button type="button" disabled={!flavor} aria-expanded={expanded==='flavor'} onClick={()=>setExpanded(v=>v==='flavor'?null:'flavor')}>Flavor Text: {flavor?flavor.slice(0,38):'—'}</button></div></div>
  <div className="tcgb-row-quantity"><button type="button" aria-label={'Remove one '+card.name} onClick={()=>onQuantity(-1)}>−</button><span>{quantity}</span><button type="button" aria-label={'Add one '+card.name} onClick={()=>onQuantity(1)}>+</button></div>
  {expanded&&<div className="tcgb-row-expansion" role="region" aria-label={expanded==='ability'?'Ability':'Flavor Text'}>{expanded==='ability'?ability:flavor}</div>}
 </article>;
}
function imageRect(img:HTMLImageElement):CardRect{
 const r=img.getBoundingClientRect(),aspect=img.naturalWidth/img.naturalHeight||5/7;
 return fitCardRect({left:r.left,top:r.top,width:r.width,height:r.height},aspect,0);
}
function viewportRect():CardRect{
 const v=window.visualViewport;
 return {left:v?.offsetLeft??0,top:v?.offsetTop??0,width:v?.width??window.innerWidth,height:v?.height??window.innerHeight};
}
export function CardArtworkZoom({request,onClose}:{request:CardZoomRequest;onClose:()=>void}){
 const overlay=useRef<HTMLDivElement>(null),photo=useRef<HTMLImageElement>(null),shade=useRef<HTMLDivElement>(null);
 const animations=useRef<Animation[]>([]),closing=useRef(false),target=useRef<CardRect|null>(null),origin=useRef<CardRect|null>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 const duration=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:280;
 const cancel=()=>{for(const animation of animations.current)animation.cancel();animations.current=[];};
 const position=(r:CardRect)=>{const el=photo.current;if(el){el.style.left=r.left+'px';el.style.top=r.top+'px';el.style.width=r.width+'px';el.style.height=r.height+'px';}};
 const close=()=>{
  if(closing.current)return;closing.current=true;
  const el=photo.current,bg=shade.current,from=target.current;
  if(!el||!bg||!from){closeRef.current();return;}
  const visible=el.getBoundingClientRect(),opacity=getComputedStyle(bg).opacity;
  cancel();
  const destination=request.origin.isConnected?imageRect(request.art):origin.current;
  const ms=duration();
  if(!destination||destination.width<=0||destination.height<=0||ms===0){closeRef.current();return;}
  const motion=el.animate([{transform:cardRectTransform(visible,from)},{transform:cardRectTransform(destination,from)}],{duration:ms,easing:'cubic-bezier(.4,0,.18,1)',fill:'forwards'});
  const blur=bg.animate([{opacity},{opacity:0}],{duration:ms,easing:'ease-in-out',fill:'forwards'});
  animations.current=[motion,blur];
  void motion.finished.then(()=>closeRef.current()).catch(()=>{});
 };
 useLayoutEffect(()=>{
  const el=photo.current,bg=shade.current;if(!el||!bg)return;
  const source=imageRect(request.art);origin.current=source;
  const aspect=request.art.naturalWidth/request.art.naturalHeight||5/7;
  const fit=()=>fitCardRect(viewportRect(),aspect,5);
  const next=fit();target.current=next;position(next);
  request.origin.classList.add('tcgb-zoom-origin');
  const ms=duration();
  if(ms>0&&source.width>0&&source.height>0){
   animations.current=[
    el.animate([{transform:cardRectTransform(source,next)},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.72,.2,1)',fill:'forwards'}),
    bg.animate([{opacity:0},{opacity:1}],{duration:ms,easing:'ease-out',fill:'forwards'})
   ];
  }
  overlay.current?.focus({preventScroll:true});
  const resize=()=>{if(closing.current)return;cancel();const r=fit();target.current=r;position(r);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}};
  window.addEventListener('keydown',key,true);window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
  return()=>{cancel();request.origin.classList.remove('tcgb-zoom-origin');window.removeEventListener('keydown',key,true);window.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);
   request.origin.querySelector<HTMLElement>('.tcgb-card-hit')?.focus({preventScroll:true});};
 },[request]);
 return createPortal(<div ref={overlay} className="tcgb-art-zoom" role="dialog" aria-modal="true" aria-label={'Enlarged '+request.card.name+'. Tap anywhere to close.'} tabIndex={-1}
  onPointerDown={e=>{if(e.button===0){e.preventDefault();e.stopPropagation();close();}}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();close();}}}>
  <div ref={shade} className="tcgb-art-zoom-shade"/>
  <img ref={photo} className="tcgb-art-zoom-photo" src={request.art.currentSrc||request.art.src||bestCardImage(request.card.image)} alt={request.card.name} draggable={false}/>
 </div>,document.body);
}
