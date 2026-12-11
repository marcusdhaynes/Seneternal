import type {Group,Scene} from 'three';
import {activeTableProjection} from './tableCameraProjection.ts';
type Stage={scene:Scene;groups:Set<Group>;frames:number};
const stages=new WeakMap<HTMLElement,Stage>();
/** Share the persistent room's depth buffer, camera and lights. Physics
 * retains the same canonical tabletop coordinates in every camera mode. */
export function registerNativeFlightStage(host:HTMLElement,scene:Scene){
 const stage:Stage={scene,groups:new Set(),frames:0};stages.set(host,stage);
 return ()=>{
  for(const group of stage.groups)group.removeFromParent();
  stage.groups.clear();if(stages.get(host)===stage)stages.delete(host);
  delete host.dataset.nativeFlightCount;delete host.dataset.nativeFlightFrames;
 };
}
export function presentNativeFlight(host:HTMLElement,group:Group,flatScene:Scene,canvas:HTMLCanvasElement){
 const stage=stages.get(host);
 const native=!!stage&&!!activeTableProjection(host)&&host.dataset.nativePresented==='true';
 if(native&&stage){if(group.parent!==stage.scene)stage.scene.add(group);stage.groups.add(group);}
 else{stage?.groups.delete(group);if(group.parent!==flatScene)flatScene.add(group);}
 canvas.style.visibility=native?'hidden':'visible';
 canvas.dataset.flightSpace=native?'native-perspective':'overhead';
 if(stage)host.dataset.nativeFlightCount=String(stage.groups.size);
 return native;
}
export function releaseNativeFlight(host:HTMLElement,group:Group){
 const stage=stages.get(host);stage?.groups.delete(group);group.removeFromParent();
 if(stage)host.dataset.nativeFlightCount=String(stage.groups.size);
}
export function noteNativeFlightFrame(host:HTMLElement){
 const stage=stages.get(host);
 if(stage?.groups.size)host.dataset.nativeFlightFrames=String(++stage.frames);
}
