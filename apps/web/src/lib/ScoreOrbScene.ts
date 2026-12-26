import * as THREE from 'three';
import type {Application} from 'pixi.js';
import {SCORE_CONTROL_SURFACES} from './ScoreOrbControls';
import {clearScoreOcclusionFrame,setScoreOcclusionFrame,polygonBounds,polygonHull,type ScorePolygon} from './scoreCardOcclusion';

export type ScoreOrbEntry={seat:number;value:number;unit?:number;x:number;y:number;scale:number;angle:number;turn?:'idle'|'active'|'pending'};
type Source={app:Application;read:()=>ScoreOrbEntry[]};
const TURN_COLOR_KEY='seneternal.turn-orb-colors.v3';
const defaults={first:'#34ce53',second:'#ffd05b',inactive:'#e83030',pulse:false};
const validColor=(value:unknown):value is string=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
let colors={...defaults};
try{const stored=JSON.parse(localStorage.getItem(TURN_COLOR_KEY)||'null');if(validColor(stored?.first)&&validColor(stored?.second)&&validColor(stored?.inactive))colors={first:stored.first,second:stored.second,inactive:stored.inactive,pulse:stored.pulse===true};}catch{}
export function readTurnOrbColors(){return {...colors};}
export function writeTurnOrbColors(value:typeof defaults){if(!validColor(value.first)||!validColor(value.second)||!validColor(value.inactive))return;colors={...value,pulse:value.pulse===true};try{localStorage.setItem(TURN_COLOR_KEY,JSON.stringify(colors));}catch{}}
const sources=new WeakMap<HTMLElement,Source>();
type ScoreControlQuad={x:number;y:number}[];
type ScoreControlFrame=Record<string,ScoreControlQuad>;
const controlFrames=new WeakMap<HTMLElement,Map<number,ScoreControlFrame>>();
export const readScoreControlFrame=(host:HTMLElement,seat:number)=>controlFrames.get(host)?.get(seat);

export function setScoreOrbSource(host:HTMLElement,source:Source|null){if(source)sources.set(host,source);else sources.delete(host);}
import {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z,SCORE_ORB_MIN_RADIUS_PX} from './scoreOrbDimensions';
export {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z} from './scoreOrbDimensions';
const ORB_SEAT_Z=SCORE_ORB_CENTER_Z-SCORE_ORB_RADIUS;

export function createScoreOrbScene(host:HTMLElement,scene:THREE.Scene){
 const group=new THREE.Group();group.name='Physical player score globes';scene.add(group);
 // A sculpted mantel-clock profile, extruded into real timber furniture.
 const profile=new THREE.Shape();
 profile.moveTo(-65,0);profile.lineTo(-65,13);
 profile.bezierCurveTo(-37,15,-32,37,-20,41);
 profile.quadraticCurveTo(0,32,20,41);
 profile.bezierCurveTo(32,37,37,15,65,13);
 profile.lineTo(65,0);profile.closePath();
 const woodGeometry=new THREE.ExtrudeGeometry(profile,{depth:34,bevelEnabled:true,bevelThickness:2,bevelSize:2,bevelSegments:3,curveSegments:16});
 woodGeometry.translate(0,0,-17);woodGeometry.rotateX(Math.PI/2);
 const grain=document.createElement('canvas');grain.width=256;grain.height=128;
 const g=grain.getContext('2d')!;
 const bg=g.createLinearGradient(0,0,0,128);bg.addColorStop(0,'#7a482a');bg.addColorStop(.4,'#a0693b');bg.addColorStop(1,'#422619');g.fillStyle=bg;g.fillRect(0,0,256,128);
 for(let i=0;i<110;i++){g.strokeStyle=i%3===0?'#351b1525':'#d49a5b20';g.lineWidth=.4+(i%4)*.25;g.beginPath();for(let x=0;x<=256;x+=8){const y=i*1.3+Math.sin(x*.027+i*.31)*2.3+Math.sin(x*.081+i)*.7;if(x===0)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();}
 const grainMap=new THREE.CanvasTexture(grain);grainMap.colorSpace=THREE.SRGBColorSpace;grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;grainMap.repeat.set(.012,.022);
 const wood=new THREE.MeshStandardMaterial({color:0xffffff,map:grainMap,roughness:.38,metalness:.04});
 const darkWood=new THREE.MeshStandardMaterial({color:0x58331e,roughness:.32});
 const brass=new THREE.MeshStandardMaterial({color:0xd1a658,metalness:.65,roughness:.27});
 const foot=new THREE.BoxGeometry(142,46,5),step=new THREE.BoxGeometry(136,41,4),collar=new THREE.CylinderGeometry(24,28,8,40);collar.rotateX(Math.PI/2);
 const ring=new THREE.TorusGeometry(24,1.6,8,48);
 const plateGeometries=SCORE_CONTROL_SURFACES.map(tab=>new THREE.BoxGeometry(tab.w,1.5,tab.h));
 const labelGeometries=SCORE_CONTROL_SURFACES.map(tab=>new THREE.PlaneGeometry(tab.w*.91,tab.h*.86));
 const plateMaterial=new THREE.MeshStandardMaterial({color:0xc99b53,metalness:.6,roughness:.33});
 const sphere=new THREE.SphereGeometry(SCORE_ORB_RADIUS,48,32);
 // Real sphere geometry, with a local axial projection for the glass.
 // A conventional off-axis perspective projection stretches a sphere's
 // silhouette into an ellipse. Keep its actual 3D center, world radius,
 // orientation and distance, but project the sphere's cross-section at
 // the center depth so its pixel silhouette remains a true circle.
 const glass=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,side:THREE.FrontSide,
  uniforms:{scoreMap:{value:null},viewportAspect:{value:1},turnGlow:{value:0},turnDim:{value:1},turnTint:{value:new THREE.Color(defaults.first)}},
  vertexShader:`
   uniform float viewportAspect;
   varying vec3 glassNormal;
   void main(){
    vec4 center=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
    vec3 offset=mat3(modelViewMatrix)*position;
    vec4 clip=projectionMatrix*center;
    float focal=projectionMatrix[1][1];
    clip.xy+=vec2(offset.x*focal/viewportAspect,offset.y*focal);
    gl_Position=clip;
    glassNormal=normalize(normalMatrix*normal);
   }`,
  fragmentShader:`
   uniform sampler2D scoreMap;
   uniform float turnGlow;
   uniform float turnDim;
   uniform vec3 turnTint;
   varying vec3 glassNormal;
   void main(){
    vec3 n=normalize(glassNormal);
    float front=clamp(n.z,0.0,1.0);
    float rim=pow(1.0-front,2.5);
    // Sample the lettering at the equatorial plane, behind the curved
    // front surface. Refraction is strongest toward the glass perimeter.
    vec2 uv=vec2(.5)+n.xy*(.69+.055*(1.0-front));
    vec4 ink=texture2D(scoreMap,clamp(uv,0.0,1.0));
    float inside=step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0);
    float lettering=ink.a*inside*smoothstep(.12,.40,front);
    vec3 emerald=mix(vec3(.015,.19,.055),vec3(.055,.48,.17),front);
    emerald=mix(emerald,turnTint*(.50+front*.52),turnGlow*.9);
    float internalGlow=pow(front,3.0);
    emerald+=vec3(.015,.10,.035)*internalGlow;
    // The number is lit within the globe, not painted over its surface.
    vec3 inner=mix(emerald,ink.rgb*vec3(.87,1.0,.90),lettering*.97);
    // Glass tint, rim and both reflections are composited AFTER the ink.
    float key=pow(max(0.0,dot(n,normalize(vec3(-.53,.63,.84)))),32.0);
    float fill=pow(max(0.0,dot(n,normalize(vec3(.74,-.32,.62)))),55.0);
    float glint=pow(max(0.0,dot(n,normalize(vec3(-.48,.57,.76)))),110.0);
    vec3 color=mix(inner,mix(vec3(.60,.94,.73),turnTint,turnGlow),rim*.43);
    color+=turnGlow*turnTint*.20*(1.0-lettering);
    color=mix(color,vec3(.89,1.0,.94),clamp(key*.38+fill*.19+glint*.30,0.0,.78));
    float alpha=clamp(.68+.22*rim+.10*key+lettering*.26,0.0,.99);
    gl_FragColor=vec4(color*mix(turnDim,1.0,lettering),alpha);
   }`
 });
 type PlateLabel={canvas:HTMLCanvasElement;map:THREE.CanvasTexture;material:THREE.MeshBasicMaterial};
 type RecordEntry={labels:Map<string,PlateLabel>;unit:number|null;root:THREE.Group;orb:THREE.Group;shell:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;canvas:HTMLCanvasElement;map:THREE.CanvasTexture;value:number|null};
 const records=new Map<number,RecordEntry>();
 const mesh=(geometry:THREE.BufferGeometry,material:THREE.Material,parent:THREE.Group,z:number)=>{const m=new THREE.Mesh(geometry,material);m.position.z=z;parent.add(m);return m;};
 const make=(seat:number)=>{
  const root=new THREE.Group();root.name='P'+String(seat+1).padStart(2,'0')+' wooden score globe';
  mesh(foot,darkWood,root,2.5);mesh(step,wood,root,7);mesh(woodGeometry,wood,root,9);
  mesh(collar,brass,root,43);mesh(ring,brass,root,47);
  const labels=new Map<string,PlateLabel>();
  SCORE_CONTROL_SURFACES.forEach((tab,i)=>{
   const plate=mesh(plateGeometries[i],plateMaterial,root,tab.z);
   plate.position.set(tab.x,-tab.y+.5,tab.z);
   plate.name='Score counter '+tab.key+' brass plate';
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
   const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
   const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   const label=mesh(labelGeometries[i],material,root,tab.z);
   label.position.set(tab.x,-tab.y-.4,tab.z);label.rotation.x=Math.PI/2;
   label.name='Score counter '+tab.key+' engraved label';labels.set(tab.key,{canvas,map,material});
  });
  const orb=new THREE.Group();orb.position.z=ORB_SEAT_Z;root.add(orb);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=glass.clone();material.uniforms.scoreMap.value=map;
  const shell=new THREE.Mesh(sphere,material);shell.position.z=SCORE_ORB_RADIUS;
  shell.name='Spherical glass with internal score';shell.renderOrder=100; shell.frustumCulled=false;orb.add(shell);
  // A score counter is an intentional foreground tabletop control.
  // Native card textures must not paint over the plinth or brass buttons.
  // Preserve each material's original lighting and shape.
  for(const child of root.children)if(child instanceof THREE.Mesh){
   (child.material as THREE.Material).transparent=true;
   (child.material as THREE.Material).depthTest=false;
   (child.material as THREE.Material).depthWrite=false;
   child.renderOrder=100000;
  }
  group.add(root);
  const record:RecordEntry={root,orb,shell,canvas,map,value:null,labels,unit:null};records.set(seat,record);return record;
 };
 const paint=(r:ReturnType<typeof make>,value:number)=>{
  if(r.value===value)return;r.value=value;
  const ctx=r.canvas.getContext('2d')!;ctx.clearRect(0,0,256,256);
  // The glass itself supplies the circular background; never paint a flat disc over the sphere.
  const text=String(value);ctx.textAlign='center';ctx.textBaseline='middle';
  // Fill the internal display, rather than leaving a large transparent
  // margin around the digits. Measure real glyph widths for long scores.
  let fontSize=205;ctx.font='800 '+fontSize+'px system-ui,sans-serif';
  const width=ctx.measureText(text).width;if(width>208){fontSize=Math.floor(fontSize*208/width);ctx.font='800 '+fontSize+'px system-ui,sans-serif';}
  ctx.lineJoin='round';ctx.lineWidth=Math.max(4,fontSize*.065);ctx.strokeStyle='#032312';ctx.strokeText(text,128,128);
  ctx.fillStyle='#f5fff7';ctx.fillText(text,128,128);r.map.needsUpdate=true;
 };
 const paintLabels=(r:RecordEntry,unit:number)=>{
  if(r.unit===unit)return;r.unit=unit;
  for(const [key,label] of r.labels){const ctx=label.canvas.getContext('2d')!;ctx.clearRect(0,0,256,128);
   ctx.strokeStyle='#f4d79a';ctx.fillStyle='#211406';ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';
   if(key==='unit'){ctx.beginPath();ctx.roundRect(7,8,242,112,10);ctx.stroke();}
   const value=key==='minus'?'−':key==='plus'?'+':key==='reset'?'↺':unit?String(unit):'';
   if(value){ctx.textAlign='center';ctx.textBaseline='middle';let size=key==='unit'?95:112;ctx.font='800 '+size+'px system-ui,sans-serif';const width=ctx.measureText(value).width;if(width>222){size=Math.floor(size*222/width);ctx.font='800 '+size+'px system-ui,sans-serif';}ctx.strokeText(value,128,64);ctx.fillText(value,128,64);}
   label.map.needsUpdate=true;
  }
 };
 const remove=(seat:number)=>{const r=records.get(seat);if(!r)return;r.root.removeFromParent();r.map.dispose();r.shell.material.dispose();for(const label of r.labels.values()){label.map.dispose();label.material.dispose();}records.delete(seat);};
 let viewportAspect=1;
 const sync=(w:number,h:number)=>{
  viewportAspect=Math.max(.01,w/Math.max(1,h));
  const source=sources.get(host),entries=source?.read()??[];
  const sx=w/Math.max(1,source?.app.screen.width??w),sy=h/Math.max(1,source?.app.screen.height??h);
  const active=new Set<number>();
  const tick=Math.floor(performance.now()/50),blink=Math.floor(tick/11)%2;
  let blinking=false,pulsing=false;
  for(const a of entries){if(!Number.isFinite(a.x+a.y+a.scale+a.angle)||a.scale<=0)continue;active.add(a.seat);
   const r=records.get(a.seat)??make(a.seat);paint(r,a.value);
   if(a.turn==='pending')blinking=true;
   if(a.turn==='active'&&colors.pulse)pulsing=true;
   r.shell.material.uniforms.turnGlow.value=a.turn==='active'&&colors.pulse?.8+.2*Math.sin(tick*Math.PI/16):1;
   r.shell.material.uniforms.turnTint.value.set(a.turn==='active'?colors.first:a.turn==='pending'?colors.second:colors.inactive);
   r.shell.material.uniforms.turnDim.value=a.turn==='pending'&&!blink?.32:1;
   paintLabels(r,a.unit??1);r.root.position.set(a.x*sx,h-a.y*sy,2*a.scale*Math.sqrt(sx*sy));r.root.rotation.z=-a.angle;r.root.scale.setScalar(a.scale*Math.sqrt(sx*sy));}
  for(const seat of records.keys())if(!active.has(seat))remove(seat);
  host.dataset.scoreOrbCount=String(records.size);
  return JSON.stringify([entries,colors,blinking?blink:0,pulsing?tick:0]);
 };
 const viewPoint=new THREE.Vector3();
 const orient=(camera:THREE.Camera,height:number)=>{
  camera.updateMatrixWorld(true);
  const ortho=camera instanceof THREE.OrthographicCamera;

  const ranked:{record:RecordEntry;depth:number}[]=[];
  for(const r of records.values()){
   // Keep the base fixed to the mat. Increase only the uniformly scaled
   // sphere, from its seat, when distance would make its score unreadable.
   viewPoint.copy(r.root.position);viewPoint.z+=SCORE_ORB_CENTER_Z*r.root.scale.z;
   viewPoint.applyMatrix4(camera.matrixWorldInverse);
   const depth=-viewPoint.z;
   r.root.visible=ortho||depth>0;
   if(!r.root.visible)continue;
   const pxPerUnit=Math.abs(camera.projectionMatrix.elements[5])*height*.5/(ortho?1:Math.max(1,depth));
   const naturalRadius=SCORE_ORB_RADIUS*r.root.scale.z*pxPerUnit;
   // Uniform local XYZ scaling preserves the actual sphere at every distance.
   const magnification=Math.max(1,Math.min(12,SCORE_ORB_MIN_RADIUS_PX/Math.max(.01,naturalRadius)));
   r.orb.scale.setScalar(magnification);
   r.shell.material.uniforms.viewportAspect.value=viewportAspect;
   ranked.push({record:r,depth});
  }
  // Scores are intentionally legible over distant table assets. Sort the
  // complete globes back-to-front rather than grouping shells and numbers.
  ranked.sort((a,b)=>b.depth-a.depth).forEach(({record},i)=>{
   for(let j=0;j<record.root.children.length;j++){const child=record.root.children[j];if(child instanceof THREE.Mesh)child.renderOrder=100000+i*32+j;}
   record.shell.renderOrder=150000+i;
  });
 };
 // Project actual physical plate corners from the SAME scene and
 // camera that just rendered. DOM hit targets no longer estimate a second
 // independently timed transform or switch between unrelated faces.
 let publishedGeometry='',publishedMask=false;
 const publishControls=(camera:THREE.Camera,w:number,h:number)=>{
  const maskNeeded=host.dataset.scoreMaskNeeded==='true';
  const geometryKey=[w,h,...camera.matrixWorldInverse.elements,...camera.projectionMatrix.elements,...[...records.values()].flatMap(r=>[r.root.visible,...r.root.position.toArray(),...r.root.rotation.toArray(),r.root.scale.x,r.orb.scale.x])].join(',');
  if(geometryKey===publishedGeometry&&publishedMask===maskNeeded)return;
  publishedGeometry=geometryKey;publishedMask=maskNeeded;
  if(maskNeeded){
   const polygons:ScorePolygon[]=[];
   for(const r of records.values()){if(!r.root.visible)continue;
    r.root.updateMatrixWorld(true);
    const center=r.shell.getWorldPosition(new THREE.Vector3()),view=center.clone().applyMatrix4(camera.matrixWorldInverse),screen=center.clone().project(camera);
    const radius=Math.abs(camera.projectionMatrix.elements[5])*h/2*SCORE_ORB_RADIUS*r.root.scale.z*r.orb.scale.z/(camera instanceof THREE.OrthographicCamera?1:Math.max(1,-view.z));
    if(Number.isFinite(radius)&&radius>0){
     const x=(screen.x+1)*w/2,y=(1-screen.y)*h/2,points=Array.from({length:48},(_,i)=>({x:x+radius*Math.cos(i*Math.PI/24),y:y+radius*Math.sin(i*Math.PI/24)}));
     polygons.push({points,bounds:polygonBounds(points)});
    }
    // Score furniture uses its actual projected mesh boxes. The convex
    // silhouettes cover the plinth and tabs, rather than masking a full
    // rectangular region around the score counter.
    for(const node of r.root.children){if(!(node instanceof THREE.Mesh)||!node.visible)continue;
     const geometry=node.geometry;if(!geometry.boundingBox)geometry.computeBoundingBox();
     if(!geometry.boundingBox)continue;
     const {min,max}=geometry.boundingBox,points:{x:number;y:number}[]=[];
     for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
      const p=new THREE.Vector3(x,y,z).applyMatrix4(node.matrixWorld).project(camera);
      points.push({x:(p.x+1)*w/2,y:(1-p.y)*h/2});
     }
     const hull=polygonHull(points);if(hull.length>=3)polygons.push({points:hull,bounds:polygonBounds(hull)});
    }
   }
   setScoreOcclusionFrame(host,polygons);
  }else clearScoreOcclusionFrame(host);

  const frames=new Map<number,ScoreControlFrame>();
  const screen=(r:RecordEntry,x:number,y:number,z:number)=>{const p=r.root.localToWorld(new THREE.Vector3(x,-y,z)).project(camera);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};};
  for(const [seat,r] of records){if(!r.root.visible)continue;
   const frame:ScoreControlFrame={};
   for(const tab of SCORE_CONTROL_SURFACES){
    frame[tab.key]=[screen(r,tab.x-tab.w/2,tab.y+.4,tab.z+tab.h/2),screen(r,tab.x+tab.w/2,tab.y+.4,tab.z+tab.h/2),screen(r,tab.x-tab.w/2,tab.y+.4,tab.z-tab.h/2)];
   }
   frames.set(seat,frame);
  }
  controlFrames.set(host,frames);host.dispatchEvent(new Event('seneternal-score-control-frame'));
 };
 return {sync,orient,publishControls,destroy:()=>{controlFrames.delete(host);clearScoreOcclusionFrame(host);for(const s of records.keys())remove(s);group.removeFromParent();for(const g of [woodGeometry,foot,step,collar,ring,sphere,...plateGeometries,...labelGeometries])g.dispose();for(const m of [wood,darkWood,brass,glass,plateMaterial])m.dispose();grainMap.dispose();delete host.dataset.scoreOrbCount;}};
}
