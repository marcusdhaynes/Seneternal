import {useLayoutEffect,useRef,useState,type ReactNode,type PointerEvent} from 'react';
import {GripHorizontal} from 'lucide-react';
import {accountStorage as localStorage} from '../lib/accountStorage';
import {clampDock,dockPosition,nearestDock,DEFAULT_RECEIPT_ANCHOR,type DockAnchor,type DockPoint} from '../lib/floatingDock';
type Placement={anchor:DockAnchor}|{point:DockPoint};
const key='seneternal.receipt-dock.v1';
function read():Placement{try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v?.anchor&&['top','bottom','left','right'].includes(v.anchor.side)&&[0,.5,1].includes(v.anchor.align))return v;if(Number.isFinite(v?.point?.x)&&Number.isFinite(v?.point?.y))return v;}catch{}return {anchor:DEFAULT_RECEIPT_ANCHOR};}
export default function FloatingReceiptDock({root,children}:{root:HTMLElement;children:ReactNode}){
 const node=useRef<HTMLDivElement>(null),drag=useRef(false),[placement,setPlacement]=useState<Placement>(read);
 const getTarget=()=>{const target=root.querySelector<HTMLElement>('.seneternal-unified-dock'),b=root.getBoundingClientRect(),r=target?.getBoundingClientRect();return r?{x:r.left-b.left,y:r.top-b.top,width:r.width,height:r.height}:null;};
 const put=(p:DockPoint)=>{const n=node.current;if(!n)return;n.style.bottom='auto';const q=clampDock(p,n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight);n.style.left=q.x+'px';n.style.top=q.y+'px';};
 useLayoutEffect(()=>{
  const n=node.current;if(!n)return;
  let frame=0;
  const fit=()=>{frame=0;if(drag.current||root.dataset.linkedTableDocks==='true')return;const target=getTarget();
   // Match the actual gold dock width, including its frame, at every
   // control size and in every camera mode. Keep the receipt one row tall.
   const width=target?Math.min(root.clientWidth-18,target.width):Math.min(root.clientWidth-18,250);
   const cssWidth=Math.max(0,width)+'px';if(n.style.width!==cssWidth)n.style.width=cssWidth;
   let p:DockPoint;
   if('point' in placement)p=placement.point;
   else if(target){p=dockPosition(target,n.offsetWidth,n.offsetHeight,placement.anchor);const q=clampDock(p,n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight);if(q.x!==p.x||q.y!==p.y){const alternate=nearestDock(q,target,n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight,Infinity);if(alternate)p=alternate.point;}}
   else p={x:9,y:root.clientHeight-n.offsetHeight-9};put(p);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(fit);};
  const ro=new ResizeObserver(schedule);ro.observe(root);ro.observe(n);
  let observed:HTMLElement|null=null;const mo=new MutationObserver(()=>{observe();schedule();});const moveObserver=new MutationObserver(schedule);
  const observe=()=>{const t=root.querySelector<HTMLElement>('.seneternal-unified-dock');if(t===observed)return;if(observed)ro.unobserve(observed);moveObserver.disconnect();observed=t;if(t){ro.observe(t);moveObserver.observe(t,{attributes:true,attributeFilter:['style','class']});}};
  observe();mo.observe(root,{childList:true});fit();
  return()=>{if(frame)cancelAnimationFrame(frame);ro.disconnect();mo.disconnect();moveObserver.disconnect();};
 },[root,placement]);
 const start=(e:PointerEvent<HTMLSpanElement>)=>{
  if(e.button!==0||!node.current)return;e.preventDefault();e.stopPropagation();const n=node.current,b=root.getBoundingClientRect(),r=n.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top,id=e.pointerId;drag.current=true;e.currentTarget.setPointerCapture(id);
  const handle=e.currentTarget;
  const move=(v:globalThis.PointerEvent)=>{if(v.pointerId!==id)return;const p=clampDock({x:v.clientX-b.left-dx,y:v.clientY-b.top-dy},n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight),target=getTarget();const snap=target&&nearestDock(p,target,n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight);put(snap?snap.point:p);n.dataset.snapPreview=snap?'true':'false';};
  const end=(v:globalThis.PointerEvent)=>{if(v.pointerId!==id)return;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);drag.current=false;delete n.dataset.snapPreview;const p=clampDock({x:v.clientX-b.left-dx,y:v.clientY-b.top-dy},n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight),target=getTarget();const snap=target&&nearestDock(p,target,n.offsetWidth,n.offsetHeight,root.clientWidth,root.clientHeight);const next:Placement=snap?{anchor:snap.anchor}:{point:p};setPlacement(next);try{localStorage.setItem(key,JSON.stringify(next));}catch{}};
  handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
 };
 return <div ref={node} className="seneternal-action-lcd seneternal-floating-receipt" role="group" aria-label="Latest action with undo and redo" onPointerDown={e=>e.stopPropagation()}><span className="seneternal-receipt-grip" role="button" tabIndex={0} aria-label="Move receipt panel; Enter to dock below gold controls" title="Drag to move or snap to gold controls" onPointerDown={start} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const next={anchor:DEFAULT_RECEIPT_ANCHOR};setPlacement(next);try{localStorage.setItem(key,JSON.stringify(next));}catch{}}}}><GripHorizontal size={15} aria-hidden="true"/></span>{children}</div>;
}
