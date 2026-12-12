import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import {TCG_MAT_WIDTH,TCG_MAT_HEIGHT,type GameState} from '@seneternal/core';

type Point={x:number;y:number};
type Props={state:GameState;seat:number;readonly:boolean;project:(seat:number,p:Point)=>Point|null;unproject:(seat:number,p:Point)=>Point|null;onAction:(payload:Record<string,unknown>)=>void};
export const SCORE_ANCHOR={x:0,y:-TCG_MAT_HEIGHT/2-38};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const pos=(p:Point):Point=>{
 const x=clamp(p.x,-TCG_MAT_WIDTH/2,TCG_MAT_WIDTH/2),y=clamp(p.y,-TCG_MAT_HEIGHT/2-100,TCG_MAT_HEIGHT/2);
 return Math.hypot(x-SCORE_ANCHOR.x,y-SCORE_ANCHOR.y)<90?SCORE_ANCHOR:{x,y};
};
const name=(s:number)=>'P'+String(s+1).padStart(2,'0');
export default function PlayerScoreCounters(props:Props){
 const latest=useRef(props);latest.current=props;
 const refs=useRef(new Map<number,HTMLDivElement>()),drag=useRef<{seat:number;point:Point}|null>(null);
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState('1');
 const own=props.state.playerScores?.[props.seat];
 useLayoutEffect(()=>{
  let frame=0;
  const paint=()=>{
   const p=latest.current;
   for(const [s,el] of refs.current){
    const v=p.state.playerScores?.[s],local=drag.current?.seat===s?drag.current.point:{x:v?.x??SCORE_ANCHOR.x,y:v?.y??SCORE_ANCHOR.y};
    const pt=p.project(s,local);
    if(!pt||!Number.isFinite(pt.x)||!Number.isFinite(pt.y)){el.style.visibility='hidden';continue;}
    const transform='translate3d('+pt.x+'px,'+pt.y+'px,0) translate(-50%,'+(s===p.seat?'-31px':'-21px')+')';
    if(el.style.transform!==transform)el.style.transform=transform;
    el.style.visibility='visible';
   }
   frame=requestAnimationFrame(paint);
  };
  paint();return()=>cancelAnimationFrame(frame);
 },[]);
 const start=(e:PointerEvent<HTMLButtonElement>)=>{
  if(e.button!==0||props.readonly)return;e.preventDefault();e.stopPropagation();
  const handle=e.currentTarget,id=e.pointerId,s=props.seat;
  const v=latest.current.state.playerScores?.[s],initial={x:v?.x??SCORE_ANCHOR.x,y:v?.y??SCORE_ANCHOR.y};
  const point=latest.current.unproject(s,{x:e.clientX,y:e.clientY});if(!point)return;
  const dx=initial.x-point.x,dy=initial.y-point.y;let moved=false;
  drag.current={seat:s,point:initial};try{handle.setPointerCapture(id);}catch{}
  const move=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id)return;event.preventDefault();event.stopPropagation();
   const p=latest.current.unproject(s,{x:event.clientX,y:event.clientY});if(!p)return;
   if(!moved&&Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)<4)return;
   moved=true;drag.current={seat:s,point:pos({x:p.x+dx,y:p.y+dy})};
  };
  const end=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id)return;
   if(event.type==='pointerup')move(event);
   const p=drag.current?.point;drag.current=null;
   handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);
   if(moved&&p&&event.type==='pointerup')latest.current.onAction({seat:s,action:'move',...p});
   
  };
  handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
 };
 const commitUnit=()=>{const unit=Number(draft);if(Number.isSafeInteger(unit)&&unit>=1&&unit<=999999)props.onAction({seat:props.seat,action:'unit',unit});setEditing(false);};
 return <div className="seneternal-score-layer" aria-label="Player score counters">
  {Array.from({length:12},(_,s)=>{
   const score=props.state.playerScores?.[s],local=s===props.seat,editable=local&&!props.readonly;
   return <div key={s} ref={n=>{if(n)refs.current.set(s,n);else refs.current.delete(s);}} data-score-seat={s} className={'seneternal-player-score'+(local?' is-local':'')} onPointerDown={e=>e.stopPropagation()}>
    {editable&&<button className="seneternal-score-grip" type="button" title="Drag score counter; double-click to reset to the top center" aria-label={'Move '+name(s)+' score counter'} onPointerDown={start} onDoubleClick={()=>props.onAction({seat:s,action:'move',...SCORE_ANCHOR})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();props.onAction({seat:s,action:'move',...SCORE_ANCHOR});}}}><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{[8,16].flatMap(y=>[5,12,19].map(x=><circle key={x+':'+y} cx={x} cy={y} r="1.8"/>))}</svg></button>}
    <div className="seneternal-score-face" aria-label={name(s)+' score '+(score?.value??0)}><small>{name(s)}</small><strong style={{fontSize:String(score?.value??0).length>5?(local?10:8):String(score?.value??0).length>3?(local?15:11):undefined}}>{score?.value??0}</strong></div>
    {editable&&<div className="seneternal-score-buttons">
     <button type="button" title="Decrease score" aria-label="Decrease player score" onClick={()=>props.onAction({seat:s,action:'adjust',direction:-1})}>−</button>
     {editing?<input aria-label="Score adjustment unit" type="number" min="1" max="999999" autoFocus value={draft} onChange={e=>setDraft(e.target.value)} onBlur={commitUnit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}if(e.key==='Escape'){e.preventDefault();setEditing(false);}}}/>:<button type="button" title="Set score adjustment unit" aria-label="Set score adjustment unit" onClick={()=>{setDraft(String(own?.unit??1));setEditing(true);}}>×{own?.unit??1}</button>}
     <button type="button" title="Increase score" aria-label="Increase player score" onClick={()=>props.onAction({seat:s,action:'adjust',direction:1})}>+</button>
    </div>}
   </div>;
  })}
 </div>;
}
