import {useLayoutEffect,useRef} from 'react';
import {createFreeTableCamera,createSeatedTableCamera,getTableSolid,resizeFreeTableCamera,makeFreeTableProjection,lookFreeTableCamera,panFreeTableCamera,dollyFreeTableCameraAt,freeCameraBasis,projectTablePoint3D,setTableProjection,type CameraMode,type FreeTableCamera} from '../lib/tableCameraProjection';
export type {CameraMode} from '../lib/tableCameraProjection';
/** Native 3D owns the room and physical objects. The original Pixi
 * canvas stays untransformed as the input surface. This small DOM layer
 * contains only interactive labels and CORS-safe per-card art fallbacks. */
const WORLD_NODES='img[data-game-card-id],.seneternal-stack-count,.seneternal-coin-above-card,.seneternal-rolled-die-above-card,.seneternal-dice-source-count,.seneternal-dice-result-bubble,.seneternal-shuffle-fx,.seneternal-deck-draw';
export default function CameraTable3D({mode,zoomSpeed=25,seatedRequest=0,initialSeated=false}:{mode:Exclude<CameraMode,'flat'>;zoomSpeed?:number;seatedRequest?:number;initialSeated?:boolean}){
 const marker=useRef<HTMLDivElement>(null);
 const frameCount=useRef(0);const zoomSpeedRef=useRef(zoomSpeed);zoomSpeedRef.current=zoomSpeed;
 useLayoutEffect(()=>{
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
  surface.style.setProperty('transform-style','preserve-3d');
  surface.style.setProperty('z-index','90');
  let disposed=false,frame=0;
  const defaultTilt=mode==='tcg'?Math.PI/6:Math.PI*5/18;
  let camera:FreeTableCamera|null=null;
  let seatedPending=initialSeated,seatedLocked=initialSeated;
  const ensureCamera=()=>camera??(camera=createFreeTableCamera(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),defaultTilt));
  const adopt=()=>{
   for(const child of Array.from(host.children))if(child!==surface&&child.matches(WORLD_NODES))surface.appendChild(child);
  };
  const apply=()=>{
   frame=0;if(disposed)return;adopt();
   const width=host.clientWidth,height=host.clientHeight;
   if(width<=0||height<=0)return;
   let view=ensureCamera();
   if(view.width!==width||view.height!==height){if(seatedLocked)seatedPending=true;view=camera=resizeFreeTableCamera(view,width,height);}
   if(seatedPending){const solid=getTableSolid(host);if(solid){view=camera=createSeatedTableCamera(width,height,solid.points,solid.depth);seatedPending=false;}}
   flushTouchGesture();view=ensureCamera();
   const p=makeFreeTableProjection(view);
   // Use an explicit inline transform even when a host stylesheet or
   // reduced-motion rule supplies a transform. Publish readiness only
   // after the browser has accepted a non-affine perspective matrix.
   const transform=new DOMMatrix(p.css);
   surface.style.setProperty('transform',transform.toString(),'important');
   surface.style.setProperty('transform-origin','0px 0px','important');
   const applied=getComputedStyle(surface).transform;
   const actual=new DOMMatrixReadOnly(applied==='none'?undefined:applied);
   const {forward,right}=freeCameraBasis(view.yaw,view.tilt);
   const sample=view.eye.map((v,i)=>v+forward[i]*view.referenceDistance*.6+right[i]*width*.1);
   const probe=[sample[0],height-sample[1],sample[2]] as const;
   const reference=projectTablePoint3D(p,...probe);
   const mapped=actual.transformPoint(new DOMPoint(...probe));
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
   node.dataset.cameraEye=JSON.stringify(view.eye);node.dataset.cameraFacing=JSON.stringify(forward);node.dataset.cameraFocalLength=String(view.focalLength);
   delete node.dataset.cameraError;
   setTableProjection(host,p);host.style.setProperty('--table-camera-projection',transform.toString());
   host.dataset.projectedCamera=mode;node.dataset.cameraFrames=String(++frameCount.current);
   host.dispatchEvent(new Event('seneternal-camera-update'));
   // The first projection enables the geometry provider; apply the seated
   // pose before the next frame once the canonical table exists.
   if(seatedPending&&getTableSolid(host))schedule();
  };
  const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(apply);};
  const geometryReady=()=>{if(seatedPending||seatedLocked){seatedPending=true;schedule();}};
  host.addEventListener('seneternal-table-geometry-ready',geometryReady);
  const observer=new MutationObserver(adopt);observer.observe(host,{childList:true});
  const resize=new ResizeObserver(schedule);resize.observe(host);
  let orbit:{id:number;x:number;y:number}|null=null;
  const touches=new Map<number,{x:number;y:number}>();let multiTouch=false;
  let touchBaseline:{x:number;y:number;span:number}|null=null;
  const pair=()=>{const [a,b]=[...touches.values()];return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
  function flushTouchGesture(){if(!multiTouch)return;const next=pair(),prior=touchBaseline;touchBaseline=next;if(!prior||!next)return;
   // Coalesce both fingers in one paint: a symmetric pinch does not pan.
   const dx=next.x-prior.x,dy=next.y-prior.y;
   if(Math.hypot(dx,dy)>.1){seatedLocked=false;seatedPending=false;camera=panFreeTableCamera(ensureCamera(),dx,dy);}
   if(prior.span>6&&next.span>6&&Math.abs(next.span-prior.span)>.1){seatedLocked=false;seatedPending=false;const rect=host!.getBoundingClientRect();camera=dollyFreeTableCameraAt(ensureCamera(),next.span/prior.span,zoomSpeedRef.current,next.x-rect.left,next.y-rect.top);}
  }
  const down=(e:PointerEvent)=>{
   if(e.pointerType==='touch'&&e.target instanceof Element&&host.contains(e.target)&&!e.target.closest('.seneternal-held-hand,.seneternal-full-card-peek,.seneternal-card-tabs,.seneternal-stack-count')){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size>=2){multiTouch=true;touchBaseline=pair();host.dispatchEvent(new Event('seneternal-camera-cancel-input'));e.preventDefault();e.stopImmediatePropagation();node.dataset.cameraOrbit='multitouch';try{host.setPointerCapture(e.pointerId);}catch{}return;}
   }
   if(e.button!==2||!(e.target instanceof Element)||!host.contains(e.target))return;
   if(e.target.closest('.seneternal-held-hand,.seneternal-full-card-peek,.seneternal-card-tabs'))return;
   e.preventDefault();e.stopImmediatePropagation();orbit={id:e.pointerId,x:e.clientX,y:e.clientY};
   node.dataset.cameraOrbit='active';
   try{host.setPointerCapture(e.pointerId);}catch{}
  };
  const move=(e:PointerEvent)=>{
   if(touches.has(e.pointerId)){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(multiTouch){e.preventDefault();e.stopImmediatePropagation();schedule();return;}
   }
   if(!orbit||orbit.id!==e.pointerId)return;
   e.preventDefault();e.stopImmediatePropagation();
   seatedLocked=false;seatedPending=false;
   camera=lookFreeTableCamera(ensureCamera(),e.clientX-orbit.x,e.clientY-orbit.y);
   orbit.x=e.clientX;orbit.y=e.clientY;schedule();
  };
  const up=(e:PointerEvent)=>{
   if(touches.has(e.pointerId)&&multiTouch)flushTouchGesture();
   if(touches.delete(e.pointerId)&&multiTouch){touchBaseline=pair();schedule();e.stopImmediatePropagation();try{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}catch{}if(!touches.size){multiTouch=false;delete node.dataset.cameraOrbit;}return;}
   if(!orbit||orbit.id!==e.pointerId)return;
   e.stopImmediatePropagation();
   // The last pointermove may still be waiting for an animation frame
   // on a busy GPU. Commit the final orientation and its inverse mapping
   // before declaring the gesture finished or accepting a dolly gesture.
   if(e.type==='pointerup'&&(e.clientX!==orbit.x||e.clientY!==orbit.y)){
    seatedLocked=false;seatedPending=false;
    camera=lookFreeTableCamera(ensureCamera(),e.clientX-orbit.x,e.clientY-orbit.y);
   }
   if(frame){cancelAnimationFrame(frame);frame=0;}
   apply();
   orbit=null;delete node.dataset.cameraOrbit;
   try{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}catch{}
  };
  const context=(e:MouseEvent)=>{if(e.target instanceof Element&&host.contains(e.target))e.preventDefault();};
  const key=(e:KeyboardEvent)=>{if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;if(e.key==='0'){if(initialSeated||seatedLocked){seated();return;}camera=createFreeTableCamera(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),defaultTilt);schedule();}};
  const gesture=(e:Event)=>{const d=(e as CustomEvent<{dx?:number;dy?:number;ratio?:number;panX?:number;panY?:number;x?:number;y?:number}>).detail;if(!d)return;seatedLocked=false;seatedPending=false;let view=ensureCamera();if(Number.isFinite(d.dx)||Number.isFinite(d.dy))view=lookFreeTableCamera(view,d.dx??0,d.dy??0);if(Number.isFinite(d.panX)||Number.isFinite(d.panY))view=panFreeTableCamera(view,d.panX??0,d.panY??0);if(Number.isFinite(d.ratio))view=dollyFreeTableCameraAt(view,d.ratio!,zoomSpeedRef.current,Number.isFinite(d.x)?d.x:view.width/2,Number.isFinite(d.y)?d.y:view.height/2);camera=view;schedule();};
  const seated=()=>{
   const solid=getTableSolid(host);
   seatedLocked=true;seatedPending=!solid;
   if(solid)camera=createSeatedTableCamera(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),solid.points,solid.depth);
   orbit=null;touches.clear();multiTouch=false;touchBaseline=null;delete node.dataset.cameraOrbit;
   schedule();
  };
  host.addEventListener('seneternal-seat-camera',seated);
  host.addEventListener('seneternal-perspective-gesture',gesture);
  window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
  window.addEventListener('contextmenu',context,true);window.addEventListener('keydown',key);
  apply();
  return()=>{disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();
   host.removeEventListener('seneternal-table-geometry-ready',geometryReady);
   host.removeEventListener('seneternal-seat-camera',seated);
   host.removeEventListener('seneternal-perspective-gesture',gesture);
   window.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);
   window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);
   window.removeEventListener('contextmenu',context,true);window.removeEventListener('keydown',key);
   if(orbit){try{if(host.hasPointerCapture(orbit.id))host.releasePointerCapture(orbit.id);}catch{}}
   for(const id of touches.keys()){try{if(host.hasPointerCapture(id))host.releasePointerCapture(id);}catch{}}touches.clear();
   delete node.dataset.cameraEye;delete node.dataset.cameraFacing;delete node.dataset.cameraFocalLength;delete node.dataset.cameraFrames;delete node.dataset.cameraProjection;delete node.dataset.cameraError;delete node.dataset.cameraOrbit;
   setTableProjection(host,null);delete host.dataset.projectedCamera;host.style.removeProperty('--table-camera-projection');
   // The original canvas was never moved or transformed. Restore only
   // the DOM overlays to their original parent.
   while(surface.firstChild)host.insertBefore(surface.firstChild,surface);
   surface.remove();
   // The next render must not depend on a throttled Pixi ticker. The
   // native renderer restores its orthographic pass in the same handoff.
   host.dispatchEvent(new Event('seneternal-camera-exit'));
  };
 },[mode]);
 const lastSeatedRequest=useRef(seatedRequest);
 useLayoutEffect(()=>{
  if(seatedRequest===lastSeatedRequest.current)return;
  lastSeatedRequest.current=seatedRequest;
  marker.current?.parentElement?.querySelector('.pixi-host')?.dispatchEvent(new Event('seneternal-seat-camera'));
 },[seatedRequest]);
 return <div ref={marker} className="seneternal-perspective-stage" data-camera-mode={mode} aria-label={mode==='tcg'?'Angled tabletop camera':'Free floating tabletop camera'}>
 </div>;
}
