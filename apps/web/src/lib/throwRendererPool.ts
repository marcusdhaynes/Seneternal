import * as THREE from 'three';
// One idle renderer shared by dice and coins; simultaneous flights never share a lease.
let idle:THREE.WebGLRenderer|null=null;
let timer:ReturnType<typeof setTimeout>|null=null;
const create=()=>new THREE.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance'});
export function disposeIdleThrowRenderer(){
 if(timer!==null){clearTimeout(timer);timer=null;}
 if(idle){idle.dispose();idle.forceContextLoss();idle=null;}
}
export function acquireThrowRenderer(){
 if(timer!==null){clearTimeout(timer);timer=null;}
 const renderer=idle;idle=null;
 if(renderer&&!renderer.getContext().isContextLost())return renderer;
 if(renderer){renderer.dispose();renderer.forceContextLoss();}
 return create();
}
export function releaseThrowRenderer(renderer:THREE.WebGLRenderer,reuse=true){
 renderer.domElement.remove();
 if(!reuse||renderer.getContext().isContextLost()||idle){renderer.dispose();renderer.forceContextLoss();return;}
 renderer.renderLists.dispose();idle=renderer;timer=setTimeout(disposeIdleThrowRenderer,180000);
}
export function warmThrowRenderer(){
 if(idle)return;
 try{const renderer=create();renderer.setSize(1,1,false);releaseThrowRenderer(renderer);}
 catch{/* Existing roll fallback handles unavailable GPUs. */}
}
