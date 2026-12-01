import * as THREE from 'three';
import {installDiceLighting} from './Dice3DLighting.ts';
// One idle renderer shared by dice and coins; simultaneous flights never share a lease.
let idle:THREE.WebGLRenderer|null=null;
let timer:ReturnType<typeof setTimeout>|null=null;
const prepared=new WeakMap<THREE.WebGLRenderer,()=>void>();
const create=()=>new THREE.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance'});
function destroy(renderer:THREE.WebGLRenderer){
 prepared.get(renderer)?.();prepared.delete(renderer);renderer.dispose();renderer.forceContextLoss();
}
function prepare(renderer:THREE.WebGLRenderer){
 if(prepared.has(renderer))return;
 const scene=new THREE.Scene();installDiceLighting(scene);
 const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,10);camera.position.z=5;
 const geo=new THREE.BoxGeometry(1,1,1),map=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 map.needsUpdate=true;map.colorSpace=THREE.SRGBColorSpace;
 const materials=[
   new THREE.MeshPhysicalMaterial({map,metalness:.5,roughness:.4,flatShading:true,side:THREE.DoubleSide,clearcoat:.82,iridescence:.65}),
   new THREE.MeshPhysicalMaterial({map,metalness:.87,roughness:.23,side:THREE.DoubleSide,clearcoat:.17}),
   new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.06,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true}),
   new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 ];
 for(const material of materials)scene.add(new THREE.Mesh(geo,material));
 renderer.setSize(4,4,false);renderer.compile(scene,camera);renderer.render(scene,camera);
 // Retain the small materials so shader programs stay cached between throws.
 prepared.set(renderer,()=>{geo.dispose();map.dispose();for(const m of materials)m.dispose();});
}
export function disposeIdleThrowRenderer(){
 if(timer!==null){clearTimeout(timer);timer=null;}
 if(idle){destroy(idle);idle=null;}
}
export function acquireThrowRenderer(){
 if(timer!==null){clearTimeout(timer);timer=null;}
 const renderer=idle;idle=null;
 if(renderer&&!renderer.getContext().isContextLost())return renderer;
 if(renderer)destroy(renderer);
 return create();
}
export function releaseThrowRenderer(renderer:THREE.WebGLRenderer,reuse=true){
 renderer.domElement.remove();
 if(!reuse||renderer.getContext().isContextLost()||idle){destroy(renderer);return;}
 renderer.renderLists.dispose();idle=renderer;timer=setTimeout(disposeIdleThrowRenderer,180000);
}
export function withIdleThrowRenderer(action:(renderer:THREE.WebGLRenderer)=>void){
 if(idle&&!idle.getContext().isContextLost())action(idle);
}
export function warmThrowRenderer(width=4,height=4){
 if(idle){if(idle.domElement.width!==Math.floor(width*idle.getPixelRatio())||idle.domElement.height!==Math.floor(height*idle.getPixelRatio()))idle.setSize(width,height,false);return;}
 try{const renderer=create();try{prepare(renderer);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(width,height,false);releaseThrowRenderer(renderer);}catch(error){destroy(renderer);throw error;}}
 catch{/* Existing roll fallback handles unavailable GPUs. */}
}
