import * as THREE from 'three';

// An offline, immutable studio environment for metallic and coated surfaces.
// Three's renderer prefilters the equirectangular map for each WebGL context.
// Reuse the source texture across throws, static dice, coin tosses and books.
let studioEnvironment:THREE.CanvasTexture|undefined;
export function installTabletopReflections(scene:THREE.Scene):void{
  if(!studioEnvironment){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const sky=ctx.createLinearGradient(0,0,0,256);
    sky.addColorStop(0,'#676b70');sky.addColorStop(.38,'#45494d');
    sky.addColorStop(.55,'#302d2b');sky.addColorStop(1,'#101416');
    ctx.fillStyle=sky;ctx.fillRect(0,0,512,256);
    const panel=(x:number,y:number,w:number,h:number,color:string)=>{
      ctx.save();ctx.shadowColor=color;ctx.shadowBlur=12;ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);ctx.restore();
    };
    // Broad warm softbox, cool edge light and a narrow reflected strip.
    panel(44,27,118,52,'#fff2d7');
    panel(305,35,76,45,'#c9e5f5');
    panel(205,75,16,66,'#b7aa8f');
    studioEnvironment=new THREE.CanvasTexture(canvas);
    studioEnvironment.mapping=THREE.EquirectangularReflectionMapping;
    studioEnvironment.colorSpace=THREE.SRGBColorSpace;
  }
  scene.environment=studioEnvironment;
  scene.environmentIntensity=.85;
}

/** Identical lights and directions for flying and settled die geometry.
 * Different light rigs made the same unchanged die look like a different
 * object at the exact instant the animated mesh was handed off. */
export function installDiceLighting(scene:THREE.Scene):void{
  installTabletopReflections(scene);
  scene.add(new THREE.AmbientLight(0xfff4e6,.70));
  const overhead=new THREE.DirectionalLight(0xffead0,2.5);
  overhead.position.set(-250,570,900);
  scene.add(overhead);
  const bounce=new THREE.DirectionalLight(0xb9dcf0,.65);
  bounce.position.set(510,-270,600);
  scene.add(bounce);
}
