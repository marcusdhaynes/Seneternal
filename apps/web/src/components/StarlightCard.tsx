import {useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import type {CatalogCard} from '../lib/tcgCatalog';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {STARLIGHT_TEMPLATES,starlightTemplate,starlightFrame,type Zone} from '../lib/starlightTemplates';
import {InkIcon,RarityIcon} from './LorcanaIcons';
function Emblem({kind,value,inkable=false}:{kind:'cost'|'strength'|'willpower'|'lore'|'movement';value?:string;inkable?:boolean}){
 const sun=Array.from({length:24},(_,i)=>{const a=(i*15-90)*Math.PI/180,r=i%2?39:48;return (50+Math.cos(a)*r).toFixed(2)+','+(50+Math.sin(a)*r).toFixed(2);}).join(' ');
 return <svg className="sl-emblem" viewBox="0 0 100 100" role={value!==undefined?'img':undefined} aria-label={value!==undefined?kind+' '+value:undefined} aria-hidden={value===undefined?true:undefined}>
  <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
   {kind==='cost'&&<><path d="M50 6 86 25 94 64 68 93 30 93 6 64 14 25Z" strokeWidth="3.5"/>{inkable&&<><path d="M50 2 C77 6 94 24 98 50 C94 76 76 94 50 98 C24 94 6 76 2 50 C6 24 24 6 50 2Z" strokeWidth="2.5"/><path d="M8 36 27 9 61 5 M94 36 90 70 64 94 M36 94 10 70 6 51" strokeWidth="2.5"/></>}</>}
   {kind==='strength'&&<><polygon points={sun} strokeWidth="2.8"/><circle cx="50" cy="50" r="33.5" strokeWidth="3.2"/></>}
   {kind==='willpower'&&<><path d="M50 6 Q69 12 90 10 L88 55 Q83 75 50 96 Q17 75 12 55 L10 10 Q31 12 50 6Z" strokeWidth="3.2"/><path d="M50 15 Q68 21 81 19 L79 53 Q74 70 50 85 Q26 70 21 53 L19 19 Q32 21 50 15Z" strokeWidth="2"/></>}
   {kind==='movement'&&<path d="M50 5 89 24 89 67 50 95 11 67 11 24Z M12 24 50 43 89 24" strokeWidth="3"/>}
   {kind==='lore'&&<path d="M50 4 Q62 34 96 50 Q62 66 50 96 Q38 66 4 50 Q38 34 50 4Z" strokeWidth="7"/>}
  </g>
  {kind==='lore'&&<path d="M50 28 Q57 44 72 50 Q57 56 50 72 Q43 56 28 50 Q43 44 50 28Z" fill="currentColor"/>}
  {value!==undefined&&<text className="sl-emblem-number" x="50" y={kind==='willpower'?49:51} dominantBaseline="central" textAnchor="middle" fontSize={value.length>2?34:value.length>1?43:58} fontWeight="800" fill="currentColor">{value}</text>}
 </svg>;
}
function Field({zone,kind,children}:{zone:Zone;kind:string;children:ReactNode}){
 const fixed=['cost','stats','movement','lore'].includes(kind);
 return <div className={'sl-zone sl-'+kind} style={{left:zone[0]+'%',top:zone[1]+'%',width:zone[2]+'%',height:zone[3]+'%'}}><div className="sl-content" data-sl-fit={fixed?undefined:true}>{children}</div></div>;
}
function Stat({kind,value,label}:{kind:'strength'|'willpower'|'movement';value:string;label:string}){
 return value!==''?<span className="sl-stat" aria-label={label+' '+value}><Emblem kind={kind} value={value}/></span>:null;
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
    {card.cost!==''&&<Field zone={layout.cost} kind="cost"><span className="sl-cost-emblem"><Emblem kind="cost" value={card.cost} inkable={info.inkable===true}/></span></Field>}
    <Field zone={layout.name} kind="name"><strong>{title.name}</strong>{title.subtitle&&<small>{title.subtitle}</small>}</Field>
    {layout.stats&&<Field zone={layout.stats} kind="stats">{kind==='other'?info.stats.filter(s=>s.label!=='Cost').map(s=><span key={s.label}>{s.label} {s.value}</span>):<><Stat kind="strength" value={get('Strength')} label="Strength"/><Stat kind="willpower" value={get('Willpower')} label="Willpower"/></>}</Field>}
    {layout.movement&&<Field zone={layout.movement} kind="movement"><Stat kind="movement" value={get('Movement')} label="Move cost"/></Field>}
    <Field zone={layout.classification} kind="class"><div className="sl-inks">{card.colors.map(ink=><InkIcon key={ink} ink={ink}/>)}</div><span>{(classifications.length?classifications:info.types).join(' • ')}</span></Field>
    <Field zone={layout.rules} kind="rules"><div className="sl-abilities">{rules.split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}{info.keywords.length>0&&<p>{info.keywords.join(' · ')}</p>}</div>{card.attributes.Flavor&&<><div className="sl-ornament-divider" aria-hidden="true"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 6H13L19 2 25 6 31 2 37 6H200 M13 6L19 10 25 6 31 10 37 6" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg></div><em>{card.attributes.Flavor}</em></>}</Field>
    {layout.lore&&lore>0&&<Field zone={layout.lore} kind="lore"><div className="sl-lore-stack" aria-label={'Lore '+lore}>{Array.from({length:lore},(_,i)=><Emblem key={i} kind="lore"/>)}</div></Field>}
    <Field zone={layout.footer} kind="footer"><span>{card.attributes.Artist&&<>{card.attributes.Artist}<br/></>}{card.number}{card.attributes.SetTotal?'/'+card.attributes.SetTotal:''} · {card.attributes.Language||'EN'} · {card.attributes['Set Code']}</span>{card.game==='lorcana'&&card.rarity&&<RarityIcon rarity={card.rarity}/>}<span>{card.game==='lorcana'?'Disney Lorcana':info.rarity}</span></Field>
   </div>
  </div>
 </div>;
}
