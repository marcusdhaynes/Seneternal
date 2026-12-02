import {useLayoutEffect,useRef,type PointerEvent,type RefObject} from 'react';
import {deckShareFromPointer,snapDeckShare,toggleDeckShare,clampDeckShare,deckSplitColumns,deckSettleDuration,deckSettleFrame} from '../lib/deckSplit';
type Props={share:number;onChange:(value:number)=>void;container:RefObject<HTMLDivElement|null>};
type Gesture={id:number;x:number;y:number;initial:number;moved:boolean;offset:number;left:number;width:number};
export function DeckSplitHandle({share,onChange,container}:Props){
 const gesture=useRef<Gesture|null>(null);
 const current=useRef(share),pending=useRef(share),frame=useRef<number|null>(null);
 const settling=useRef(false);
 const commit=useRef(onChange);commit.current=onChange;
 // Only the divider controller writes layout during motion. React receives
 // one settled value, not a rerender of the 80-card grid per pointer event.
 const paint=(value:number,moving:boolean)=>{
  const next=clampDeckShare(value);current.current=next;
  const el=container.current;if(!el)return;
  el.dataset.deckShare=moving?'split':next===0?'closed':next===1?'full':'split';
  el.style.gridTemplateColumns=deckSplitColumns(next);
  const wasMoving=el.classList.contains('tcgb-resizing');
  el.classList.toggle('tcgb-resizing',moving);
  if(wasMoving&&!moving)el.dispatchEvent(new Event('tcgb-split-settled',{bubbles:true}));
 };
 const stop=()=>{
  if(frame.current!==null)cancelAnimationFrame(frame.current);
  frame.current=null;settling.current=false;
 };
 const finishValue=(value:number)=>{
  stop();pending.current=value;paint(value,false);commit.current(value);
 };
 const settle=(value:number)=>{
  stop();const from=current.current,to=clampDeckShare(value);
  if(Math.abs(from-to)<.0001||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finishValue(to);return;}
  settling.current=true;paint(from,true);
  const start=performance.now(),duration=deckSettleDuration(from,to);
  const tick=(now:number)=>{
   frame.current=null;
   const elapsed=Math.max(0,now-start);
   if(elapsed>=duration){finishValue(to);return;}
   paint(deckSettleFrame(from,to,elapsed,duration),true);
   frame.current=requestAnimationFrame(tick);
  };
  frame.current=requestAnimationFrame(tick);
 };
 useLayoutEffect(()=>{
  if(!gesture.current&&!settling.current){pending.current=share;paint(share,false);}
 },[share]);
 useLayoutEffect(()=>()=>{stop();container.current?.classList.remove('tcgb-resizing');},[]);
 const down=(event:PointerEvent<HTMLButtonElement>)=>{
  if(event.button!==0||gesture.current)return;
  const rect=container.current?.getBoundingClientRect();if(!rect||rect.width<=18)return;
  stop();
  const bounds=event.currentTarget.getBoundingClientRect();
  gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,initial:current.current,moved:false,offset:event.clientX-(bounds.left+bounds.width/2),left:rect.left,width:rect.width};
  pending.current=current.current;
  event.currentTarget.setPointerCapture(event.pointerId);
 };
 const move=(event:PointerEvent<HTMLButtonElement>)=>{
  const g=gesture.current;if(!g||g.id!==event.pointerId)return;
  if(!g.moved&&Math.hypot(event.clientX-g.x,event.clientY-g.y)<4)return;
  g.moved=true;
  // Cache the workspace rectangle at pickup. No layout reads interleaved
  // with width writes; coalesce all pointer events into the next paint.
  pending.current=deckShareFromPointer(event.clientX-g.offset,g.left,g.width);
  if(frame.current===null)frame.current=requestAnimationFrame(()=>{
   frame.current=null;
   if(gesture.current?.moved)paint(pending.current,true);
  });
 };
 const finish=(event:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const g=gesture.current;if(!g||g.id!==event.pointerId)return;
  if(!cancel)move(event);
  gesture.current=null;stop();
  if(g.moved)paint(pending.current,true);
  settle(cancel?g.initial:g.moved?snapDeckShare(current.current):toggleDeckShare(g.initial));
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
 };
 return <div className="tcgb-deck-rail">
  <button type="button" className="tcgb-deck-handle" aria-label="Resize Deck Panel" aria-description="Click to open or close. Drag left to expand, right to collapse. Arrow keys resize; Home closes; End opens fully." aria-expanded={share>0}
   title={share===0?'Open Deck · Drag to Expand':share===1?'Restore Split View · Drag to Resize':'Close Deck · Drag to Resize'}
   onPointerDown={down} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>{if(gesture.current)finish(e,true)}}
   onClick={e=>{if(e.detail===0&&!gesture.current)settle(toggleDeckShare(current.current));}}
   onKeyDown={e=>{let value:number|undefined;
    if(e.key==='ArrowLeft')value=clampDeckShare(current.current+.1);
    if(e.key==='ArrowRight')value=clampDeckShare(current.current-.1);
    if(e.key==='Home')value=0;if(e.key==='End')value=1;
    if(value!==undefined){e.preventDefault();settle(snapDeckShare(value));}
   }}>
   <svg viewBox="0 0 18 84" aria-hidden="true" className="tcgb-handle-art">
    <path d="M9 1 17 11V73L9 83 1 73V11Z" fill="#22183f" stroke="#e0c48b"/>
    <path d="M9 4 14 13V71L9 80 4 71V13Z" fill="none" stroke="#997245" strokeWidth=".7"/>
    <path d="M9 13 12 18 9 23 6 18Z M9 61 12 66 9 71 6 66Z" fill="#d8b77b"/>
    <path d={share===0?'M11 34 6 42 11 50':share===1?'M7 34 12 42 7 50':'M10 31 6 37 10 43 M8 41 12 47 8 53'} stroke="#ffe2a4" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
   </svg>
  </button>
 </div>;
}
