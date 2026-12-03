import {memo,useLayoutEffect,useMemo,useRef,type CSSProperties,type ReactNode} from 'react';
import type {CatalogCard} from '../lib/tcgCatalog';
import {cardInfo,splitCardName} from '../lib/cardPresentation';
import {STARLIGHT_TEMPLATES,starlightTemplate,emblemDigitLayout,type Zone} from '../lib/starlightTemplates';
import {StarlightInkCrest,RarityIcon} from './LorcanaIcons';
import {CARD_SYMBOL_PATHS} from '../lib/cardSymbolPaths';
import {centerCostGlyph,splitExertText} from '../lib/starlightGlyphs';
import {costNumeral} from '../lib/costNumeral';
function RulesText({text}:{text:string}){
 return <>{splitExertText(text).map((part,i)=>part.exert?<svg key={i} className="sl-exert-symbol" viewBox="12 12 200 229" role="img" aria-label="Exert"><path fill="currentColor" fillRule="evenodd" d="M108 14L105 15L95 22L90 24L80 31L57 44L52 48L24 64L17 70L14 77L14 176L16 179L16 181L22 187L31 192L36 196L39 197L44 201L47 202L52 206L70 216L75 220L85 225L104 237L107 238L116 238L127 232L142 222L145 221L150 217L153 216L158 212L179 200L184 196L192 192L197 188L203 185L207 180L209 176L209 75L203 66L192 60L187 56L179 52L164 42L161 41L159 39L156 38L151 34L146 32L119 15L116 14Z M118 30L146 46L151 50L159 54L164 58L167 59L172 63L175 64L183 70L192 75L197 81L197 86L194 93L192 95L188 104L186 106L183 113L177 122L174 129L162 148L151 159L135 167L130 167L129 168L117 167L106 162L98 154L94 147L93 141L92 140L92 131L94 125L98 118L103 113L112 108L124 107L126 109L119 123L116 127L169 115L147 67L137 88L134 88L129 86L111 86L107 88L104 88L89 96L78 108L73 118L71 124L71 127L70 128L70 145L71 146L71 149L74 158L81 170L94 182L102 186L108 188L111 188L112 189L130 189L131 188L135 188L141 186L146 183L148 184L121 217L117 221L111 223L101 219L99 217L96 216L94 214L91 213L89 211L86 210L84 208L81 207L79 205L76 204L74 202L71 201L69 199L66 198L51 188L35 179L32 176L30 172L30 168L51 126L53 124L63 104L65 102L67 97L69 95L71 90L73 88L83 70L108 33L112 30Z"/></svg>:part.text)}</>;
}
export function Emblem({kind,value,inkable=false}:{kind:'cost'|'strength'|'willpower'|'lore'|'movement';value?:string;inkable?:boolean}){
 const number=useRef<SVGTextElement>(null);
 const digit=emblemDigitLayout(kind,value??'',inkable);
 const numeral=kind==='cost'&&value!==undefined?costNumeral(value,digit.size,inkable):null;
 useLayoutEffect(()=>{
  const el=number.current;if(!el)return;
  const center=()=>{
   if(kind==='cost'&&centerCostGlyph(el,digit.x,digit.y))return;
   el.removeAttribute('transform');
   const b=el.getBBox();
   if(b.width>0&&b.height>0)el.setAttribute('transform','translate('+(digit.x-b.x-b.width/2)+' '+(digit.y-b.y-b.height/2)+')');
  };
  center();
  // SVG viewBox coordinates are independent of the displayed card size.
  // Re-centering every emblem on every divider frame is unnecessary.
  let alive=true;
  void document.fonts?.ready.then(()=>{if(alive)center();});
  return()=>{alive=false;};
 },[kind,value,digit.x,digit.y,digit.size,digit.weight]);
 return <svg className="sl-emblem" viewBox="0 0 100 100" role={value!==undefined?'img':undefined} aria-label={value!==undefined?kind+' '+value:undefined} aria-hidden={value===undefined?true:undefined}>
  <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
   {kind==='cost'&&<>{!inkable&&<path d={CARD_SYMBOL_PATHS.cost} fill="#fff" fillRule="evenodd" stroke="none"/>}{inkable&&<><path className="sl-inkable-reference" transform="translate(.71 6.91) scale(.775)" fill="#fff" fillRule="evenodd" stroke="none" d="M63.6 16.5 97.6 36.1V75.2L63.6 94.8 29.7 75.2V36.1Z M63.6 20.2 94.4 38V73.3L63.6 91.1 32.9 73.3V38Z M66.4 96.5 97 78.8a.6.6 0 0 1 .9.6c-.6 5.4-2.9 19.9-8.5 24.8-.9.7-1.7 1.6-2.8 2.1a55 55 0 0 1-23 5h-.3a55.7 55.7 0 0 1-50-32 1 1 0 0 1 1.4-1.3 82 82 0 0 0 33.4 11.4c.7 0 1.3.2 1.8.5l11.6 7s1 3.5 1.9 4.6c0 0 .5-2.2 3-5zM100 52.2a.6.6 0 0 1-.3-.5V39.4a.6.6 0 0 1 1-.5c5 2.9 16 15 14.1 38 0 .5 0 .8-.2 1.2A55.9 55.9 0 0 1 98 99.4a.8.8 0 0 1-1.2-1 54 54 0 0 0 3.6-22v-18a391 391 0 0 1 4.4-3.7c-.7-.2-3.2-1.4-4.8-2.5zM10 70.1c-.5-1.9-1-3.7-1.2-5.7-1.2-4-6.3-7.4-8.4-8.6a.5.5 0 0 1 0-1c5.5-2.3 7.7-6 8.1-6.7A76 76 0 0 0 27 75.8v.5c0 .4.1.7.4.8l15 7.7V86h-.1A61 61 0 0 1 9.9 70.1zM27.6 60v11.3c0 .3-.1.5-.4.6s-1.2-.3-1.4-.5c-1.7-1.8-4.4-5.3-9-12.2a36.1 36.1 0 0 1-6.5-19.3 55.8 55.8 0 0 1 40-38.3.5.5 0 0 1 .5.9 50.6 50.6 0 0 0-18 29.6L28 34.4a1 1 0 0 0-.4.8V52a20 20 0 0 1-5.3 2.5s4 3.2 5.2 5.5zm72.8-25a1 1 0 0 0-.5-.8L79.8 22.5a.3.3 0 0 1 .1-.6c20.6-1.1 30.1 5.8 33.5 9l.4.7c2.5 5 4.1 10.5 5 16.3 0 0 2 4.3 8.2 7a.5.5 0 0 1 0 .9c-2.1 1.2-7.2 4.5-8.4 8.6a1 1 0 0 1-1.9 0c0-1.8-.2-3.7-.4-5.8A36.9 36.9 0 0 0 100.4 35zM61.6 14.7 36.4 29a.3.3 0 0 1-.4-.3C39 13.7 52.5 4.4 55.8 2L58.5.3l.6-.1 4.5-.2h.4a55.6 55.6 0 0 1 46.6 25.8v.4a66.9 66.9 0 0 0-36.1-6.8l-8.2-4.7c-1.7-1.9-2.7-5.4-2.7-5.4-1.4 1.1-2 5.4-2 5.4z"/></>}</>}
   {kind!=='cost'&&<path d={CARD_SYMBOL_PATHS[kind]} fill="#fff" fillRule="evenodd" stroke="none"/>}
  </g>
  {numeral&&<g className="sl-cost-vector-number" fill="#fff" stroke="none" transform={numeral.transform} aria-hidden="true">{numeral.paths.map((p,i)=><path key={i} d={p.d} transform={'translate('+p.offset+' 0)'}/>)}</g>}
  {value!==undefined&&!numeral&&<text className={'sl-emblem-number'+(kind==='cost'?' sl-cost-number':'')+(kind==='willpower'||kind==='movement'?' sl-number-on-fill':'')} ref={number} x={digit.x} y={digit.y} dominantBaseline="central" textAnchor="middle" fontSize={digit.size} fontWeight={digit.weight} fill={kind==='willpower'||kind==='movement'?'#12091f':'#fff'}>{value}</text>}
 </svg>;
}
function Field({zone,kind,children}:{zone:Zone;kind:string;children:ReactNode}){
 const fixed=['cost','stats','movement','lore'].includes(kind);
 return <div className={'sl-zone sl-'+kind} style={{left:zone[0]+'%',top:zone[1]+'%',width:zone[2]+'%',height:zone[3]+'%'}}><div className="sl-content" data-sl-fit={fixed?undefined:true}>{children}</div></div>;
}
function Stat({kind,value,label}:{kind:'strength'|'willpower'|'movement';value:string;label:string}){
 return value!==''?<span className="sl-stat" aria-label={label+' '+value}><Emblem kind={kind} value={value}/></span>:null;
}
export const StarlightCard=memo(function StarlightCard({card,imageAspect}:{card:CatalogCard;imageAspect:number}){
 const info=useMemo(()=>cardInfo(card),[card]),title=splitCardName(card.name),kind=starlightTemplate(card),layout=STARLIGHT_TEMPLATES[kind];
 const frame=useRef<HTMLDivElement>(null);
 const landscape=kind==='location',rotate=landscape&&imageAspect>0&&imageAspect<1;
 const ratio=imageAspect|| (landscape?7/5:5/7);
 const get=(label:string)=>info.stats.find(s=>s.label===label)?.value??'';
 const lore=Math.max(0,Math.min(20,Number(get('Lore'))||0));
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
    const parentSize=parseFloat(getComputedStyle(host).fontSize)||base;
    field.style.fontSize=minimum+'px';
    if(!fits()){field.style.fontSize=(minimum/parentSize)+'em';continue;}
    let lo=minimum,hi=base;
    for(let i=0;i<12;i++){const mid=(lo+hi)/2;field.style.fontSize=mid+'px';if(fits())lo=mid;else hi=mid;}
    field.style.fontSize=(lo/parentSize)+'em';
   }
  };
  const builder=el.closest('.tcg-builder');
  const resizing=()=>!!el.closest('.tcgb-resizing');
  let frameId=0;const schedule=()=>{
   cancelAnimationFrame(frameId);
   if(resizing())return;
   frameId=requestAnimationFrame(()=>{if(!resizing())fit();});
  };
  schedule();const observer=new ResizeObserver(schedule);observer.observe(el);
  builder?.addEventListener('tcgb-split-settled',schedule);
  return()=>{builder?.removeEventListener('tcgb-split-settled',schedule);observer.disconnect();cancelAnimationFrame(frameId);};
 },[card,ratio]);
 const classifications=kind==='character'?info.classifications:info.types;
 const rules=info.rules;
 return <div className="tcgb-starlight-card" aria-label={card.name+' card information'}>
  <div className="sl-registered-frame" style={{'--sl-image-ratio':ratio} as CSSProperties}>
   <div className={'sl-template sl-template-'+kind+(rotate?' sl-rotate-location':'')} ref={frame} data-template={kind}>
    {card.cost!==''&&<Field zone={layout.cost} kind="cost"><span className="sl-cost-emblem"><Emblem kind="cost" value={card.cost} inkable={info.inkable===true}/></span></Field>}
    <Field zone={layout.name} kind="name"><strong>{title.name}</strong>{title.subtitle&&<small>{title.subtitle}</small>}</Field>
    {layout.stats&&<Field zone={layout.stats} kind="stats">{kind==='other'?info.stats.filter(s=>s.label!=='Cost').map(s=><span key={s.label}>{s.label} {s.value}</span>):<><Stat kind="strength" value={get('Strength')} label="Strength"/><Stat kind="willpower" value={get('Willpower')} label="Willpower"/></>}</Field>}
    {layout.movement&&<Field zone={layout.movement} kind="movement"><Stat kind="movement" value={get('Movement')} label="Move cost"/></Field>}
    <Field zone={layout.classification} kind="class"><span>{(classifications.length?classifications:info.types).join(' • ')}</span></Field>
    {!!card.colors.length&&<div className="sl-crest-zone" style={{left:layout.crest[0]+'%',top:layout.crest[1]+'%',width:layout.crest[2]+'%',height:layout.crest[3]+'%'}}>{card.colors.map(ink=><StarlightInkCrest key={ink} ink={ink}/>)}</div>}
    <Field zone={layout.rules} kind="rules"><div className="sl-abilities">{rules.split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}><RulesText text={paragraph}/></p>)}{info.keywords.length>0&&<p><RulesText text={info.keywords.join(' · ')}/></p>}</div>{card.attributes.Flavor&&<><div className="sl-ornament-divider" aria-hidden="true"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 6H13L19 2 25 6 31 2 37 6H200 M13 6L19 10 25 6 31 10 37 6" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg></div><em><RulesText text={card.attributes.Flavor}/></em></>}</Field>
    {layout.lore&&lore>0&&<Field zone={layout.lore} kind="lore"><div className="sl-lore-stack" aria-label={'Lore '+lore}>{Array.from({length:lore},(_,i)=><Emblem key={i} kind="lore"/>)}</div></Field>}
    <Field zone={layout.footer} kind="footer"><span>{card.attributes.Artist&&<>{card.attributes.Artist}<br/></>}{card.number}{card.attributes.SetTotal?'/'+card.attributes.SetTotal:''} · {card.attributes.Language||'EN'} · {card.attributes['Set Code']}</span><span>{card.game==='lorcana'?'Disney Lorcana':info.rarity}</span></Field>
    {card.game==='lorcana'&&card.rarity&&<div className="sl-rarity-anchor" style={{top:(layout.footer[1]+layout.footer[3]/2)+'%',height:layout.footer[3]+'%'}} aria-label={card.rarity}><RarityIcon rarity={card.rarity}/></div>}
   </div>
  </div>
 </div>;
});
