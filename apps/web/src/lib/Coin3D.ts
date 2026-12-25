import {stopAtThrowWall,throwWallLimit,type DuelThrowWall} from './duelThrowWall.ts';
import {containProjectedFlight,flightProjection,flightViewport} from './flightContainment.ts';
import {presentNativeFlight,releaseNativeFlight} from './nativeFlightScene.ts';
/** Actual rigid-body coin toss: a Cannon-es cylinder drives a textured
 * Three.js metal coin. The WebGL scene exists only for the airborne throw. */
import * as THREE from 'three';
import {acquireThrowRenderer,releaseThrowRenderer,withIdleThrowRenderer} from './throwRendererPool.ts';
import {softTableBoundary,screenPolygon,coinContactExtent,type TablePoint} from './tableEdge.ts';
import {initialFlightStep,advanceFlightPhysics} from './throwStart.ts';
import {installTabletopReflections} from './Dice3DLighting.ts';
import * as CANNON from 'cannon-es';
import type {CoinAppearance} from '../components/CoinArt';

export interface CoinTossObstacles {
  books:readonly {left:number;top:number;right:number;bottom:number;height?:number}[];
  solids:readonly {x:number;y:number;radius:number;kind:'die'|'coin'}[];
}
export interface CoinTossResult {x:number;y:number;heads:boolean;rotation:number}
export interface CoinTossOptions extends CoinTossObstacles {
  host:HTMLElement;width:number;height:number;
  x:number;y:number;deltaX:number;deltaY:number;durationMs:number;throwDistance?:number;
  radius:number;value:number|string;color:string;appearance:CoinAppearance;
  tableEdge?:readonly TablePoint[];
  throwWall?:DuelThrowWall;
  onFrame?:(elapsedMs:number,pose:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]})=>void;
  onLand:(result:CoinTossResult)=>void;onError?:(error:unknown)=>void;
}
const clamp=(n:number,low:number,high:number)=>Math.max(low,Math.min(high,n));
function shades(color:string){
  const base=/^#[0-9a-fA-F]{6}$/.test(color)?new THREE.Color(color):new THREE.Color('#d8b979');
  return {base,light:base.clone().lerp(new THREE.Color('#ffffff'),.56),
    dark:base.clone().multiplyScalar(.31)};
}
const coinFaces=new Map<string,HTMLCanvasElement>();
const coinTextures=new Map<string,THREE.CanvasTexture>();

function faceTexture(value:string,color:string,heads:boolean,appearance:CoinAppearance){
  const key=JSON.stringify([value,color,heads,appearance.finish]);
  const saved=coinTextures.get(key);if(saved)return saved;
  const prior=coinFaces.get(key);
  const canvas=prior??document.createElement('canvas');
  if(!prior){canvas.width=canvas.height=1536;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Coin texture canvas unavailable');
  ctx.scale(3,3);
  const {base,light,dark}=shades(color);
  const hex=(c:THREE.Color)=>'#'+c.getHexString();
  const gradient=ctx.createRadialGradient(180,150,28,255,255,255);
  gradient.addColorStop(0,hex(light));gradient.addColorStop(.66,hex(base));
  gradient.addColorStop(1,hex(dark));
  ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(256,256,254,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=hex(dark);ctx.lineWidth=19;
  ctx.beginPath();ctx.arc(256,256,239,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=hex(light);ctx.lineWidth=6;
  for(const radius of [222,196,176]){
    ctx.beginPath();ctx.arc(256,256,radius,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,x=Math.cos(a),y=Math.sin(a);
    ctx.beginPath();ctx.moveTo(256+x*206,256+y*206);
    ctx.lineTo(256+x*216,256+y*216);
    ctx.lineWidth=3;ctx.strokeStyle=hex(dark);ctx.stroke();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=hex(dark);
  ctx.font=heads?'900 130px Georgia, serif':'bold 55px Georgia, serif';
  ctx.shadowColor='rgba(255,255,255,.52)';ctx.shadowBlur=2;
  ctx.shadowOffsetY=3;
  ctx.fillText(heads?value:'SENETERNAL',256,260,310);
  ctx.shadowBlur=0;
  if(!heads){
    ctx.font='bold 96px Georgia, serif';ctx.fillText('✦',256,190);
    ctx.font='bold 30px Georgia, serif';ctx.fillText('TABLETOP COIN',256,330,260);
  }else{
    ctx.font='bold 27px Georgia, serif';ctx.fillText('SENETERNAL',256,357,260);
  }
  if(appearance.finish==='brushed'){
    ctx.globalAlpha=.065;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;
    for(let i=0;i<150;i++){
      const y=45+i*3;ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(472,y);ctx.stroke();
    }
  }
  coinFaces.set(key,canvas);

  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.anisotropy=16;coinTextures.set(key,texture);
  return texture;
}
type CoinMaterial=Pick<CoinTossOptions,'value'|'color'|'appearance'>;
type Resources={geometries:THREE.BufferGeometry[];materials:THREE.Material[];textures:THREE.Texture[]};
function coinMesh(radius:number,thickness:number,opt:CoinMaterial,resources:Resources){
  const color=shades(opt.color),finish=opt.appearance.finish;
  const metalness=finish==='enamel'?.25:finish==='matte'?.32:.87;
  const roughness=finish==='matte'?.82:finish==='brushed'?.46:.23;
  const heads=faceTexture(String(opt.value),opt.color,true,opt.appearance),
    tails=faceTexture(String(opt.value),opt.color,false,opt.appearance);
  // Face textures are retained across throws.
  const edge=new THREE.MeshStandardMaterial({color:color.base,metalness:.86,roughness:.3,side:THREE.DoubleSide});
  const front=new THREE.MeshPhysicalMaterial({map:heads,metalness,roughness,clearcoat:.17,
    clearcoatRoughness:.22,side:THREE.DoubleSide});
  const back=new THREE.MeshPhysicalMaterial({map:tails,metalness,roughness,clearcoat:.17,
    clearcoatRoughness:.22,side:THREE.DoubleSide});
  resources.materials.push(edge,front,back);
  const root=new THREE.Group();
  const geo=new THREE.CylinderGeometry(radius,radius,thickness,72,1,false);
  resources.geometries.push(geo);
  const disk=new THREE.Mesh(geo,[edge,front,back]);
  disk.rotation.x=Math.PI/2;root.add(disk);
  const ring=new THREE.TorusGeometry(radius*.967,thickness*.095,5,72);
  resources.geometries.push(ring);
  const trim=new THREE.MeshStandardMaterial({color:color.light,metalness:.95,roughness:.16});
  resources.materials.push(trim);
  for(const z of [-thickness*.45,thickness*.45]){
    const band=new THREE.Mesh(ring,trim);band.position.z=z;root.add(band);
  }
  // Real milled sidewall teeth rotate with the cylinder. Instancing keeps
  // 60 facets to a single GPU draw, even on a low-power mobile device.
  const teethGeo=new THREE.BoxGeometry(Math.max(.35,radius*.017),
    Math.max(.35,radius*.025),thickness*.79);
  resources.geometries.push(teethGeo);
  const teeth=new THREE.InstancedMesh(teethGeo,trim,60);
  const dummy=new THREE.Object3D();
  for(let i=0;i<60;i++){
    const angle=i*Math.PI*2/60;
    dummy.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,0);
    dummy.rotation.set(0,0,angle+Math.PI/2);
    dummy.updateMatrix();teeth.setMatrixAt(i,dummy.matrix);
  }
  teeth.instanceMatrix.needsUpdate=true;root.add(teeth);
  return root;
}
function shadowTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx?.scale(2,2);
  if(ctx){const gradient=ctx.createRadialGradient(64,64,6,64,64,62);
    gradient.addColorStop(0,'rgba(0,0,0,.46)');
    gradient.addColorStop(.5,'rgba(0,0,0,.19)');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  }
  return new THREE.CanvasTexture(canvas);
}
// Retain exact high-resolution coin meshes and shader programs, just as
// for dice. Unit geometry is shared; a flight clones only the transform
// tree and scales it to the released coin's physical radius.
type CoinTemplate={group:THREE.Group;resources:Resources;users:number;material:CoinMaterial;warmed:WeakSet<THREE.WebGLRenderer>};
const coinTemplates=new Map<string,CoinTemplate>();
const templateRadius=16;
function templateKey(opt:CoinMaterial){return JSON.stringify([String(opt.value),opt.color,opt.appearance.finish]);}
function coinTemplate(opt:CoinMaterial){
 const key=templateKey(opt);let entry=coinTemplates.get(key);
 if(entry){coinTemplates.delete(key);coinTemplates.set(key,entry);return entry;}
 const resources:Resources={geometries:[],materials:[],textures:[]};
 entry={group:coinMesh(templateRadius,templateRadius*.15,opt,resources),resources,users:0,material:{...opt},warmed:new WeakSet()};
 coinTemplates.set(key,entry);return entry;
}
function disposeCoinTemplate(key:string,entry:CoinTemplate){
 for(const g of entry.resources.geometries)g.dispose();
 for(const m of entry.resources.materials)m.dispose();
 for(const heads of [true,false]){
  const k=JSON.stringify([String(entry.material.value),entry.material.color,heads,entry.material.appearance.finish]);
  coinTextures.get(k)?.dispose();coinTextures.delete(k);coinFaces.delete(k);
 }
 coinTemplates.delete(key);
}
function trimCoinTemplates(limit=12){
 for(const [key,entry] of coinTemplates){if(coinTemplates.size<=limit)break;if(!entry.users)disposeCoinTemplate(key,entry);}
}
export function clearPreparedCoinFlights(){trimCoinTemplates(0);}
function installCoinLighting(scene:THREE.Scene){
 installTabletopReflections(scene);
 scene.add(new THREE.HemisphereLight(0xfff1df,0x293b47,1.15));
 const key=new THREE.DirectionalLight(0xffead0,2.5);key.position.set(-230,310,750);scene.add(key);
 const rim=new THREE.DirectionalLight(0xb9dcf0,.8);rim.position.set(260,-240,520);scene.add(rim);
}
/** Create the stamped faces, geometry and actual flight shaders before
 * pointer release; retain materials so Three's programs stay resident. */
export function prepareCoinArtwork(value:string|number,color:string,appearance:CoinAppearance){
 const entry=coinTemplate({value,color,appearance});
 withIdleThrowRenderer(renderer=>{
  if(entry.warmed.has(renderer))return;
  const scene=new THREE.Scene();installCoinLighting(scene);
  const camera=new THREE.OrthographicCamera(-40,40,40,-40,.1,1800);camera.position.z=100;
  const mesh=entry.group.clone(true);scene.add(mesh);
  const shadow=shadowTexture(),geo=new THREE.CircleGeometry(templateRadius*1.28,48);
  const mat=new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.48});
  scene.add(new THREE.Mesh(geo,mat));
  try{renderer.compile(scene,camera);renderer.render(scene,camera);entry.warmed.add(renderer);}
  finally{geo.dispose();mat.dispose();shadow.dispose();}
 });
 trimCoinTemplates();
}
/** The returned stop function cancels a midflight throw and frees all GPU
 * allocations; caller must dispose on unmount. */
export function tossCoin3D(opt:CoinTossOptions):()=>void{
  const releaseStarted=performance.now();
  const {width,height,host}=opt;
  if(width<=0||height<=0)throw Error('Invalid coin toss viewport');
  const renderer=acquireThrowRenderer();
  const resources:Resources={geometries:[],materials:[],textures:[]};
  let canvas:HTMLCanvasElement|null=null,frame=0,ended=false,template:CoinTemplate|undefined;
  const flightGroup=new THREE.Group();flightGroup.name='Airborne physical coin';
  const cleanup=()=>{
    if(ended)return;
    ended=true;if(frame)cancelAnimationFrame(frame);releaseNativeFlight(host,flightGroup);canvas?.remove();
    for(const geometry of resources.geometries)geometry.dispose();
    for(const material of resources.materials)material.dispose();
    for(const texture of resources.textures)texture.dispose();
    if(template){template.users--;template=undefined;trimCoinTemplates();}
    releaseThrowRenderer(renderer);
  };
  try{
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
    if(renderer.domElement.width!==Math.floor(width*pixelRatio)||renderer.domElement.height!==Math.floor(height*pixelRatio))renderer.setSize(width,height,false);
    renderer.setClearColor(0x000000,0);
    canvas=renderer.domElement;canvas.className='seneternal-coin-3d-layer';
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;'+
      'pointer-events:none;z-index:95;display:block;';
    host.appendChild(canvas);
    const scene=new THREE.Scene();scene.add(flightGroup);
    installCoinLighting(scene);
    const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,1800);
    camera.position.set(width/2,height/2,1100);camera.lookAt(width/2,height/2,0);
    const world=new CANNON.World({gravity:new CANNON.Vec3(0,0,-1040)});
    world.allowSleep=true;(world.solver as CANNON.GSSolver).iterations=18;
    const metal=new CANNON.Material('coin-metal'),felt=new CANNON.Material('felt'),
      solid=new CANNON.Material('hardcover-and-dice');
    world.addContactMaterial(new CANNON.ContactMaterial(metal,felt,{friction:.64,restitution:.27}));
    world.addContactMaterial(new CANNON.ContactMaterial(metal,solid,{friction:.48,restitution:.36}));
    world.addBody(new CANNON.Body({mass:0,material:felt,shape:new CANNON.Plane()}));
    function barrier(x:number,y:number,z:number,dx:number,dy:number,dz:number){
      const body=new CANNON.Body({mass:0,material:solid,
        shape:new CANNON.Box(new CANNON.Vec3(dx/2,dy/2,dz/2))});
      body.position.set(x,y,z);world.addBody(body);
    }
    // Screen edges are enforced using current clipped viewport and camera
    // frustum after integration, not fixed overhead-space walls.
    for(const book of opt.books){
      const w=book.right-book.left,h=book.bottom-book.top;
      const thickness=Math.max(1,book.height??36);
      if(w>1&&h>1&&[book.left,book.top,book.right,book.bottom].every(Number.isFinite))
        barrier((book.left+book.right)/2,height-(book.top+book.bottom)/2,thickness/2,w,h,thickness);
    }
    for(const piece of opt.solids.slice(-100)){
      const radius=Math.max(.5,piece.radius);
      if(![piece.x,piece.y].every(Number.isFinite))continue;
      const shape=piece.kind==='coin'
        ?new CANNON.Cylinder(radius,radius,radius*.15,48):new CANNON.Sphere(radius);
      const fixed=new CANNON.Body({mass:0,material:solid});
      if(piece.kind==='coin')
        fixed.addShape(shape,undefined,new CANNON.Quaternion().setFromAxisAngle(
          new CANNON.Vec3(1,0,0),Math.PI/2));
      else fixed.addShape(shape);
      fixed.position.set(piece.x,height-piece.y,piece.kind==='coin'?radius*.075:radius);
      world.addBody(fixed);
    }
    const radius=Math.max(.5,opt.radius),thickness=radius*.15;
    template=coinTemplate(opt);template.users++;
    const mesh=template.group.clone(true);mesh.scale.setScalar(radius/templateRadius);flightGroup.add(mesh);
    const body=new CANNON.Body({mass:.042,material:metal,linearDamping:.09,
      angularDamping:.11,allowSleep:true,sleepSpeedLimit:.55,sleepTimeLimit:.72});
    body.addShape(new CANNON.Cylinder(radius,radius,thickness,40),undefined,
      new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(1,0,0),Math.PI/2));
    body.position.set(flightProjection(host)?opt.x:clamp(opt.x,0,width),
      height-(flightProjection(host)?opt.y:clamp(opt.y,0,height)),Math.max(radius*.85,22));
    body.quaternion.setFromEuler((Math.random()-.5)*.2,
      (Math.random()-.5)*.2,Math.random()*Math.PI*2);
    const limit=throwWallLimit(opt.throwWall,opt.y,Math.hypot(radius,thickness/2));
    if(limit)world.addEventListener('postStep',()=>stopAtThrowWall(body,height,limit));
    const contain=(dt:number)=>{const p=flightProjection(host);containProjectedFlight(body,p,flightViewport(host,width,height),opt.tableEdge,coinContactExtent(radius,thickness,body.quaternion),Math.hypot(radius,thickness/2),height,p?3.2*radius/10.3:0,dt,.35);stopAtThrowWall(body,height,limit);};
    contain(0);
    const duration=clamp(opt.durationMs/1000,.025,.22);
    const distanceScale=clamp(opt.throwDistance??100,25,200)/100;
    const vx=clamp(opt.deltaX/duration*.52,-660,660)*distanceScale,
      vy=clamp(-opt.deltaY/duration*.52,-660,660)*distanceScale;
    const speed=Math.hypot(vx,vy);
    body.velocity.set(vx,vy,clamp(95+speed*.17,110,250));
    const forward=Math.max(1,speed),flips=clamp(10+speed*.022,12,39);
    body.angularVelocity.set(-vy/forward*flips,vx/forward*flips,(Math.random()-.5)*10);
    world.addBody(body);
    const shadowMap=shadowTexture();resources.textures.push(shadowMap);
    const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,
      depthWrite:false,opacity:.48});resources.materials.push(shadowMaterial);
    const shadowGeo=new THREE.CircleGeometry(radius*1.28,48);
    resources.geometries.push(shadowGeo);
    const shadow=new THREE.Mesh(shadowGeo,shadowMaterial);flightGroup.add(shadow);
    let previous=performance.now(),elapsed=0,settledAt=0,finished=false;
    const complete=()=>{
      if(finished||ended)return;finished=true;
      contain(0);
      const normal=body.quaternion.vmult(new CANNON.Vec3(0,0,1));
      const q=body.quaternion;
      const rotation=Math.atan2(2*(q.w*q.z+q.x*q.y),1-2*(q.y*q.y+q.z*q.z));
      const result:CoinTossResult={x:body.position.x,
        y:height-body.position.y,
        heads:normal.z>=0,rotation};
      opt.onLand(result);
      // The 3D coin must stay visible through the authoritative game-state
      // commit and the next DOM/Pixi paint, even on slower devices.
      const handoffStarted=performance.now();
      const handoff=(time:number)=>{
        if(ended)return;
        if(time-handoffStarted>=190){cleanup();return;}
        frame=requestAnimationFrame(handoff);
      };
      frame=requestAnimationFrame(handoff);
    };
    const tick=(now:number)=>{
      if(ended||finished)return;
      try{
        const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
        elapsed+=advanceFlightPhysics(world,dt);
        contain(dt);
        // With an overhead orthographic camera, pure Z motion is hidden.
        // Apply the camera's shallow-pitch projection so the real altitude
        // is visibly separated from its ground contact shadow.
        const native=presentNativeFlight(host,flightGroup,scene,canvas!);
        const lift=native?3.2*radius/10.3:0;
        mesh.position.set(body.position.x,body.position.y,body.position.z+lift);
        mesh.quaternion.set(body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w);
        shadow.position.set(body.position.x,body.position.y,.18+lift);
        const altitude=Math.max(0,body.position.z-radius*.14);
        opt.onFrame?.(Math.round(elapsed*1000),{x:body.position.x,y:height-body.position.y,altitude,
          quaternion:[body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w]});
        shadow.scale.setScalar(1+Math.min(1.4,altitude/190));
        shadowMaterial.opacity=Math.max(.08,.5-altitude*.0019);
        if(!native)renderer.render(scene,camera);
        const grounded=body.position.z<radius*.75&&body.velocity.length()<13&&
          body.angularVelocity.length()<2.5;
        if(grounded){if(!settledAt)settledAt=elapsed;}else settledAt=0;
        if(body.sleepState===CANNON.Body.SLEEPING||
          (settledAt>0&&elapsed-settledAt>.42)||elapsed>6.5){complete();return;}
        frame=requestAnimationFrame(tick);
      }catch(error){cleanup();opt.onError?.(error);}
    };
    previous=performance.now()-initialFlightStep(releaseStarted,performance.now())*1000;
    tick(performance.now());return cleanup;
  }catch(error){cleanup();throw error;}
}
