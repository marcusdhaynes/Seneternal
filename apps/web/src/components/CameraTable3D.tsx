import {useLayoutEffect,useRef} from 'react';
import {MAX_TABLE_CAMERA_TILT,makeTableProjection,projectTablePoint3D,setTableProjection,activeTableProjection,unprojectTablePoint,type CameraMode} from '../lib/tableCameraProjection';
export type {CameraMode} from '../lib/tableCameraProjection';
/** Native 3D owns the room and physical objects. The original Pixi
 * canvas stays untransformed as the input surface. This small DOM layer
 * contains only interactive labels and CORS-safe per-card art fallbacks. */
const WORLD_NODES='img[data-game-card-id],.seneternal-stack-count,.seneternal-coin-above-card,.seneternal-rolled-die-above-card,.seneternal-dice-source-count,.seneternal-dice-result-bubble,.seneternal-shuffle-fx,.seneternal-deck-draw';
export default function CameraTable3D({mode}:{mode:Exclude<CameraMode,'flat'>}){
 const marker=useRef<HTMLDivElement>(null);
 const frameCount=useRef(0);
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
  let disposed=false,frame=0,tilt=mode==='tcg'?Math.PI/6:Math.PI*5/18,yaw=0,dolly=1,panX=0,panY=0;
  const adopt=()=>{
   for(const child of Array.from(host.children))if(child!==surface&&child.matches(WORLD_NODES))surface.appendChild(child);
  };
  const apply=()=>{
   frame=0;if(disposed)return;adopt();
   const width=host.clientWidth,height=host.clientHeight;
   if(width<=0||height<=0)return;
   const p=makeTableProjection(width,height,tilt,yaw,dolly,panX,panY);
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
   host.dataset.projectedCamera=mode;node.dataset.cameraFrames=String(++frameCount.current);
   host.dispatchEvent(new Event('seneternal-camera-update'));
  };
  const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(apply);};
  const observer=new MutationObserver(adopt);observer.observe(host,{childList:true});
  const resize=new ResizeObserver(schedule);resize.observe(host);
  let orbit:{id:number;x:number;y:number}|null=null;
  const touches=new Map<number,{x:number;y:number}>();let multiTouch=false;
  const down=(e:PointerEvent)=>{
   if(e.pointerType==='touch'&&e.target instanceof Element&&host.contains(e.target)&&!e.target.closest('.seneternal-held-hand,.seneternal-full-card-peek,.seneternal-card-tabs,.seneternal-stack-count')){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size>=2){multiTouch=true;host.dispatchEvent(new Event('seneternal-camera-cancel-input'));e.preventDefault();e.stopImmediatePropagation();node.dataset.cameraOrbit='multitouch';try{host.setPointerCapture(e.pointerId);}catch{}return;}
   }
   if(e.button!==2||!(e.target instanceof Element)||!host.contains(e.target))return;
   if(e.target.closest('.seneternal-held-hand,.seneternal-full-card-peek,.seneternal-card-tabs'))return;
   e.preventDefault();e.stopImmediatePropagation();orbit={id:e.pointerId,x:e.clientX,y:e.clientY};
   node.dataset.cameraOrbit='active';
   try{host.setPointerCapture(e.pointerId);}catch{}
  };
  const move=(e:PointerEvent)=>{
   if(touches.has(e.pointerId)){
    const prior=[...touches.values()];touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(multiTouch){
     e.preventDefault();e.stopImmediatePropagation();
     if(touches.size>=2&&prior.length>=2){
      const [a,b]=prior,[c,d]=[...touches.values()];
      const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(c.x-d.x,c.y-d.y);
      const p=activeTableProjection(host),r=host.getBoundingClientRect();
      if(p){const from=unprojectTablePoint(p,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top),to=unprojectTablePoint(p,(c.x+d.x)/2-r.left,(c.y+d.y)/2-r.top);
       const dx=from.x-to.x,dy=from.y-to.y,limit=Math.max(r.width,r.height)*.12;
       if(Number.isFinite(dx+dy)&&Math.hypot(dx,dy)<limit){panX+=dx;panY+=dy;}
      }
      if(before>6&&after>6)dolly=Math.max(.65,Math.min(2.4,dolly*after/before));
      schedule();
     }
     return;
    }
   }
   if(!orbit||orbit.id!==e.pointerId)return;
   e.preventDefault();e.stopImmediatePropagation();
   yaw+=(e.clientX-orbit.x)*.006;tilt=Math.max(.10,Math.min(MAX_TABLE_CAMERA_TILT,tilt+(e.clientY-orbit.y)*.004));
   orbit.x=e.clientX;orbit.y=e.clientY;schedule();
  };
  const up=(e:PointerEvent)=>{
   if(touches.delete(e.pointerId)&&multiTouch){e.stopImmediatePropagation();try{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}catch{}if(!touches.size){multiTouch=false;delete node.dataset.cameraOrbit;}return;}
   if(!orbit||orbit.id!==e.pointerId)return;
   e.stopImmediatePropagation();orbit=null;delete node.dataset.cameraOrbit;
   try{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}catch{}
  };
  const context=(e:MouseEvent)=>{if(e.target instanceof Element&&host.contains(e.target))e.preventDefault();};
  const key=(e:KeyboardEvent)=>{if(e.key==='0'){yaw=0;dolly=1;panX=panY=0;tilt=mode==='tcg'?Math.PI/6:Math.PI*5/18;schedule();}};
  const gesture=(e:Event)=>{const d=(e as CustomEvent<{dx?:number;dy?:number;ratio?:number}>).detail;if(!d)return;if(Number.isFinite(d.ratio)&&d.ratio!>0)dolly=Math.max(.65,Math.min(2.4,dolly*d.ratio!));if(Number.isFinite(d.dx))yaw+=d.dx!*.006;if(Number.isFinite(d.dy))tilt=Math.max(.10,Math.min(MAX_TABLE_CAMERA_TILT,tilt+d.dy!*.004));schedule();};
  host.addEventListener('seneternal-perspective-gesture',gesture);
  window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
  window.addEventListener('contextmenu',context,true);window.addEventListener('keydown',key);
  apply();
  return()=>{disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();
   host.removeEventListener('seneternal-perspective-gesture',gesture);
   window.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);
   window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);
   window.removeEventListener('contextmenu',context,true);window.removeEventListener('keydown',key);
   if(orbit){try{if(host.hasPointerCapture(orbit.id))host.releasePointerCapture(orbit.id);}catch{}}
   for(const id of touches.keys()){try{if(host.hasPointerCapture(id))host.releasePointerCapture(id);}catch{}}touches.clear();
   delete node.dataset.cameraFrames;delete node.dataset.cameraProjection;delete node.dataset.cameraError;delete node.dataset.cameraOrbit;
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
 return <div ref={marker} className="seneternal-perspective-stage" data-camera-mode={mode} aria-label={mode==='tcg'?'Angled tabletop camera':'Free orbit tabletop camera'}>
  <span>{mode==='tcg'?'Angled tabletop':'Free orbit · drag empty space to rotate'} · two fingers pan · pinch/scroll to move forward or back · 0 resets · Esc overhead</span>
 </div>;
}
