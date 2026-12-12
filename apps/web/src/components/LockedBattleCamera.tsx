import {useLayoutEffect,useRef} from 'react';
import {makeLockedBattleProjection,setTableProjection} from '../lib/tableCameraProjection';
const worldNodes='img[data-game-card-id],.seneternal-stack-count,.seneternal-coin-above-card,.seneternal-rolled-die-above-card,.seneternal-dice-source-count,.seneternal-dice-result-bubble,.seneternal-shuffle-fx,.seneternal-deck-draw,.opponent-battle-divider';
export default function LockedBattleCamera({equalSides=false}:{equalSides?:boolean}){
 const marker=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const host=marker.current?.parentElement?.querySelector<HTMLElement>('.pixi-host');if(!host)return;
  const surface=document.createElement('div');surface.className='seneternal-camera-surface seneternal-battle-surface';
  host.prepend(surface);host.dataset.lockedBattle='true';
  const adopt=()=>{for(const child of Array.from(host.children))if(child!==surface&&child.matches(worldNodes))surface.appendChild(child);};
  const apply=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const p=makeLockedBattleProjection(w,h,equalSides);setTableProjection(host,p);host.style.setProperty('--battle-projection',p.css);surface.style.setProperty('transform',p.css,'important');adopt();host.dispatchEvent(new Event('seneternal-camera-update'));};
  const observer=new MutationObserver(adopt);observer.observe(host,{childList:true});const resize=new ResizeObserver(apply);resize.observe(host);apply();
  return()=>{observer.disconnect();resize.disconnect();delete host.dataset.lockedBattle;host.style.removeProperty('--battle-projection');setTableProjection(host,null);while(surface.firstChild)host.insertBefore(surface.firstChild,surface);surface.remove();host.dispatchEvent(new Event('seneternal-camera-exit'));};
 },[equalSides]);
 return <div ref={marker} data-battle-camera="locked" aria-hidden="true" className="seneternal-locked-battle-camera"/>;
}
