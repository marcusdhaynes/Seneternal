import {useEffect,useLayoutEffect,useMemo,useRef,useState,type PointerEvent} from 'react';
import {createPortal} from 'react-dom';
import './DeckCardTile.css';
import {StarlightCard} from './StarlightCard';
import {CardFluid} from './CardFluid';
import {cardInspectState,type CardInspectMode} from '../lib/cardInspectMode';
import {bestCardImage,type CatalogCard} from '../lib/tcgCatalog';
import {InkIcon,RarityIcon,InkwellIcon} from './LorcanaIcons';
import {splitCardName,cardInfo,fitCardRect,cardRectTransform,CARD_HOLD_MS,CARD_HOLD_SLOP,type CardRect} from '../lib/cardPresentation';
export type CardZoomRequest={card:CatalogCard;origin:HTMLElement;art:HTMLImageElement};
type TileProps={inspectMode:CardInspectMode;card:CatalogCard;showImages:boolean;quantity:number;onQuantity:(step:number)=>void;onDetails:()=>void;onZoom:(request:CardZoomRequest)=>void};
function CardInformation({card,onDetails}:{card:CatalogCard;onDetails:()=>void}){
 const info=useMemo(()=>cardInfo(card),[card]);
 const content=useRef<HTMLDivElement>(null);
 // Shared slots and type scale. Only unusually long individual fields
 // shrink to fit their own reserved area; other slots never move.
 useLayoutEffect(()=>{
  const el=content.current;if(!el)return;
  let frame=0;
  const fit=()=>{
   for(const slot of el.querySelectorAll<HTMLElement>('[data-fit-slot]')){
    slot.style.fontSize='';
    const max=parseFloat(getComputedStyle(slot).fontSize);
    if(!max||slot.clientHeight<=0)continue;
    const fits=()=>slot.scrollHeight<=slot.clientHeight+1&&slot.scrollWidth<=slot.clientWidth+1;
    if(fits())continue;
    let low=.1,high=max;
    for(let i=0;i<15;i++){const mid=(low+high)/2;slot.style.fontSize=mid+'px';if(fits())low=mid;else high=mid;}
    slot.style.fontSize=low+'px';
   }
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};
  fit();const observer=new ResizeObserver(schedule);observer.observe(el);
  return()=>{observer.disconnect();cancelAnimationFrame(frame);};
 },[info]);
 return <div ref={content} className="tcgb-card-info-fit">
  <div className="tcgb-card-identity" data-fit-slot>
   {!!card.colors.length&&<div className="tcgb-card-inks">{card.colors.map(ink=><span key={ink}>{card.game==='lorcana'&&<InkIcon ink={ink} size={16}/>}<span>{ink}</span></span>)}</div>}
   {info.types.length>0&&<b>{info.types.join(' · ')}</b>}
  </div>
  <div className="tcgb-card-classifications" data-fit-slot>{info.classifications.join(' · ')}</div>
  <div className="tcgb-card-stats" data-fit-slot>{(card.game==='lorcana'?['Cost','Strength','Willpower','Lore'].map(label=>({label,value:info.stats.find(s=>s.label===label)?.value??''})):info.stats).map(stat=><div key={stat.label} data-empty={!stat.value&&!(stat.label==='Cost'&&info.inkable!==null)||undefined}>
   <span>{stat.value?stat.label:''}</span><strong>{stat.value}</strong>{stat.label==='Cost'&&info.stats.some(s=>s.label==='Movement')&&<small className="tcgb-card-movement">Move {info.stats.find(s=>s.label==='Movement')?.value}</small>}{stat.label==='Cost'&&info.inkable!==null&&<small className="tcgb-card-inkable"><InkwellIcon inkable={info.inkable} size={13}/>{info.inkable?'Inkable':'Uninkable'}</small>}</div>)}</div>
  <div className="tcgb-card-rules" data-fit-slot>{info.rules}{!!info.keywords.length&&<div className="tcgb-card-keywords">{info.keywords.join(' · ')}</div>}{card.attributes.Flavor&&<em className="tcgb-card-flavor">{card.attributes.Flavor}</em>}</div>
  <div className="tcgb-card-printing" data-fit-slot>
   {info.rarity&&<span className="tcgb-card-rarity">{card.game==='lorcana'&&<RarityIcon rarity={card.rarity} size={14}/>} {info.rarity}</span>}
   {info.printing&&<span>{info.printing}</span>}
   {!!info.franchise.length&&<span>{info.franchise.join(' · ')}</span>}
   {!!info.legality.length&&<span>{info.legality.map(x=>x.label+': '+x.value).join(' · ')}</span>}
   {info.price&&<span>{info.price}</span>}{card.attributes.Artist&&<span>{card.attributes.Artist}</span>}
  </div>
  <button type="button" className="tcgb-card-detail-link" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onDetails();}}>Deck Notes &amp; Details</button>
 </div>;
}
export function DeckCardTile({card,showImages,quantity,onQuantity,onDetails,onZoom,inspectMode}:TileProps){
 const root=useRef<HTMLElement>(null),art=useRef<HTMLImageElement>(null);
 const gesture=useRef<{id:number;x:number;y:number;timer:number;held:boolean;moved:boolean}|null>(null);
 const [revealed,setRevealed]=useState(false),[hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [keepInfo,setKeepInfo]=useState(false);
 const [imageAspect,setImageAspect]=useState(0);
 const title=splitCardName(card.name);
 const active=inspectMode!=='off'&&(revealed||hovered||focused);
 useEffect(()=>{if(inspectMode==='off'){setRevealed(false);setKeepInfo(false);}},[inspectMode]);
 const inspection=cardInspectState(inspectMode,active,Boolean(showImages&&card.image));
 const infoActive=inspection.info;
 // Leave the content mounted through the opacity transition, but avoid
 // constructing detailed information for every untouched gallery card.
 useEffect(()=>{if(infoActive){setKeepInfo(true);return;}
  const timer=window.setTimeout(()=>setKeepInfo(false),270);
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
 const zoom=()=>{if(root.current&&art.current&&art.current.complete&&art.current.naturalWidth>0){onZoom({card,origin:root.current,art:art.current});return true;}return false;};
 const down=(e:PointerEvent<HTMLElement>)=>{
  if(e.button!==0||gesture.current||(e.target as HTMLElement).closest('button:not(.tcgb-card-hit)'))return;
  const g={id:e.pointerId,x:e.clientX,y:e.clientY,timer:0,held:false,moved:false};
  gesture.current=g;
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
 return <article ref={root} data-card-game={card.game} className={'tcgb-result tcgb-art-tile'+(infoActive?' info-visible':'')+(inspection.trace?' trace-visible':'')+(inspection.quantity?' quantity-visible':'')+(inspectMode==='off'?' inspection-off':'')} aria-label={card.name}
  onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')setHovered(true);}}
  onPointerLeave={()=>{clear();setHovered(false);}}
  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={clear}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}
  onContextMenu={e=>e.preventDefault()}>
  <button className="tcgb-thumb tcgb-card-hit" type="button" aria-label={'Reveal '+card.name+'; hold to enlarge'} aria-expanded={infoActive||inspection.trace}
   onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setFocused(true);}}
   onClick={e=>{if(e.detail===0&&inspectMode!=='off')setRevealed(v=>!v);}}
   onKeyDown={e=>{if(e.key===' '){e.preventDefault();zoom();}}}>
   {showImages&&card.image?<img ref={art} src={bestCardImage(card.image)} loading="lazy" decoding="async" alt={card.name} draggable={false} onLoad={e=>{const img=e.currentTarget;if(img.naturalHeight)setImageAspect(img.naturalWidth/img.naturalHeight);}}
     onError={e=>{const el=e.currentTarget;if(el.getAttribute('src')!==card.image)el.src=card.image;}}/>:<span>✦</span>}
  </button>
  <div className="tcgb-card-smoke" aria-hidden="true"/>
  {inspection.trace&&<div className="tcgb-card-trace"><CardFluid/><StarlightCard card={card} imageAspect={imageAspect}/></div>}
  <div className="tcgb-card-overlays">
   <header className="tcgb-card-title" aria-hidden={!infoActive} title={card.name}><strong>{title.name}</strong>{title.subtitle&&<span>{title.subtitle}</span>}{!title.subtitle&&<span aria-hidden="true">&nbsp;</span>}</header>
   <div className="tcgb-card-information" inert={!infoActive} aria-hidden={!infoActive}>{inspectMode!=='off'&&(infoActive||keepInfo)&&<CardInformation card={card} onDetails={onDetails}/>}</div>
   <div className="tcgb-gallery-counter tcgb-card-quantity" inert={!active} aria-hidden={!active} onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
    <button type="button" aria-label={'Remove one '+card.name} onClick={()=>onQuantity(-1)}>−</button><span aria-label="Quantity">{quantity}</span><button type="button" aria-label={'Add one '+card.name} onClick={()=>onQuantity(1)}>+</button>
   </div>
  </div>
 </article>;
}
function imageRect(img:HTMLImageElement):CardRect{
 const r=img.getBoundingClientRect(),aspect=img.naturalWidth/img.naturalHeight;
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
  <img ref={photo} className="tcgb-art-zoom-photo" src={request.art.currentSrc||request.art.src} alt={request.card.name} draggable={false}/>
 </div>,document.body);
}
