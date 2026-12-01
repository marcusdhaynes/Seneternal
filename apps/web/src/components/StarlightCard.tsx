import {useLayoutEffect,useMemo,useRef} from 'react';
import type {CatalogCard} from '../lib/tcgCatalog';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {InkIcon,RarityIcon} from './LorcanaIcons';
function Emblem({kind}:{kind:'cost'|'inkwell'|'strength'|'willpower'|'lore'|'movement'}){
 const shapes={
 cost:'M50 5 91 28 91 72 50 95 9 72 9 28Z',
 inkwell:'M50 5 91 28 91 72 50 95 9 72 9 28Z M50 13 84 32 84 68 50 87 16 68 16 32Z',
 strength:'M50 3 61 17 79 12 84 30 97 39 90 55 95 73 77 79 66 96 50 87 34 96 23 79 5 73 10 55 3 39 16 30 21 12 39 17Z',
 willpower:'M50 5 91 20 85 63 Q77 83 50 96 Q23 83 15 63 L9 20Z',
 lore:'M50 3 91 50 50 97 9 50Z',
 movement:'M12 12 60 12 92 50 60 88 12 88 44 50Z'};
 return <svg viewBox="0 0 100 100" aria-hidden="true"><path d={shapes[kind]} fill="none" stroke="currentColor" strokeWidth={kind==='lore'?9:4} strokeLinejoin="round"/>{kind==='lore'&&<path d="M50 22 72 50 50 78 28 50Z" fill="currentColor"/>}</svg>;
}
/** Draw only semantic content. No full-card bitmap, edge detection or inversion. */
export function StarlightCard({card}:{card:CatalogCard}){
 const info=useMemo(()=>cardInfo(card),[card]),title=splitCardName(card.name);
 const root=useRef<HTMLDivElement>(null);
 const get=(label:string)=>info.stats.find(s=>s.label===label)?.value??'';
 const lorcana=card.game==='lorcana',location=lorcana&&info.types.some(t=>t.toLowerCase()==='location');
 const lore=Math.max(0,Math.min(20,Number(get('Lore'))||0));
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const fit=()=>{
   for(const field of el.querySelectorAll<HTMLElement>('[data-sl-fit]')){
    field.style.fontSize='';
    const base=parseFloat(getComputedStyle(field).fontSize);
    if(!base||!field.clientHeight)continue;
    const fits=()=>field.scrollHeight<=field.clientHeight+1&&field.scrollWidth<=field.clientWidth+1;
    if(fits())continue;
    let lo=.1,hi=base;
    for(let i=0;i<15;i++){const mid=(lo+hi)/2;field.style.fontSize=mid+'px';if(fits())lo=mid;else hi=mid;}
    field.style.fontSize=lo+'px';
   }
  };
  fit();const observer=new ResizeObserver(fit);observer.observe(el);return()=>observer.disconnect();
 },[card]);
 return <div ref={root} className={'tcgb-starlight-card'+(!lorcana?' sl-nonlorcana':'')+(location?' sl-location':'')} aria-label={card.name+' card information'}>
  {card.cost!==''&&<div className="sl-cost"><Emblem kind={info.inkable?'inkwell':'cost'}/><span>{card.cost}</span></div>}
  <div className="sl-name" data-sl-fit><strong>{title.name}</strong>{title.subtitle&&<small>{title.subtitle}</small>}</div>
  <div className="sl-stats">
   {lorcana?<>{get('Strength')!==''&&<div className="sl-stat" aria-label={'Strength '+get('Strength')}><Emblem kind="strength"/><span>{get('Strength')}</span></div>}{get('Willpower')!==''&&<div className="sl-stat" aria-label={'Willpower '+get('Willpower')}><Emblem kind="willpower"/><span>{get('Willpower')}</span></div>}{get('Movement')!==''&&<div className="sl-stat" aria-label={'Movement '+get('Movement')}><Emblem kind="movement"/><span>{get('Movement')}</span></div>}</>:info.stats.filter(s=>s.label!=='Cost').map(s=><span key={s.label}>{s.label} {s.value}</span>)}
  </div>
  <div className="sl-class" data-sl-fit>{lorcana&&card.colors.map(ink=><span key={ink} className="sl-ink"><InkIcon ink={ink}/>{ink}</span>)}{[...info.types,...info.classifications].join(' · ')}</div>
  <div className="sl-rules" data-sl-fit>{info.rules}{info.keywords.length>0&&<>{info.rules?'\n':''}{info.keywords.join(' · ')}</>}</div>
  {lore>0&&<div className="sl-lore" aria-label={'Lore '+lore}>{Array.from({length:lore},(_,i)=><Emblem key={i} kind="lore"/>)}</div>}
  <div className="sl-footer" data-sl-fit><span>{card.attributes['Set Code']} {card.number}</span>{lorcana&&card.rarity&&<RarityIcon rarity={card.rarity}/>}<span>{info.rarity}</span></div>
 </div>;
}
