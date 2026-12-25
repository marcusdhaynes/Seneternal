import {stopAtThrowWall,throwWallLimit,type DuelThrowWall} from './duelThrowWall.ts';
import {containProjectedFlight,flightProjection} from './flightContainment.ts';
import {presentNativeFlight,releaseNativeFlight} from './nativeFlightScene.ts';
/** Real 3D dice: WebGL geometry + a rigid-body solver. This module is loaded
 * only while dice are airborne; the rest of Seneternal remains Pixi-based. */
import * as THREE from 'three';
import {acquireThrowRenderer,releaseThrowRenderer,withIdleThrowRenderer} from './throwRendererPool.ts';
import {softTableBoundary,screenPolygon,rotatedContactExtent,type TablePoint} from './tableEdge.ts';
import {initialFlightStep,advanceFlightPhysics} from './throwStart.ts';
import {installDiceLighting} from './Dice3DLighting.ts';
import {createDie3DModel,dieGeometry,radiusFor,type NumberedFace} from './Dice3DGeometry.ts';
import {DEFAULT_DICE_THEME,type DiceThemeId} from './diceThemes.ts';
export {dieGeometry,createDie3DModel} from './Dice3DGeometry.ts';
import * as CANNON from 'cannon-es';
import {visibleDiceBounds,type DiceScreenBounds,type ScreenRect} from './diceScreenWalls.ts';
import {dieLaunchVelocity} from './diceThrowEngine.ts';

export interface Dice3DSource {sides:number;quantity:number;x:number;y:number;scale?:number;themeId?:DiceThemeId;quaternion?:[number,number,number,number]}
const rand=(max:number)=>{
  const word=new Uint32Array(1),limit=Math.floor(4294967296/max)*max;
  do{crypto.getRandomValues(word);}while(word[0]>=limit);
  return word[0]%max+1;
};
export interface Dice3DRect {left:number;top:number;right:number;bottom:number}
/** The source rack is inside the RIGHT drawer. Place a thrown solid past
 * the rim ON THE SIDE OF ITS FLICK, never always on the right as before.
 * Screen-space Y increases downward, matching aimY and tray coordinates. */
export function spawnOutsideTray(
  x:number,y:number,r:number,trays:readonly Dice3DRect[],aimX:number,aimY:number
):{x:number;y:number}{
  let px=x,py=y;
  for(const tray of trays){
    if(px<tray.left-r||px>tray.right+r||
       py<tray.top-r||py>tray.bottom+r)continue;
    if(Math.abs(aimX)>=Math.abs(aimY))
      px=aimX<0?tray.left-r-13:tray.right+r+13;
    else
      py=aimY<0?tray.top-r-13:tray.bottom+r+13;
  }
  return {x:px,y:py};
}
export interface Dice3DResult {sides:number;rolls:number[];x:number;y:number;rotation:number;quaternion:[number,number,number,number];altitude:number}
export interface Dice3DOptions {
  onFlightFrame?:(elapsedMs:number,frames:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]}[])=>void;
  host:HTMLElement;width:number;height:number;
  sources:Dice3DSource[];aimX:number;aimY:number;durationMs:number;throwDistance?:number;
  /** A picked-up die must launch at the pointer, not be pushed out of a source tray. */
  reroll?:boolean;
  /** Released gently from a held position: gravity only, no forced throw. */
  gentleDrop?:boolean;
  /** Source was picked up and released at this exact screen coordinate. */
  heldRelease?:boolean;
  trays:Dice3DRect[];obstacles:{x:number;y:number;sides?:number;scale?:number;radius?:number;kind?:'die'|'coin'}[];
  /** Physical book footprint(s) in CSS pixels, supplied by the Pixi scene. */
  books?:(Dice3DRect&{height?:number})[];
  tableEdge?:readonly TablePoint[];
  throwWall?:DuelThrowWall;
  done:(results:Dice3DResult[])=>void;
  /** A GPU/context/physics failure must never strand the roll in flight. */
  onError?:(error:unknown)=>void;
  /** True only once the replacement 3D renderer has painted the outcome. */
  canHandoff?:()=>boolean;
}
// Adjacent dice must fit within a 62-unit drawer.
export function convexShape(geom:THREE.BufferGeometry):CANNON.Shape{
  const attr=geom.getAttribute('position');
  const vertices:CANNON.Vec3[]=[],indices=new Map<string,number>(),faces:number[][]=[];
  for(let i=0;i+2<attr.count;i+=3){
    const face:number[]=[];
    for(let j=0;j<3;j++){
      const x=attr.getX(i+j),y=attr.getY(i+j),z=attr.getZ(i+j);
      const key=[x,y,z].map(v=>v.toFixed(4)).join(':');
      let n=indices.get(key);
      if(n===undefined){n=vertices.length;indices.set(key,n);vertices.push(new CANNON.Vec3(x,y,z));}
      face.push(n);
    }
    const a=vertices[face[0]],b=vertices[face[1]],c=vertices[face[2]];
    const cross=new CANNON.Vec3();
    b.vsub(a).cross(c.vsub(a),cross);
    const center=new CANNON.Vec3((a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3);
    if(cross.dot(center)<0)[face[1],face[2]]=[face[2],face[1]];
    if(new Set(face).size===3)faces.push(face);
  }
  return new CANNON.ConvexPolyhedron({vertices,faces});
}
/** Dice collide with each other AND with the supporting floor/screen walls. */
export const DIE_COLLISION_LAYER=1;
export const SCREEN_BOUNDARY_LAYER=2;
export const DIE_COLLISION_MASK=DIE_COLLISION_LAYER|SCREEN_BOUNDARY_LAYER;
function boxAt(world:CANNON.World,x:number,y:number,z:number,
  wx:number,wy:number,wz:number,friction:CANNON.Material):CANNON.Body{
  const body=new CANNON.Body({mass:0,material:friction,
    collisionFilterGroup:SCREEN_BOUNDARY_LAYER,collisionFilterMask:DIE_COLLISION_LAYER,
    shape:new CANNON.Box(new CANNON.Vec3(wx/2,wy/2,wz/2))});
  body.position.set(x,y,z);world.addBody(body);
  return body;
}
type FlightTemplate=ReturnType<typeof createDie3DModel>&{users:number};
const flightTemplates=new Map<string,FlightTemplate>();
function flightTemplate(sides:number,theme:DiceThemeId){
 const key=sides+':'+theme;let entry=flightTemplates.get(key);
 if(!entry){entry={...createDie3DModel(sides,radiusFor(sides),theme),users:0};flightTemplates.set(key,entry);}
 return entry;
}
function disposeFlightTemplate(t:FlightTemplate){
 t.group.traverse(child=>{
   if(child instanceof THREE.Mesh||child instanceof THREE.LineSegments){
     child.geometry.dispose();
     for(const m of Array.isArray(child.material)?child.material:[child.material]){
       if('map' in m&&m.map instanceof THREE.Texture)m.map.dispose();m.dispose();
     }
   }
 });
}
function trimFlightTemplates(){
 for(const [key,t] of flightTemplates){if(flightTemplates.size<=12)break;if(!t.users){disposeFlightTemplate(t);flightTemplates.delete(key);}}
}
export function clearPreparedDiceFlights(){
 for(const [key,t] of flightTemplates)if(!t.users){disposeFlightTemplate(t);flightTemplates.delete(key);}
}
export function prepareDiceFlight(sides:number,theme:DiceThemeId){
 withIdleThrowRenderer(renderer=>{
   const t=flightTemplate(sides,theme),scene=new THREE.Scene();installDiceLighting(scene);
   const camera=new THREE.OrthographicCamera(-40,40,40,-40,.1,1600);camera.position.z=100;
   scene.add(t.group.clone(true));renderer.compile(scene,camera);renderer.render(scene,camera);trimFlightTemplates();
 });
}
export function roll3DDice(opts:Dice3DOptions):()=>void{
  const releaseStarted=performance.now();
  const {host,width:w,height:h}=opts;
  const renderer=acquireThrowRenderer();
  const leases:FlightTemplate[]=[];
  const releaseLeases=()=>{for(const t of leases)t.users--;leases.length=0;trimFlightTemplates();};
  try{
  const pixelRatio=Math.min(window.devicePixelRatio||1,2);
  if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
  if(renderer.domElement.width!==Math.floor(w*pixelRatio)||renderer.domElement.height!==Math.floor(h*pixelRatio))renderer.setSize(w,h,false);
  renderer.setClearColor(0x000000,0);
  const canvas=renderer.domElement;
  canvas.className='seneternal-dice-3d-layer';canvas.style.cssText=
    'position:absolute;left:0;top:0;width:100%;height:100%;'+
    'pointer-events:none;z-index:89;display:block';
  host.appendChild(canvas);
  const scene=new THREE.Scene();const flightGroup=new THREE.Group();flightGroup.name='Airborne physical dice';scene.add(flightGroup);
  const camera=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,1600);
  camera.position.set(w/2,h/2,1100);camera.lookAt(w/2,h/2,0);
  installDiceLighting(scene);
  const world=new CANNON.World({gravity:new CANNON.Vec3(0,0,-1050)});
  world.allowSleep=true;(world.solver as CANNON.GSSolver).iterations=12;
  const dieMat=new CANNON.Material('polyhedral'),wallMat=new CANNON.Material('felt');
  world.addContactMaterial(new CANNON.ContactMaterial(dieMat,wallMat,
    {friction:.43,restitution:.35}));
  world.addContactMaterial(new CANNON.ContactMaterial(dieMat,dieMat,
    {friction:.32,restitution:.4}));
  // The floor and walls contain all dice; the shared die collision mask
  // also produces proper pairwise impulses, friction, and separation.
  const floor=new CANNON.Body({mass:0,shape:new CANNON.Plane(),material:wallMat,
    collisionFilterGroup:SCREEN_BOUNDARY_LAYER,collisionFilterMask:DIE_COLLISION_LAYER});
  world.addBody(floor);
  // The original 156-unit-high walls allowed powerful throws to vault
  // straight over the screen edge. Tall rigid walls give real rebounds;
  // a post-step sphere constraint guarantees no high-speed tunnelling.
  const wall=22,wallHeight=1600,wallCenterZ=wallHeight/2;
  const screenWalls=[
    boxAt(world,-wall/2,h/2,wallCenterZ,wall,h+wall*2,wallHeight,wallMat),
    boxAt(world,w+wall/2,h/2,wallCenterZ,wall,h+wall*2,wallHeight,wallMat),
    boxAt(world,w/2,h+wall/2,wallCenterZ,w+wall*2,wall,wallHeight,wallMat),
    boxAt(world,w/2,-wall/2,wallCenterZ,w+wall*2,wall,wallHeight,wallMat)
  ];
  const visibleViewport=():DiceScreenBounds=>{
    const screen=host.getBoundingClientRect();
    const clips:ScreenRect[]=[];
    // The browser screen and every genuinely clipped parent are physical
    // boundaries too (e.g., when the app lives in a smaller embedded pane).
    for(let parent=host.parentElement;parent;parent=parent.parentElement){
      const style=window.getComputedStyle(parent);
      if(['hidden','clip','auto','scroll'].includes(style.overflowX)||
         ['hidden','clip','auto','scroll'].includes(style.overflowY)){
        const area=parent.getBoundingClientRect();
        clips.push({left:area.left,top:area.top,width:area.width,height:area.height});
      }
    }
    const vv=window.visualViewport;
    if(vv)clips.push({left:vv.offsetLeft,top:vv.offsetTop,
      width:vv.width,height:vv.height});
    return visibleDiceBounds({left:screen.left,top:screen.top,
      width:screen.width,height:screen.height},
      window.innerWidth,window.innerHeight,w,h,clips);
  };
  const moveScreenWalls=(bounds:DiceScreenBounds)=>{
    screenWalls[0].position.x=bounds.left-wall/2;
    screenWalls[1].position.x=bounds.right+wall/2;
    screenWalls[2].position.y=h-bounds.top+wall/2;
    screenWalls[3].position.y=h-bounds.bottom-wall/2;
    for(const barrier of screenWalls){
      barrier.aabbNeedsUpdate=true;
      barrier.wakeUp();
    }
  };
  const wallLimits=new Map<CANNON.Body,ReturnType<typeof throwWallLimit>>();
  let currentScreenBounds=visibleViewport();
  const contain=(body:CANNON.Body,vertices:readonly {x:number;y:number;z:number}[],scale:number,dt:number)=>{const projection=flightProjection(host),extent=rotatedContactExtent(vertices,body.quaternion),radius=Math.max(1,...vertices.map(v=>Math.hypot(v.x,v.y,v.z)));containProjectedFlight(body,projection,currentScreenBounds,opts.tableEdge,extent,radius,h,projection?3.2*scale:0,dt,.48);};
  moveScreenWalls(currentScreenBounds);
  // A hardcover is a solid raised obstacle, not a decorative overlay.
  // Rigid boxes prevent dice (including D02 flipcoins) from ghosting through
  // it, while high airborne throws may still naturally clear its top.
  for(const book of opts.books??[]){
    if(![book.left,book.top,book.right,book.bottom].every(Number.isFinite))continue;
    const width=book.right-book.left,height=book.bottom-book.top;
    if(width<2||height<2)continue;
    const thickness=Math.max(1,book.height??36);
    boxAt(world,(book.left+book.right)/2,
      h-(book.top+book.bottom)/2,thickness/2,width,height,thickness,wallMat);
  }
  // Previously settled dice are static contact bodies: new dice cannot
  // ghost through them, while their saved outcome remains authoritative.
  for(const oldDie of opts.obstacles.slice(-60)){
    if(!Number.isFinite(oldDie.x)||!Number.isFinite(oldDie.y))continue;
    const scale=Number.isFinite(oldDie.scale)?Math.max(.08,Math.min(4,oldDie.scale??1)):1;
    const sides=Number.isFinite(oldDie.sides)?Math.max(2,oldDie.sides??6):6;
    const radius=Math.max(.5,oldDie.radius??radiusFor(sides)*scale);
    const isCoin=oldDie.kind==='coin'||sides===2,thickness=radius*.15;
    const settled=new CANNON.Body({mass:0,material:dieMat,collisionFilterGroup:DIE_COLLISION_LAYER,collisionFilterMask:DIE_COLLISION_LAYER});
    if(isCoin)settled.addShape(new CANNON.Cylinder(radius,radius,thickness,48),undefined,new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(1,0,0),Math.PI/2));
    else settled.addShape(new CANNON.Sphere(radius));
    settled.position.set(oldDie.x,h-oldDie.y,isCoin?thickness/2:radius);
    world.addBody(settled);
  }
  // Every newly thrown die is a dynamic body that can strike its peers.
  // All dice launch using the same measured screen-space gesture. Physics
  // receives Y-up coordinates, but the direction is never randomized.
  const gentleDrop=opts.gentleDrop===true;
  const launch=dieLaunchVelocity(opts.aimX,opts.aimY,opts.durationMs,gentleDrop,opts.throwDistance);
  const objects:{sides:number;quantity:number;scale:number;mesh:THREE.Group;
    body:CANNON.Body;faces:NumberedFace[];shadow:THREE.Mesh;vertices:{x:number;y:number;z:number}[]}[]=[];
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;
  const ctx=shadowCanvas.getContext('2d');
  if(ctx){const g=ctx.createRadialGradient(32,32,2,32,32,31);
    g.addColorStop(0,'#00000085');g.addColorStop(1,'#00000000');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);}
  const shadowTex=new THREE.CanvasTexture(shadowCanvas);
  for(let i=0;i<opts.sources.length;i++){
    const source=opts.sources[i],side=source.sides,
      r=radiusFor(side)*Math.max(.08,Math.min(4,source.scale??1));
    const template=flightTemplate(side,source.themeId??DEFAULT_DICE_THEME);
    template.users++;leases.push(template);
    const mesh=template.group.clone(true),faces=template.faces;
    const factor=r/radiusFor(side);mesh.scale.setScalar(factor);
    const geom=template.geometry.clone();geom.scale(factor,factor,factor);
    const pos=geom.getAttribute('position'),vertices:{x:number;y:number;z:number}[]=[],unique=new Set<string>();
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),key=x+':'+y+':'+z;
      if(!unique.has(key)){unique.add(key);vertices.push({x,y,z});}
    }
    const body=new CANNON.Body({mass:side===2?.85:1.05+side/170,
      material:dieMat,collisionFilterGroup:DIE_COLLISION_LAYER,
      collisionFilterMask:DIE_COLLISION_MASK,
      linearDamping:.13,angularDamping:.14,
      allowSleep:true,sleepSpeedLimit:.22,sleepTimeLimit:.7});
    body.addShape(side===2?
      new CANNON.Cylinder(r,r,4*factor,32):convexShape(geom),
      undefined,side===2?new CANNON.Quaternion().setFromAxisAngle(
        new CANNON.Vec3(1,0,0),Math.PI/2):undefined);
    geom.dispose();
    let startX=source.x,startY=source.y;
    // Spawn mixed throws as a staggered cluster, with sufficient clearance
    // for genuine Cannon die-to-die contact rather than mesh overlap.
    if(!opts.reroll&&!opts.heldRelease&&opts.sources.length>1){
      const meanX=opts.sources.reduce((n,s)=>n+s.x,0)/opts.sources.length;
      const meanY=opts.sources.reduce((n,s)=>n+s.y,0)/opts.sources.length;
      startX=meanX+(i%3-1)*37;
      startY=meanY+Math.floor(i/3)*35-25;
    }
    if(opts.heldRelease&&i>0){
      const preceding=opts.sources.slice(0,i).filter(p=>Math.hypot(p.x-source.x,p.y-source.y)<.5).length;
      if(preceding){const angle=preceding*2.399963;const spread=r*2.2*Math.sqrt(preceding);startX+=Math.cos(angle)*spread;startY+=Math.sin(angle)*spread;}
    }
    // Release directly from the die's actual position. Invisible drawer
    // walls can no longer teleport the die or reverse its throw direction.
    body.position.set(flightProjection(host)?startX:THREE.MathUtils.clamp(startX,0,w),h-
      (flightProjection(host)?startY:THREE.MathUtils.clamp(startY,0,h)),
      Math.max(r+6,(gentleDrop?65:48)*(source.scale??1))+i*7);
    if(source.quaternion)body.quaternion.set(...source.quaternion);
    else if(opts.heldRelease)body.quaternion.setFromEuler(0,0,0,'XYZ');
    else body.quaternion.setFromEuler(Math.random()*Math.PI*2,
      Math.random()*Math.PI*2,Math.random()*Math.PI*2,'XYZ');
    // IMPORTANT: project the spawn point INSIDE the actual visible bounds
    // BEFORE assigning throw velocity. Previously this bounds correction
    // reflected an outward-pointing velocity at time zero, making some
    // dice launch in precisely the OPPOSITE direction to the hand.
    body.velocity.set(0,0,0);
    contain(body,vertices,source.scale??1,0);
    const limit=throwWallLimit(opts.throwWall,source.y,Math.max(1,...vertices.map(v=>Math.hypot(v.x,v.y,v.z))));
    if(limit){
      stopAtThrowWall(body,h,limit);
      // A fixed-step constraint prevents tunneling even between paints.
      world.addEventListener('postStep',()=>stopAtThrowWall(body,h,limit));
      wallLimits.set(body,limit);
    }
    // No random linear-vector rotation; tiny speed variance cannot change
    // its sign. Spin/tumbling are independent of the launch heading.
    const spread=.97+Math.random()*.06;
    body.velocity.set(launch.x*spread,launch.y*spread,launch.z);
    body.angularVelocity.set(gentleDrop?(Math.random()-.5)*1.2:
      launch.spinX+(Math.random()-.5)*2,
      gentleDrop?(Math.random()-.5)*1.2:
      launch.spinY+(Math.random()-.5)*2,
      gentleDrop?(Math.random()-.5)*.8:(Math.random()-.5)*8);
    world.addBody(body);flightGroup.add(mesh);
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(r*1.45,48),
      new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.44,depthWrite:false}));
    shadow.position.z=.4;flightGroup.add(shadow);
    objects.push({sides:side,quantity:source.quantity,scale:source.scale??1,
      mesh,body,faces,shadow,vertices});
  }
  let stopped=false,frame=0,previous=performance.now(),elapsed=0;
  const cleanup=()=>{
    if(stopped)return;
    stopped=true;if(frame)cancelAnimationFrame(frame);
    releaseNativeFlight(host,flightGroup);canvas.remove();
    for(const obj of objects){obj.shadow.geometry.dispose();(obj.shadow.material as THREE.Material).dispose();}
    releaseLeases();
    shadowTex.dispose();releaseThrowRenderer(renderer);
  };
  let lastSample=-1000;
  const sampleFlight=(elapsed:number,force=false)=>{
    if(!opts.onFlightFrame||(!force&&elapsed-lastSample<100))return;
    lastSample=elapsed;
    opts.onFlightFrame(elapsed,objects.map(({body,scale})=>({x:body.position.x,y:h-body.position.y,altitude:Math.max(0,body.position.z/Math.max(.08,scale)),quaternion:[body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w]})));
  };
  sampleFlight(0,true);
  const complete=()=>{
    const result:Dice3DResult[]=objects.map(obj=>{
      const q=new THREE.Quaternion(obj.body.quaternion.x,obj.body.quaternion.y,
        obj.body.quaternion.z,obj.body.quaternion.w);
      const winning=obj.faces.reduce((best,f)=>{
        const score=f.normal.clone().applyQuaternion(q).z;
        return score>best.score?{score,value:f.value}:best;
      },{score:-Infinity,value:rand(obj.sides)});
      const visible=obj.sides===2?
        new THREE.Vector3(0,0,1).applyQuaternion(q).z>=0?1:2:
        winning.value;
      const rolls=Array.from({length:obj.quantity},(_,i)=>i===0?visible:rand(obj.sides));
      // Clamp once more before saving, with the full model's footprint.
      contain(obj.body,obj.vertices,obj.scale,0);
      stopAtThrowWall(obj.body,h,wallLimits.get(obj.body));
      return {sides:obj.sides,rolls,
        x:obj.body.position.x,
        y:h-obj.body.position.y,
        rotation:Math.atan2(2*(q.w*q.z+q.x*q.y),
          1-2*(q.y*q.y+q.z*q.z))*180/Math.PI,
        quaternion:[q.x,q.y,q.z,q.w] as [number,number,number,number],
        altitude:Math.max(0,obj.body.position.z/Math.max(.08,obj.scale))};
    });
    // Preserve the visible final frame until the static renderer has drawn
    // the exact recorded quaternion; otherwise a die visibly teleports.
    sampleFlight(Math.min(6999,elapsed*1000),true);
    opts.done(result);
    // Never remove the animated mesh before the STATIC THREE renderer has
    // actually painted the exact final quaternion. The old fixed two-frame
    // delay could reveal a flat placeholder (or a blank frame) on slow GPUs.
    const handoffStarted=performance.now();
    const transfer=()=>{
      if(stopped)return;
      if(opts.canHandoff?.()||performance.now()-handoffStarted>1800){
        cleanup();return;
      }
      frame=requestAnimationFrame(transfer);
    };
    frame=requestAnimationFrame(transfer);
  };
  const tick=(now:number)=>{
    if(stopped)return;
    try{
      const dt=Math.max(0,Math.min(.1,(now-previous)/1000));
      previous=now;
      currentScreenBounds=visibleViewport();
      moveScreenWalls(currentScreenBounds);
      const projected=!!flightProjection(host);for(const wall of screenWalls)wall.collisionResponse=!projected;
      elapsed+=advanceFlightPhysics(world,dt);
      const native=presentNativeFlight(host,flightGroup,scene,canvas);
      for(const obj of objects){
        const b=obj.body,m=obj.mesh;
        const lift=native?3.2*obj.scale:0;
        // Apply to every integration, BEFORE painting; at no point can the
        // die's full visible geometry escape any edge of the player's screen.
        contain(b,obj.vertices,obj.scale,dt);
        stopAtThrowWall(b,h,wallLimits.get(b));
        m.position.set(b.position.x,b.position.y,b.position.z+lift);
        m.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
        obj.shadow.position.set(b.position.x,b.position.y,.4+lift);
        obj.shadow.scale.setScalar(1+Math.min(1,b.position.z/150));
        (obj.shadow.material as THREE.MeshBasicMaterial).opacity=
          Math.max(.1,.45-Math.max(0,b.position.z)*.002);
      }
      if(!native)renderer.render(scene,camera);
      sampleFlight(elapsed*1000);
      if(elapsed>1.5&&objects.every(o=>o.body.sleepState===CANNON.Body.SLEEPING||
        (o.body.velocity.length()<13&&o.body.angularVelocity.length()<.55&&o.body.position.z<32))||
        elapsed>6){complete();return;}
      frame=requestAnimationFrame(tick);
    }catch(error){
      cleanup();
      opts.onError?.(error);
    }
  };
  previous=performance.now()-initialFlightStep(releaseStarted,performance.now())*1000;
  tick(performance.now());
  return cleanup;
  }catch(error){
    // A partially initialized 3D scene must not consume GPU contexts.
    releaseLeases();
    try{releaseThrowRenderer(renderer,false);}
    finally{renderer.domElement.remove();}
    throw error;
  }
}
