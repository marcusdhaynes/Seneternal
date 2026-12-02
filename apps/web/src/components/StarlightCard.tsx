import {useId,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import type {CatalogCard} from '../lib/tcgCatalog';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {STARLIGHT_TEMPLATES,starlightTemplate,starlightFrame,emblemDigitLayout,INKABLE_COST_EROSION,type Zone} from '../lib/starlightTemplates';
import {StarlightInkCrest,RarityIcon} from './LorcanaIcons';
import {CARD_SYMBOL_PATHS} from '../lib/cardSymbolPaths';
function Emblem({kind,value,inkable=false}:{kind:'cost'|'strength'|'willpower'|'lore'|'movement';value?:string;inkable?:boolean}){
 const number=useRef<SVGTextElement>(null);
 const thinId='sl-cost-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const digit=emblemDigitLayout(kind,value??'',inkable);
 useLayoutEffect(()=>{
  const el=number.current;if(!el)return;
  const center=()=>{
   el.removeAttribute('transform');
   const b=el.getBBox();
   if(b.width>0&&b.height>0)el.setAttribute('transform','translate('+(digit.x-b.x-b.width/2)+' '+(digit.y-b.y-b.height/2)+')');
  };
  center();
  let alive=true;void document.fonts?.ready.then(()=>{if(alive)center();});
  return()=>{alive=false;};
 },[value,digit.x,digit.y,digit.size,digit.weight]);
 return <svg className="sl-emblem" viewBox="0 0 100 100" role={value!==undefined?'img':undefined} aria-label={value!==undefined?kind+' '+value:undefined} aria-hidden={value===undefined?true:undefined}>
  {kind==='cost'&&inkable&&<defs><filter id={thinId} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110" colorInterpolationFilters="sRGB"><feMorphology in="SourceGraphic" operator="erode" radius={INKABLE_COST_EROSION}/></filter></defs>}
  <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" filter={kind==='cost'&&inkable?'url(#'+thinId+')':undefined}>
   {kind==='cost'&&<>{!inkable&&<path d={CARD_SYMBOL_PATHS.cost} fill="#fff" fillRule="evenodd" stroke="none"/>}{inkable&&<><path className="sl-inkable-reference" transform="translate(0 7.33) scale(.206612)" fill="#fff" fillRule="evenodd" stroke="none" d="M54 290L58 301L76 330L106 362L138 385L167 399L192 407L223 412L260 412L291 407L316 399L348 383L361 351L369 312L368 291L250 360L241 374L233 360L184 331L151 330L126 324L95 312Z M0 208L23 223L38 237L40 251L47 275L79 295L113 311L138 319L167 323L154 313L108 287L95 275L61 233L49 212L36 183L14 200Z M377 134L376 195L392 206L376 217L377 314L370 350L362 373L377 362L408 328L420 310L435 278L435 260L432 238L425 208L418 190L402 161L391 147Z M301 84L300 85L319 97L342 103L362 113L379 125L397 142L413 163L426 188L434 211L442 251L445 237L468 217L483 209L460 193L445 178L441 152L431 124L423 112L398 98L369 88L337 83Z M241 60L115 136L115 281L239 355L244 355L367 282L368 136Z M241 80L350 144L352 147L352 270L345 276L243 336L238 335L133 273L131 270L131 147L161 127Z M194 5L153 19L133 30L105 51L87 69L68 94L52 124L40 161L40 171L50 196L64 223L76 241L105 274L107 273L107 216L92 206L107 195L107 132L124 120L132 92L147 63L165 38L195 7Z M134 115L235 55L241 42L243 43L248 55L287 78L308 75L342 75L381 83L417 98L399 72L377 50L347 28L330 19L295 6L263 0L214 1L205 8L168 47L150 74L138 99Z"/></>}</>}
   {kind!=='cost'&&<path d={CARD_SYMBOL_PATHS[kind]} fill="#fff" fillRule="evenodd" stroke="none"/>}
  </g>
  {value!==undefined&&<text className={'sl-emblem-number'+(kind==='cost'?' sl-cost-number':'')+(kind==='willpower'||kind==='movement'?' sl-number-on-fill':'')} ref={number} x={digit.x} y={digit.y} dominantBaseline="central" textAnchor="middle" fontSize={digit.size} fontWeight={digit.weight} fill={kind==='willpower'||kind==='movement'?'#12091f':'#fff'}>{value}</text>}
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
    if(!Number.isFinite(base)||base<=0||host.clientHeight<2||host.clientWidth<2)continue;
    const fits=()=>field.scrollHeight<=host.clientHeight+1&&field.scrollWidth<=host.clientWidth+1;
    if(fits())continue;
    // Never let a temporarily zero-size or over-constrained field shrink into invisibility.
    const minimum=Math.min(base,Math.max(4,base*.65));
    field.style.fontSize=minimum+'px';
    if(!fits())continue;
    let lo=minimum,hi=base;
    for(let i=0;i<12;i++){const mid=(lo+hi)/2;field.style.fontSize=mid+'px';if(fits())lo=mid;else hi=mid;}
    field.style.fontSize=lo+'px';
   }
  };
  let frameId=0;const schedule=()=>{cancelAnimationFrame(frameId);frameId=requestAnimationFrame(fit);};
  fit();const observer=new ResizeObserver(schedule);observer.observe(el);
  return()=>{observer.disconnect();cancelAnimationFrame(frameId);};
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
    <Field zone={layout.classification} kind="class"><span>{(classifications.length?classifications:info.types).join(' • ')}</span></Field>
    {!!card.colors.length&&<div className="sl-crest-zone" style={{left:layout.crest[0]+'%',top:layout.crest[1]+'%',width:layout.crest[2]+'%',height:layout.crest[3]+'%'}}>{card.colors.map(ink=><StarlightInkCrest key={ink} ink={ink}/>)}</div>}
    <Field zone={layout.rules} kind="rules"><div className="sl-abilities">{rules.split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}{info.keywords.length>0&&<p>{info.keywords.join(' · ')}</p>}</div>{card.attributes.Flavor&&<><div className="sl-ornament-divider" aria-hidden="true"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 6H13L19 2 25 6 31 2 37 6H200 M13 6L19 10 25 6 31 10 37 6" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg></div><em>{card.attributes.Flavor}</em></>}</Field>
    {layout.lore&&lore>0&&<Field zone={layout.lore} kind="lore"><div className="sl-lore-stack" aria-label={'Lore '+lore}>{Array.from({length:lore},(_,i)=><Emblem key={i} kind="lore"/>)}</div></Field>}
    <Field zone={layout.footer} kind="footer"><span>{card.attributes.Artist&&<>{card.attributes.Artist}<br/></>}{card.number}{card.attributes.SetTotal?'/'+card.attributes.SetTotal:''} · {card.attributes.Language||'EN'} · {card.attributes['Set Code']}</span>{card.game==='lorcana'&&card.rarity&&<RarityIcon rarity={card.rarity}/>}<span>{card.game==='lorcana'?'Disney Lorcana':info.rarity}</span></Field>
   </div>
  </div>
 </div>;
}
