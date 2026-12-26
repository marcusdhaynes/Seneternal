import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import {SCORE_CONTROL_SURFACES} from '../lib/ScoreOrbControls';
import {readScoreControlFrame} from '../lib/ScoreOrbScene';
import {isScoreHomeDrop,clampBattleScorePosition} from '../lib/scoreOrbDimensions';
import {TCG_MAT_HEIGHT,clampOverheadScorePosition,turnOrbCanClick,turnOrbStatus,type GameState,type PlayerScore,type ScorePositionView} from '@seneternal/core';

type Point={x:number;y:number};
type SurfacePoint=Point&{z?:number};
type Props={view:ScorePositionView;state:GameState;seat:number;readonly:boolean;project:(seat:number,p:SurfacePoint)=>Point|null;unproject:(seat:number,p:Point)=>Point|null;onAction:(payload:Record<string,unknown>)=>void;onPreview:(p:{seat:number;x:number;y:number}|null)=>void;isPresented:()=>boolean;resolveMove:(seat:number,from:Point,to:Point,gesture?:object)=>Point};
// The wooden plinth is 46 world units deep. Its inner edge must meet the
// top edge of the mat exactly, without a gap or an overlapping footprint.
export const SCORE_ANCHOR={x:0,y:-TCG_MAT_HEIGHT/2-23};
export function scoreLocalPosition(score:PlayerScore|undefined,view:ScorePositionView):Point{
 const x=(view==='overhead'?score?.overheadX:score?.x)??SCORE_ANCHOR.x,y=(view==='overhead'?score?.overheadY:score?.y)??SCORE_ANCHOR.y;
 return view==='overhead'?clampOverheadScorePosition({x,y}):clampBattleScorePosition({x,y},TCG_MAT_HEIGHT);
}
// The home magnet engages while dragging and persists on release.
export default function PlayerScoreCounters(props:Props){
 const latest=useRef(props);latest.current=props;
 const refs=useRef(new Map<number,HTMLDivElement>()),drag=useRef<{seat:number;point:Point}|null>(null);
 const pending=useRef<{seat:number;point:Point;prior:Point;expires:number}|null>(null);
 const cleanupDrag=useRef<(()=>void)|null>(null);
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState('');
 const cancelled=useRef(false),suppressReset=useRef(false);
 const own=props.state.playerScores?.[props.seat];
 useLayoutEffect(()=>{
  let frame=0;
  const paint=()=>{
   const p=latest.current;
   // Keep both the physical object and its controls at the dropped point
   // until the local reducer or authoritative online snapshot acknowledges it.
   const drop=pending.current;
   if(drop){
    const saved=scoreLocalPosition(p.state.playerScores?.[drop.seat],p.view);
    if(p.seat!==drop.seat||p.readonly||performance.now()>=drop.expires||
      Math.hypot(saved.x-drop.point.x,saved.y-drop.point.y)<.01||
      Math.hypot(saved.x-drop.prior.x,saved.y-drop.prior.y)>.01){
      pending.current=null;p.onPreview(null);
    }
   }
   // Project every control before writing any DOM geometry. Projection
   // reads canvas bounds; interleaving it with styles forces synchronous
   // layout on every tab, especially expensive on high-density renderers.
   const writes:(()=>void)[]=[];
   const style=(node:HTMLElement,key:'visibility'|'transform'|'left'|'top'|'width'|'height',value:string)=>writes.push(()=>{if(node.style[key]!==value)node.style[key]=value;});
   const hidden=(node:HTMLElement,value:boolean)=>writes.push(()=>{if(node.hidden!==value)node.hidden=value;});
   for(const [s,el] of refs.current){
    if(!p.isPresented()){hidden(el,true);continue;}
    const v=p.state.playerScores?.[s],local=drag.current?.seat===s?drag.current.point:pending.current?.seat===s?pending.current.point:scoreLocalPosition(v,p.view);
    // Each tab is projected from its own point on the wooden counter,
    // not from a floating panel below the orb. The flat-camera fallback
    // places the tabs on the corresponding top surfaces.
    const center=p.project(s,{x:local.x,y:local.y+19.5,z:20});
    const up=p.project(s,{x:local.x,y:local.y+19.5,z:30});
    const right=p.project(s,{x:local.x+10,y:local.y+19.5,z:20});
    if(!center||!up||!right){hidden(el,true);continue;}hidden(el,false);
    const vx={x:(right.x-center.x)/10,y:(right.y-center.y)/10};
    const vy={x:(center.x-up.x)/10,y:(center.y-up.y)/10};
    const host=el.closest<HTMLElement>('.pixi-host');
    const perspective=!!host&&(host.dataset.lockedBattle==='true'||!!host.dataset.projectedCamera);
    const physical=perspective&&host?readScoreControlFrame(host,s):undefined;
    const front=Math.abs(vx.x*vy.y-vx.y*vy.x)>Math.hypot(vx.x,vx.y)**2*.20;
    el.dataset.physicalControls=String(!!physical&&front);
    for(const tab of SCORE_CONTROL_SURFACES){
     const node=el.querySelector<HTMLElement>('[data-score-tab="'+tab.key+'"]');if(!node)continue;
     const at=(x:number,y:number)=>p.project(s,front?{x:local.x+tab.x+x,y:local.y+tab.y+.4,z:tab.z-y}:{x:local.x+tab.x+x,y:local.y+tab.flatY+y,z:tab.z});
     const [q,u,v]=physical&&front&&physical[tab.key]?physical[tab.key]:[at(-tab.w/2,-tab.h/2),at(tab.w/2,-tab.h/2),at(-tab.w/2,tab.h/2)];
     if(!q||!u||!v){style(node,'visibility','hidden');continue;}
     const transform='matrix('+[(u.x-q.x)/tab.w,(u.y-q.y)/tab.w,(v.x-q.x)/tab.h,(v.y-q.y)/tab.h,q.x,q.y].join(',')+')';
     style(node,'transform',transform);
     style(node,'visibility','visible');
    }
    const grab=el.querySelector<HTMLElement>('.seneternal-score-body-drag');
    if(grab){
     const a=p.project(s,{x:local.x-70,y:local.y-23,z:0}),b=p.project(s,{x:local.x+70,y:local.y+23,z:0}),orb=p.project(s,{x:local.x,y:local.y,z:89});
     if(a&&b&&orb){const width=Math.max(12,Math.hypot(b.x-a.x,b.y-a.y));style(grab,'left',(orb.x-width/2)+'px');style(grab,'top',Math.min(a.y,b.y,orb.y-width*.30)+'px');style(grab,'width',width+'px');style(grab,'height',(Math.max(a.y,b.y,orb.y+width*.30)-Math.min(a.y,b.y,orb.y-width*.30))+'px');style(grab,'visibility','visible');}else style(grab,'visibility','hidden');
    }
    style(el,'visibility','visible');
   }
   for(const write of writes)write();
   if(!eventPaint)frame=requestAnimationFrame(paint);
  };
  let eventPaint=false;
  const onPhysicalFrame=()=>{eventPaint=true;paint();eventPaint=false;};
  const host=Array.from(refs.current.values())[0]?.closest<HTMLElement>('.pixi-host');
  host?.addEventListener('seneternal-score-control-frame',onPhysicalFrame);
  paint();return()=>{host?.removeEventListener('seneternal-score-control-frame',onPhysicalFrame);cancelAnimationFrame(frame);cleanupDrag.current?.();pending.current=null;latest.current.onPreview(null);};
 },[]);
 const start=(e:PointerEvent<HTMLElement>)=>{
  if(e.button!==0||props.readonly||cleanupDrag.current)return;e.preventDefault();e.stopPropagation();suppressReset.current=false;
  const handle=e.currentTarget,id=e.pointerId,s=props.seat,nonce=props.state.turnOrb?.nonce??null,canTurn=turnOrbCanClick(props.state,s);
  const v=latest.current.state.playerScores?.[s],prior=scoreLocalPosition(v,props.view),initial=pending.current?.seat===s?pending.current.point:prior;
  pending.current=null;
  const point=latest.current.unproject(s,{x:e.clientX,y:e.clientY});if(!point)return;
  const dx=initial.x-point.x,dy=initial.y-point.y,startX=e.clientX,startY=e.clientY;let moved=false,held=false;
  let holdTimer:ReturnType<typeof setTimeout>|undefined;
  const wallGesture={};let docked=false;
  drag.current={seat:s,point:initial};try{handle.setPointerCapture(id);}catch{}
  const move=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id||held)return;event.preventDefault();event.stopPropagation();
   const p=latest.current.unproject(s,{x:event.clientX,y:event.clientY});if(!p)return;
   if(!moved&&Math.hypot(event.clientX-startX,event.clientY-startY)<4)return;
   moved=true;clearTimeout(holdTimer);suppressReset.current=true;
   const desired={x:p.x+dx,y:p.y+dy},from=drag.current?.point??initial;
   const near=isScoreHomeDrop(desired,SCORE_ANCHOR,q=>latest.current.project(s,{...q,z:89}),docked);
   const snapped=near?latest.current.resolveMove(s,from,SCORE_ANCHOR):null;
   docked=!!snapped&&Math.hypot(snapped.x-SCORE_ANCHOR.x,snapped.y-SCORE_ANCHOR.y)<.01;
   const next=docked?SCORE_ANCHOR:latest.current.resolveMove(s,from,desired,wallGesture);
   drag.current={seat:s,point:next};latest.current.onPreview({seat:s,...next});
  };
  const cleanup=()=>{
   clearTimeout(holdTimer);
   window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',end,true);window.removeEventListener('pointercancel',end,true);window.removeEventListener('blur',cancel);
   cleanupDrag.current=null;drag.current=null;
   try{if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);}catch{}
  };
  const cancel=()=>{cleanup();latest.current.onPreview(null);suppressReset.current=true;};
  const end=(event:globalThis.PointerEvent)=>{
   if(event.pointerId!==id)return;
   if(event.type!=='pointerup'){cancel();return;}
   move(event);
   const point=drag.current?.point;
   cleanup();
   if(moved&&point){
    pending.current={seat:s,point,prior,expires:performance.now()+5000};
    latest.current.onPreview({seat:s,...point});
    latest.current.onAction({seat:s,action:'move',view:props.view,...point});
   }else{
    latest.current.onPreview(null);
    if(handle.dataset.scoreTab==='reset'){reset();suppressReset.current=true;}else if(!held&&canTurn)latest.current.onAction({seat:s,action:'turn',handoff:'direct',nonce});
   }
  };
  // A projected control may temporarily be hidden/repainted during drag.
  // Window capture owns the entire gesture even if DOM capture is lost.
  cleanupDrag.current=cancel;
  if(handle.dataset.scoreTab!=='reset')holdTimer=setTimeout(()=>{if(!moved){held=true;latest.current.onAction({seat:s,action:'turn-reset',nonce});}},650);
  window.addEventListener('pointermove',move,{capture:true,passive:false});window.addEventListener('pointerup',end,true);window.addEventListener('pointercancel',end,true);window.addEventListener('blur',cancel);
 };
 const commitUnit=()=>{if(cancelled.current){cancelled.current=false;setEditing(false);return;}const unit=Number(draft);if(Number.isSafeInteger(unit)&&unit>=0&&unit<=999999&&unit!==(own?.unit??1))props.onAction({seat:props.seat,action:'unit',unit});setEditing(false);};
 const reset=()=>{if(suppressReset.current){suppressReset.current=false;return;}cancelled.current=true;setDraft('');setEditing(false);props.onAction({seat:props.seat,action:'reset'});};
 return <div className="seneternal-score-layer" aria-label="Player score counters">
  {[props.seat].map(s=>{
   const local=s===props.seat,editable=local&&!props.readonly;if(!editable)return null;
   return <div key={s} ref={n=>{if(n)refs.current.set(s,n);else refs.current.delete(s);}} data-score-seat={s} data-turn-orb-state={turnOrbStatus(props.state,s)} className={'seneternal-player-score'+(local?' is-local':'')} onPointerDown={e=>e.stopPropagation()}>
    <button type="button" className="seneternal-score-body-drag" aria-label="Move score counter" title="Click to claim or finish turn · hold to reset turn · drag to move" onPointerDown={start} onClick={e=>{if(e.detail===0&&turnOrbCanClick(props.state,s))props.onAction({seat:s,action:'turn',handoff:'direct',nonce:props.state.turnOrb?.nonce??null});}}/>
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
