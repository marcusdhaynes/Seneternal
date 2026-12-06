import {useEffect,useRef} from 'react';
import {createNativeTableFloor} from '../lib/nativeTableFloor';
import {makeTableProjection,projectTablePoint3D,setTableProjection,activeTableProjection,type CameraMode} from '../lib/tableCameraProjection';
export type {CameraMode} from '../lib/tableCameraProjection';
/** The original Pixi scene, DOM card art, actual dice/coin renderers and
 * medallions remain live. Only their common presentation plane changes.
 * Screen-space hand, hover previews, dock and dialogs stay untouched. */
const WORLD_NODES='canvas:not(.seneternal-static-dice-3d),img[data-game-card-id],.seneternal-stack-count,.seneternal-coin-above-card,.seneternal-rolled-die-above-card,.seneternal-dice-source-count,.seneternal-dice-result-bubble,.seneternal-shuffle-fx,.seneternal-deck-draw';
export default function CameraTable3D({mode}:{mode:Exclude<CameraMode,'flat'>}){
 const marker=useRef<HTMLDivElement>(null);
 const frameCount=useRef(0);
 useEffect(()=>{
  const node=marker.current,host=node?.parentElement?.querySelector<HTMLElement>('.pixi-host');
  if(!node||!host)return;
  const surface=document.createElement('div');surface.className='seneternal-camera-surface';
  // The camera matrix and inverse pointer mapping must change atomically.
  // In reduced-motion mode the global stylesheet gives every element a
  // .01ms transition duration, which activates the default "all" property
  // even on this otherwise unanimated surface. A transitioning transform
  // overrides even an !important transform and returns an interpolated
  // computed matrix. Disable interpolation on this plane only.
  surface.style.setProperty('transition-property','none','important');
  surface.style.setProperty('transition-duration','0s','important');
  surface.style.setProperty('transition-delay','0s','important');
  surface.style.setProperty('animation','none','important');
  host.prepend(surface);
  const floor=createNativeTableFloor(host,surface);
  const refreshFloor=()=>{const p=activeTableProjection(host);if(p)floor.sync(p);};
  host.addEventListener('seneternal-floor-refresh',refreshFloor);
  let disposed=false,frame=0,tilt=mode==='tcg'?Math.PI/6:Math.PI/4,yaw=0;
  const adopt=()=>{
   for(const child of Array.from(host.children))if(child!==surface&&child.matches(WORLD_NODES))surface.appendChild(child);
  };
  const apply=()=>{
   frame=0;if(disposed)return;adopt();
   const width=host.clientWidth,height=host.clientHeight;
   if(width<=0||height<=0)return;
   const p=makeTableProjection(width,height,tilt,yaw);
   // Use an explicit inline transform even when a host stylesheet or
   // reduced-motion rule supplies a transform. Publish readiness only
   // after the browser has accepted a non-affine perspective matrix.
   const transform=new DOMMatrix(p.css);
   surface.style.setProperty('transform',transform.toString(),'important');
   surface.style.setProperty('transform-origin','0px 0px','important');
   const applied=getComputedStyle(surface).transform;
   const actual=new DOMMatrixReadOnly(applied==='none'?undefined:applied);
   const reference=projectTablePoint3D(p,width*.25,height*.25,15);
   const mapped=actual.transformPoint(new DOMPoint(width*.25,height*.25,15));
   const error=Math.hypot(mapped.x/mapped.w-reference.x,mapped.y/mapped.w-reference.y);
   if(actual.is2D||!Number.isFinite(error)||error>1){
     node.dataset.cameraError='Perspective transform not applied (error '+error+'): '+applied;
     // Do not leave an unaccepted visual transform paired with the previous
     // inverse mapping. Restore the last verified presentation, if any.
     const accepted=host.style.getPropertyValue('--table-camera-projection');
     surface.style.setProperty('transform',accepted||'none','important');
     return;
   }
   node.dataset.cameraProjection=applied;
   delete node.dataset.cameraError;
   setTableProjection(host,p);host.style.setProperty('--table-camera-projection',transform.toString());
   floor.sync(p);
   host.dataset.projectedCamera=mode;node.dataset.cameraFrames=String(++frameCount.current);
  };
  const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(apply);};
  const observer=new MutationObserver(adopt);observer.observe(host,{childList:true});
  const resize=new ResizeObserver(schedule);resize.observe(host);
  let orbit:{id:number;x:number;y:number}|null=null;
  const down=(e:PointerEvent)=>{
   if(mode!=='free'||e.button!==2||!(e.target instanceof Element)||!host.contains(e.target))return;
   if(e.target.closest('.seneternal-held-hand,.seneternal-full-card-peek,.seneternal-card-tabs'))return;
   e.preventDefault();e.stopImmediatePropagation();orbit={id:e.pointerId,x:e.clientX,y:e.clientY};
   node.dataset.cameraOrbit='active';
   try{host.setPointerCapture(e.pointerId);}catch{}
  };
  const move=(e:PointerEvent)=>{
   if(!orbit||orbit.id!==e.pointerId)return;
   e.preventDefault();e.stopImmediatePropagation();
   yaw+=(e.clientX-orbit.x)*.006;tilt=Math.max(.10,Math.min(Math.PI/3,tilt+(e.clientY-orbit.y)*.004));
   orbit.x=e.clientX;orbit.y=e.clientY;schedule();
  };
  const up=(e:PointerEvent)=>{
   if(!orbit||orbit.id!==e.pointerId)return;
   e.stopImmediatePropagation();orbit=null;delete node.dataset.cameraOrbit;
   try{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}catch{}
  };
  const context=(e:MouseEvent)=>{if(mode==='free'&&e.target instanceof Element&&host.contains(e.target))e.preventDefault();};
  const key=(e:KeyboardEvent)=>{if(e.key==='0'){yaw=0;tilt=mode==='tcg'?Math.PI/6:Math.PI/4;schedule();}};
  window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
  window.addEventListener('contextmenu',context,true);window.addEventListener('keydown',key);
  apply();
  return()=>{disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();
   window.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);
   window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);
   window.removeEventListener('contextmenu',context,true);window.removeEventListener('keydown',key);
   if(orbit){try{if(host.hasPointerCapture(orbit.id))host.releasePointerCapture(orbit.id);}catch{}}
   delete node.dataset.cameraFrames;delete node.dataset.cameraProjection;delete node.dataset.cameraError;delete node.dataset.cameraOrbit;
   host.removeEventListener('seneternal-floor-refresh',refreshFloor);floor.destroy();
   setTableProjection(host,null);delete host.dataset.projectedCamera;host.style.removeProperty('--table-camera-projection');
   // Return precisely the same nodes to the original host. No canvas
   // recreation, texture reload or gameplay state mutation.
   while(surface.firstChild)host.insertBefore(surface.firstChild,surface);
   surface.remove();
  };
 },[mode]);
 return <div ref={marker} className="seneternal-perspective-stage" data-camera-mode={mode} aria-label={mode==='tcg'?'Angled tabletop camera':'Free orbit tabletop camera'}>
  <span>{mode==='tcg'?'Angled tabletop':'Free orbit · right-drag to rotate'} · scroll to zoom · 0 resets · Esc overhead</span>
 </div>;
}
