import {useRef,type PointerEvent,type RefObject} from 'react';
import {deckShareFromPointer,snapDeckShare,toggleDeckShare,clampDeckShare} from '../lib/deckSplit';
type Props={share:number;onChange:(value:number)=>void;onResizing:(value:boolean)=>void;container:RefObject<HTMLDivElement|null>};
export function DeckSplitHandle({share,onChange,onResizing,container}:Props){
 const gesture=useRef<{id:number;x:number;y:number;initial:number;moved:boolean;offset:number}|null>(null);
 const current=useRef(share);current.current=share;
 const apply=(value:number)=>{current.current=value;onChange(value);};
 const down=(event:PointerEvent<HTMLButtonElement>)=>{
  if(event.button!==0||gesture.current)return;
  const bounds=event.currentTarget.getBoundingClientRect();
  gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,initial:share,moved:false,offset:event.clientX-(bounds.left+bounds.width/2)};
  event.currentTarget.setPointerCapture(event.pointerId);
 };
 const move=(event:PointerEvent<HTMLButtonElement>)=>{
  const g=gesture.current;if(!g||g.id!==event.pointerId)return;
  if(!g.moved&&Math.hypot(event.clientX-g.x,event.clientY-g.y)<4)return;
  if(!g.moved){g.moved=true;onResizing(true);}
  const rect=container.current?.getBoundingClientRect();
  if(rect)apply(deckShareFromPointer(event.clientX-g.offset,rect.left,rect.width));
 };
 const finish=(event:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const g=gesture.current;if(!g||g.id!==event.pointerId)return;
  if(!cancel)move(event);
  gesture.current=null;onResizing(false);
  apply(cancel?g.initial:g.moved?snapDeckShare(current.current):toggleDeckShare(g.initial));
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
 };
 return <div className="tcgb-deck-rail">
  <button type="button" className="tcgb-deck-handle" aria-label="Resize Deck Panel" aria-description="Click to open or close. Drag left to expand, right to collapse. Arrow keys resize; Home closes; End opens fully." aria-expanded={share>0}
   title={share===0?'Open Deck · Drag to Expand':share===1?'Restore Split View · Drag to Resize':'Close Deck · Drag to Resize'}
   onPointerDown={down} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>{if(gesture.current)finish(e,true)}}
   onClick={e=>{if(e.detail===0&&!gesture.current)apply(toggleDeckShare(current.current));}}
   onKeyDown={e=>{let value:number|undefined;
    if(e.key==='ArrowLeft')value=clampDeckShare(current.current+.1);
    if(e.key==='ArrowRight')value=clampDeckShare(current.current-.1);
    if(e.key==='Home')value=0;if(e.key==='End')value=1;
    if(value!==undefined){e.preventDefault();apply(snapDeckShare(value));}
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
