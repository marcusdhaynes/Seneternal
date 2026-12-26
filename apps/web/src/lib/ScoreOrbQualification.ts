// Browser-only rendering qualification, imported by the camera smoke test.
import * as THREE from 'three';
import type {Application} from 'pixi.js';
import {createScoreOrbScene,setScoreOrbSource} from './ScoreOrbScene';

export function qualifyScoreOrbRendering(){
 const width=640,height=360,host=document.createElement('div'),scene=new THREE.Scene();
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
 renderer.setSize(width,height,false);renderer.setClearColor(0,0);
 const target=new THREE.WebGLRenderTarget(width,height);
 const app={screen:{width,height}} as Application;
 const turns=['idle','active','pending'] as const;
 setScoreOrbSource(host,{app,read:()=>[100,320,540].map((x,seat)=>({seat,value:8,x,y:180,scale:1,angle:seat*.8,turn:turns[seat]}))});
 const globes=createScoreOrbScene(host,scene);
 const results:{view:string;seat:number;width:number;height:number;interiorInk:number}[]=[];
 try{
  globes.sync(width,height);
  // Render actual globe glass/score shaders in isolation on a transparent
  // target. The surrounding wooden/gold hardware cannot contribute to the
  // silhouette, and all three turn colors are measured by coverage rather
  // than a green-only threshold (which sampled highlights on red/gold).
  const shells:THREE.Object3D[]=[];
  scene.traverse(n=>{if(n.name==='Spherical glass with internal score'){n.layers.set(1);shells.push(n);}});
  const perspective=new THREE.PerspectiveCamera(45,width/height,.1,3000);
  perspective.position.set(320,180,650);perspective.lookAt(320,180,0);perspective.updateProjectionMatrix();perspective.layers.set(1);
  const tilted=perspective.clone();tilted.position.set(320,-180,650);tilted.lookAt(320,180,0);tilted.updateProjectionMatrix();
  for(const [view,camera] of [['perspective',perspective],['tilted',tilted]] as const){
   globes.orient(camera,height);renderer.setRenderTarget(target);renderer.render(scene,camera);
   const rgba=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,rgba);
   for(const [seat,shell] of shells.entries()){
    const center=shell.getWorldPosition(new THREE.Vector3()).project(camera);
    const x=(center.x+1)*width/2,y=(center.y+1)*height/2;
    let left=width,right=-1,bottom=height,top=-1,interiorInk=0;
    for(let py=Math.max(0,Math.floor(y-55));py<=Math.min(height-1,Math.ceil(y+55));py++)for(let px=Math.max(0,Math.floor(x-55));px<=Math.min(width-1,Math.ceil(x+55));px++){
     const i=(py*width+px)*4,r=rgba[i],g=rgba[i+1],b=rgba[i+2];
     if(rgba[i+3]>35){left=Math.min(left,px);right=Math.max(right,px);bottom=Math.min(bottom,py);top=Math.max(top,py);}
     if(Math.hypot(px-x,py-y)<12&&r>130&&g>160&&b>130)interiorInk++;
    }
    results.push({view,seat,width:right-left+1,height:top-bottom+1,interiorInk});
   }
  }
  return results;
 }finally{
  renderer.setRenderTarget(null);globes.destroy();setScoreOrbSource(host,null);target.dispose();renderer.dispose();renderer.forceContextLoss();
 }
}
