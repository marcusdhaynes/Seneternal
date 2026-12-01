import {useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import type {CatalogCard} from '../lib/tcgCatalog';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {STARLIGHT_TEMPLATES,starlightTemplate,starlightFrame,type Zone} from '../lib/starlightTemplates';
import {InkIcon,RarityIcon,InkwellIcon} from './LorcanaIcons';
function Emblem({kind}:{kind:'strength'|'willpower'|'lore'|'movement'}){
 const shapes={
 strength:'M50 8 A42 42 0 1 1 49.9 8Z M50 15 A35 35 0 1 0 50.1 15Z',
 willpower:'M50 5 91 20 85 63 Q77 83 50 96 Q23 83 15 63 L9 20Z',
 lore:'M50 3 91 50 50 97 9 50Z',
 movement:'M50 5 90 24 90 66 50 96 10 66 10 24Z M50 5 50 20'};
 return <svg viewBox="0 0 100 100" aria-hidden="true"><path d={shapes[kind]} fill="none" stroke="currentColor" strokeWidth={kind==='lore'?8:4} strokeLinejoin="round"/>{kind==='lore'&&<path d="M50 22 72 50 50 78 28 50Z" fill="currentColor"/>}</svg>;
}
function Field({zone,kind,children}:{zone:Zone;kind:string;children:ReactNode}){
 return <div className={'sl-zone sl-'+kind} style={{left:zone[0]+'%',top:zone[1]+'%',width:zone[2]+'%',height:zone[3]+'%'}}><div className="sl-content" data-sl-fit>{children}</div></div>;
}
function Stat({kind,value,label}:{kind:'strength'|'willpower'|'movement';value:string;label:string}){
 return value!==''?<span className="sl-stat" aria-label={label+' '+value}><Emblem kind={kind}/><b>{value}</b></span>:null;
}
export function StarlightCard({card,imageAspect}:{card:CatalogCard;imageAspect:number}){
 const info=useMemo(()=>cardInfo(card),[card]),title=splitCardName(card.name),kind=starlightTemplate(card),layout=STARLIGHT_TEMPLATES[kind];
 const root=useRef<HTMLDivElement>(null),frame=useRef<HTMLDivElement>(null);
 const [rect,setRect]=useState<CSSProperties>({});
 const landscape=kind==='location',rotate=landscape&&imageAspect>0&&imageAspect<1;
 const ratio=imageAspect|| (landscape?7/5:5/7);
 const get=(label:string)=>info.stats.find(s=>s.label===label)?.value??'';
 const lore=Math.max(0,Math.min(20,Number(get('Lore'))||0));
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return;
  const resize=()=>setRect(starlightFrame(el.clientWidth,el.clientHeight,ratio));
  resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect();
 },[ratio]);
 useLayoutEffect(()=>{
  const el=frame.current;if(!el)return;
  const fit=()=>{
   for(const field of el.querySelectorAll<HTMLElement>('[data-sl-fit]')){
    const host=field.parentElement;if(!host)continue;
    field.style.fontSize='';
    const base=parseFloat(getComputedStyle(field).fontSize);
    if(!base||!host.clientHeight)continue;
    const fits=()=>field.scrollHeight<=host.clientHeight+1&&field.scrollWidth<=host.clientWidth+1;
    if(fits())continue;
    let lo=.1,hi=base;
    for(let i=0;i<15;i++){const mid=(lo+hi)/2;field.style.fontSize=mid+'px';if(fits())lo=mid;else hi=mid;}
    field.style.fontSize=lo+'px';
   }
  };
  fit();const observer=new ResizeObserver(fit);observer.observe(el);return()=>observer.disconnect();
 },[card,rect]);
 const classifications=kind==='character'?info.classifications:info.types;
 const rules=info.rules;
 return <div ref={root} className="tcgb-starlight-card" aria-label={card.name+' card information'}>
  <div className="sl-registered-frame" style={rect}>
   <div className={'sl-template sl-template-'+kind+(rotate?' sl-rotate-location':'')} ref={frame} data-template={kind}>
    {card.cost!==''&&<Field zone={layout.cost} kind="cost"><span className="sl-cost-emblem"><InkwellIcon inkable={info.inkable===true} size={100}/><b>{card.cost}</b></span></Field>}
    <Field zone={layout.name} kind="name"><strong>{title.name}</strong>{title.subtitle&&<small>{title.subtitle}</small>}</Field>
    {layout.stats&&<Field zone={layout.stats} kind="stats">{kind==='other'?info.stats.filter(s=>s.label!=='Cost').map(s=><span key={s.label}>{s.label} {s.value}</span>):<><Stat kind="strength" value={get('Strength')} label="Strength"/><Stat kind="willpower" value={get('Willpower')} label="Willpower"/></>}</Field>}
    {layout.movement&&<Field zone={layout.movement} kind="movement"><Stat kind="movement" value={get('Movement')} label="Move cost"/></Field>}
    <Field zone={layout.classification} kind="class"><div className="sl-inks">{card.colors.map(ink=><InkIcon key={ink} ink={ink}/>)}</div><span>{(classifications.length?classifications:info.types).join(' • ')}</span></Field>
    <Field zone={layout.rules} kind="rules">{rules}{info.keywords.length>0&&<>{rules?'\n':''}{info.keywords.join(' · ')}</>}{card.attributes.Flavor&&<em>{card.attributes.Flavor}</em>}</Field>
    {layout.lore&&lore>0&&<Field zone={layout.lore} kind="lore"><div className="sl-lore-stack" aria-label={'Lore '+lore}>{Array.from({length:lore},(_,i)=><Emblem key={i} kind="lore"/>)}</div></Field>}
    <Field zone={layout.footer} kind="footer"><span>{card.attributes.Artist&&<>{card.attributes.Artist}<br/></>}{card.number} {card.attributes['Set Code']}</span>{card.game==='lorcana'&&card.rarity&&<RarityIcon rarity={card.rarity}/>}<span>{card.game==='lorcana'?'Disney Lorcana':info.rarity}</span></Field>
   </div>
  </div>
 </div>;
}
