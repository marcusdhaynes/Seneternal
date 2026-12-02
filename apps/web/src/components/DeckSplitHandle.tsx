import {useLayoutEffect,useRef,type PointerEvent,type RefObject} from 'react';
import {deckShareFromPointer,snapDeckShare,toggleDeckShare,clampDeckShare,deckSplitColumns,DECK_RAIL_WIDTH} from '../lib/deckSplit';
type Props={share:number;onChange:(value:number)=>void;container:RefObject<HTMLDivElement|null>};
type Gesture={id:number;x:number;y:number;initial:number;moved:boolean;offset:number;left:number;width:number};
export function DeckSplitHandle({share,onChange,container}:Props){
 const gesture=useRef<Gesture|null>(null);
 const current=useRef(share),pending=useRef(share),frame=useRef<number|null>(null);
 const settling=useRef(false);
 const layers=useRef<{library:HTMLElement;deck:HTMLElement;rail:HTMLElement;width:number}|null>(null);
 const commit=useRef(onChange);commit.current=onChange;
 // Only the divider controller writes layout during motion. React receives
 // one settled value, not a rerender of the 80-card grid per pointer event.
 // Freeze the two content layouts once at pickup. During movement only
 // compositor-friendly clipping/translation changes; no grid width writes,
 // no card resizing, no per-frame container query or text fitting.
 const beginMotion=()=>{
  const el=container.current;if(!el||layers.current)return;
  const library=el.querySelector<HTMLElement>(':scope > .tcgb-library'),deck=el.querySelector<HTMLElement>(':scope > .tcgb-deck'),rail=el.querySelector<HTMLElement>(':scope > .tcgb-deck-rail');
  if(!library||!deck||!rail)return;
  const width=gesture.current?.width??el.clientWidth;if(width<=DECK_RAIL_WIDTH)return;
  layers.current={library,deck,rail,width};
  const available=width-DECK_RAIL_WIDTH;
  el.classList.add('tcgb-resizing');
  el.dataset.deckShare='split';
  library.style.width=Math.max(available,760)+'px';
  deck.style.width=Math.max(available,440)+'px';
 };
 const paint=(value:number,moving:boolean)=>{
  const next=clampDeckShare(value);current.current=next;
  const el=container.current;if(!el)return;
  if(moving){
   beginMotion();const l=layers.current;if(!l)return;
   const left=(l.width-DECK_RAIL_WIDTH)*(1-next);
   l.library.style.clipPath='inset(0 '+Math.max(0,Math.max(l.width-DECK_RAIL_WIDTH,760)-left)+'px 0 0)';
   l.rail.style.transform='translate3d('+left+'px,0,0)';
   l.deck.style.transform='translate3d('+(left+DECK_RAIL_WIDTH)+'px,0,0)';
   return;
  }
  const wasMoving=el.classList.contains('tcgb-resizing');
  const l=layers.current;
  if(l){for(const node of [l.library,l.deck,l.rail]){node.style.removeProperty('width');node.style.removeProperty('clip-path');node.style.removeProperty('transform');}layers.current=null;}
  el.dataset.deckShare=next===0?'closed':next===1?'full':'split';
  el.style.gridTemplateColumns=deckSplitColumns(next);
  el.classList.remove('tcgb-resizing');
  if(wasMoving)el.dispatchEvent(new Event('tcgb-split-settled',{bubbles:true}));
 };
 const stop=()=>{
  if(frame.current!==null)cancelAnimationFrame(frame.current);
  frame.current=null;settling.current=false;
 };
 const finishValue=(value:number)=>{
  stop();pending.current=value;paint(value,false);commit.current(value);
 };
 const settle=(value:number)=>finishValue(clampDeckShare(value));
 useLayoutEffect(()=>{
  if(!gesture.current&&!settling.current){pending.current=share;paint(share,false);}
 },[share]);
 useLayoutEffect(()=>()=>{stop();paint(current.current,false);},[]);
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
  settle(cancel?g.initial:g.moved?snapDeckShare(pending.current):toggleDeckShare(g.initial));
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
