import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {INITIAL_LENS,moveLens,zoomLens,type Lens} from '../lib/uprightCardLens';
type Point={x:number;y:number};
export default function UprightInspection({active,onToggle,onLeave,children}:{active:boolean;onToggle:()=>void;onLeave:()=>void;children:ReactNode}){
 const ref=useRef<HTMLButtonElement>(null),current=useRef<Lens>(INITIAL_LENS),points=useRef(new Map<number,Point>()),moved=useRef(false),[lens,setLens]=useState(INITIAL_LENS);
 const commit=(next:Lens)=>{current.current=next;setLens(next);};
 const normalized=(p:Point)=>{const r=ref.current!.getBoundingClientRect();return {x:(p.x-r.left)/r.width,y:(p.y-r.top)/r.height};};
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const wheel=(event:WheelEvent)=>{event.preventDefault();event.stopPropagation();const p=normalized({x:event.clientX,y:event.clientY});commit(zoomLens(current.current,current.current.zoom*Math.exp(-event.deltaY*(event.deltaMode===1?.04:.0025)),p.x,p.y));};
  el.addEventListener('wheel',wheel,{passive:false});return ()=>el.removeEventListener('wheel',wheel);
 },[]);
 const down=(e:PointerEvent<HTMLButtonElement>)=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;e.stopPropagation();
  if(!points.current.size)moved.current=false;
  points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});e.currentTarget.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent<HTMLButtonElement>)=>{
  const prior=points.current.get(e.pointerId);if(!prior)return;e.stopPropagation();
  const next={x:e.clientX,y:e.clientY},old=[...points.current.values()];points.current.set(e.pointerId,next);
  const now=[...points.current.values()],r=e.currentTarget.getBoundingClientRect();
  if(old.length===2&&now.length===2){
   moved.current=true;
   const mid=(p:Point[])=>({x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}),distance=(p:Point[])=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
   const a=normalized(mid(old)),b=normalized(mid(now));commit(moveLens(zoomLens(current.current,current.current.zoom*distance(now)/Math.max(1,distance(old)),a.x,a.y),b.x-a.x,b.y-a.y));
  }else if(now.length===1){
   const dx=next.x-prior.x,dy=next.y-prior.y;
   if(Math.abs(dx)+Math.abs(dy)>.5){moved.current=true;commit(moveLens(current.current,dx/r.width,dy/r.height));}
  }
 };
 const end=(e:PointerEvent<HTMLButtonElement>)=>{points.current.delete(e.pointerId);};
 return <button ref={ref} type="button" className="seneternal-upright-inspection" aria-label="Upright card preview" aria-pressed={active} data-zoom={lens.zoom} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onPointerLeave={e=>{if(e.pointerType==='mouse'&&!points.current.size)onLeave();}} onClick={e=>{e.stopPropagation();if(!moved.current)onToggle();moved.current=false;}} onKeyDown={e=>{let next:Lens|undefined;switch(e.key){case '+':case '=':next=zoomLens(current.current,current.current.zoom*1.25,.5,.5);break;case '-':next=zoomLens(current.current,current.current.zoom/1.25,.5,.5);break;case '0':next=INITIAL_LENS;break;case 'ArrowLeft':next=moveLens(current.current,.1,0);break;case 'ArrowRight':next=moveLens(current.current,-.1,0);break;case 'ArrowUp':next=moveLens(current.current,0,.1);break;case 'ArrowDown':next=moveLens(current.current,0,-.1);break;}if(next){e.preventDefault();e.stopPropagation();commit(next);}}}><span className="seneternal-upright-lens" style={{transform:`translate(${lens.x*100}%,${lens.y*100}%) scale(${lens.zoom})`}}>{children}</span></button>;
}
