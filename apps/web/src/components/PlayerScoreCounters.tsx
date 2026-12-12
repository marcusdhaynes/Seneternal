import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import {SCORE_CONTROL_SURFACES} from '../lib/ScoreOrbControls';
import {TCG_MAT_WIDTH,TCG_MAT_HEIGHT,type GameState} from '@seneternal/core';

type Point={x:number;y:number};
type SurfacePoint=Point&{z?:number};
type Props={state:GameState;seat:number;readonly:boolean;project:(seat:number,p:SurfacePoint)=>Point|null;unproject:(seat:number,p:Point)=>Point|null;onAction:(payload:Record<string,unknown>)=>void;onPreview:(p:{seat:number;x:number;y:number}|null)=>void};
// The wooden plinth is 46 world units deep. Its inner edge must meet the
// top edge of the mat exactly, without a gap or an overlapping footprint.
export const SCORE_ANCHOR={x:0,y:-TCG_MAT_HEIGHT/2-23};
export function scoreLocalPosition(score:{x?:number;y?:number}|undefined):Point{
 const x=score?.x??SCORE_ANCHOR.x,y=score?.y??SCORE_ANCHOR.y;
 // Migrate the previous default snap point while retaining custom placements.
 return x===0&&y===-TCG_MAT_HEIGHT/2-38?SCORE_ANCHOR:{x,y};
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const pos=(p:Point):Point=>{
 const x=clamp(p.x,-TCG_MAT_WIDTH/2,TCG_MAT_WIDTH/2),y=clamp(p.y,-TCG_MAT_HEIGHT/2-100,TCG_MAT_HEIGHT/2);
 return Math.hypot(x-SCORE_ANCHOR.x,y-SCORE_ANCHOR.y)<90?SCORE_ANCHOR:{x,y};
};
export default function PlayerScoreCounters(props:Props){
 const latest=useRef(props);latest.current=props;
 const refs=useRef(new Map<number,HTMLDivElement>()),drag=useRef<{seat:number;point:Point}|null>(null);
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState('');
 const cancelled=useRef(false),suppressReset=useRef(false);
 const own=props.state.playerScores?.[props.seat];
 useLayoutEffect(()=>{
  let frame=0;
  const paint=()=>{
   const p=latest.current;
   for(const [s,el] of refs.current){
    const v=p.state.playerScores?.[s],local=drag.current?.seat===s?drag.current.point:scoreLocalPosition(v);
    // Each tab is projected from its own point on the wooden counter,
    // not from a floating panel below the orb. The flat-camera fallback
    // places the tabs on the corresponding top surfaces.
    const center=p.project(s,{x:local.x,y:local.y+19.5,z:20});
    const up=p.project(s,{x:local.x,y:local.y+19.5,z:30});
    const right=p.project(s,{x:local.x+10,y:local.y+19.5,z:20});
    if(!center||!up||!right){el.hidden=true;continue;}el.hidden=false;
    const vx={x:(right.x-center.x)/10,y:(right.y-center.y)/10};
    const vy={x:(center.x-up.x)/10,y:(center.y-up.y)/10};
    const front=Math.abs(vx.x*vy.y-vx.y*vy.x)>Math.hypot(vx.x,vx.y)**2*.20;
    for(const tab of SCORE_CONTROL_SURFACES){
     const node=el.querySelector<HTMLElement>('[data-score-tab="'+tab.key+'"]');if(!node)continue;
     const at=(x:number,y:number)=>p.project(s,front?{x:local.x+tab.x+x,y:local.y+tab.y+.4,z:tab.z-y}:{x:local.x+tab.x+x,y:local.y+tab.flatY+y,z:tab.z});
     const q=at(-tab.w/2,-tab.h/2),u=at(tab.w/2,-tab.h/2),v=at(-tab.w/2,tab.h/2);
     if(!q||!u||!v){node.style.visibility='hidden';continue;}
     const transform='matrix('+[(u.x-q.x)/tab.w,(u.y-q.y)/tab.w,(v.x-q.x)/tab.h,(v.y-q.y)/tab.h,q.x,q.y].join(',')+')';
     if(node.style.transform!==transform)node.style.transform=transform;
     node.style.visibility='visible';
    }
    el.style.visibility='visible';
   }
   frame=requestAnimationFrame(paint);
  };
  paint();return()=>cancelAnimationFrame(frame);
 },[]);
 const start=(e:PointerEvent<HTMLButtonElement>)=>{
  if(e.button!==0||props.readonly)return;e.stopPropagation();suppressReset.current=false;
  const handle=e.currentTarget,id=e.pointerId,s=props.seat;
  const v=latest.current.state.playerScores?.[s],initial=scoreLocalPosition(v);
  const point=latest.current.unproject(s,{x:e.clientX,y:e.clientY});if(!point)return;
  const dx=initial.x-point.x,dy=initial.y-point.y,startX=e.clientX,startY=e.clientY;let moved=false;
  drag.current={seat:s,point:initial};try{handle.setPointerCapture(id);}catch{}
  const move=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id)return;event.preventDefault();event.stopPropagation();
   const p=latest.current.unproject(s,{x:event.clientX,y:event.clientY});if(!p)return;
   if(!moved&&Math.hypot(event.clientX-startX,event.clientY-startY)<4)return;
   moved=true;suppressReset.current=true;drag.current={seat:s,point:pos({x:p.x+dx,y:p.y+dy})};latest.current.onPreview({seat:s,...drag.current.point});
  };
  const end=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id)return;
   if(event.type==='pointerup')move(event);
   const p=drag.current?.point;drag.current=null;latest.current.onPreview(null);
   handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);
   if(moved&&p&&event.type==='pointerup')latest.current.onAction({seat:s,action:'move',...p});
   if(event.type==='pointercancel')suppressReset.current=true;
   // Pointer-up is authoritative even when capture or preventDefault
   // suppresses a synthetic click. A drag never resets the score.
   if(!moved&&event.type==='pointerup'){reset();suppressReset.current=true;}
   try{if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);}catch{}
   
  };
  handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
 };
 const commitUnit=()=>{if(cancelled.current){cancelled.current=false;setEditing(false);return;}const unit=Number(draft);if(Number.isSafeInteger(unit)&&unit>=0&&unit<=999999&&unit!==(own?.unit??1))props.onAction({seat:props.seat,action:'unit',unit});setEditing(false);};
 const reset=()=>{if(suppressReset.current){suppressReset.current=false;return;}cancelled.current=true;setDraft('');setEditing(false);props.onAction({seat:props.seat,action:'reset'});};
 return <div className="seneternal-score-layer" aria-label="Player score counters">
  {[props.seat].map(s=>{
   const local=s===props.seat,editable=local&&!props.readonly;if(!editable)return null;
   return <div key={s} ref={n=>{if(n)refs.current.set(s,n);else refs.current.delete(s);}} data-score-seat={s} className={'seneternal-player-score'+(local?' is-local':'')} onPointerDown={e=>e.stopPropagation()}>
    {editable&&<div className="seneternal-score-buttons">
     <button type="button" data-score-tab="minus" title="Decrease score" aria-label="Decrease player score" onClick={()=>props.onAction({seat:s,action:'adjust',direction:-1})}>−</button>
     <input data-score-tab="unit" aria-label="Score adjustment unit" title="Type the amount to add or subtract" type="text" inputMode="numeric" maxLength={6} value={editing?draft:(own?.unit??1)?String(own?.unit??1):''} onFocus={e=>{cancelled.current=false;setDraft((own?.unit??1)?String(own?.unit??1):'');setEditing(true);e.currentTarget.select();}} onChange={e=>setDraft(e.target.value.replace(/[^0-9]/g,''))} onBlur={commitUnit} onKeyDown={e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}if(e.key==='Escape'){e.preventDefault();cancelled.current=true;e.currentTarget.blur();}}}/>
     <button type="button" data-score-tab="plus" title="Increase score" aria-label="Increase player score" onClick={()=>props.onAction({seat:s,action:'adjust',direction:1})}>+</button>
     <button type="button" data-score-tab="reset" title="Reset score and increment · drag to move counter" aria-label="Reset player score and increment" onPointerDown={start} onClick={e=>{if(e.detail===0){suppressReset.current=false;reset();}}}>↺</button>
    </div>}
   </div>;
  })}
 </div>;
}
