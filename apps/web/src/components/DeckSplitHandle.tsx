import {useLayoutEffect,useRef,type PointerEvent,type RefObject} from 'react';
import {deckShareFromPointer,snapDeckShare,toggleDeckShare,clampDeckShare,deckSplitColumns,DECK_RAIL_WIDTH} from '../lib/deckSplit';
type Props={share:number;onChange:(value:number)=>void;container:RefObject<HTMLDivElement|null>};
type Gesture={id:number;x:number;y:number;initial:number;moved:boolean;offset:number;left:number;width:number};
export function DeckSplitHandle({share,onChange,container}:Props){
 const gesture=useRef<Gesture|null>(null);
 const current=useRef(share),pending=useRef(share),frame=useRef<number|null>(null);

 const commit=useRef(onChange);commit.current=onChange;
 // The real grid is the only layout, both during and after a drag.
 // Coalesce pointer samples into one layout write per display frame.
 const paint=(value:number,moving:boolean)=>{
  const next=clampDeckShare(value);current.current=next;
  const el=container.current;if(!el)return;
  const wasMoving=el.classList.contains('tcgb-resizing');
  el.classList.toggle('tcgb-resizing',moving);
  el.dataset.deckShare=next===0?'closed':next===1?'full':'split';
  el.style.gridTemplateColumns=deckSplitColumns(next);
  const rail=el.querySelector<HTMLElement>(':scope > .tcgb-deck-rail');
  if(rail){const bias=next*2-1;rail.style.setProperty('--tab-left',(14+Math.max(0,-bias)*22)+'px');rail.style.setProperty('--tab-right',(14+Math.max(0,bias)*22)+'px');rail.style.setProperty('--tab-bias',String(bias));}
  if(wasMoving&&!moving)el.dispatchEvent(new Event('tcgb-split-settled',{bubbles:true}));
 };
 const stop=()=>{
  if(frame.current!==null)cancelAnimationFrame(frame.current);
  frame.current=null;
 };
 const finishValue=(value:number)=>{
  stop();pending.current=value;paint(value,false);commit.current(value);
 };
 const settle=(value:number)=>finishValue(clampDeckShare(value));
 useLayoutEffect(()=>{
  if(!gesture.current){pending.current=share;paint(share,false);}
 },[share]);
 useLayoutEffect(()=>()=>{stop();paint(current.current,false);},[]);
 const down=(event:PointerEvent<HTMLButtonElement>)=>{
  if(event.button!==0||gesture.current)return;
  const rect=container.current?.getBoundingClientRect();if(!rect||rect.width<=18)return;
  stop();
  const bounds=event.currentTarget.getBoundingClientRect();
  gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,initial:current.current,moved:false,offset:event.clientX-((event.currentTarget.parentElement?.getBoundingClientRect().left??bounds.left)+DECK_RAIL_WIDTH/2),left:rect.left,width:rect.width};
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
  settle(cancel?g.initial:g.moved?pending.current:toggleDeckShare(g.initial));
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
   <span className="tcgb-metal-pull" aria-hidden="true"><span className="tcgb-metal-grip"><svg viewBox="0 0 24 40"><path d="M9 14 3 20 9 26M15 14 21 20 15 26" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 5h4m-4 30h4M12 11v18" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg></span></span>
  </button>
 </div>;
}
