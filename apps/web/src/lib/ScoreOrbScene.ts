import * as THREE from 'three';
import type {Application} from 'pixi.js';

export type ScoreOrbEntry={seat:number;value:number;x:number;y:number;scale:number;angle:number};
type Source={app:Application;read:()=>ScoreOrbEntry[]};
const sources=new WeakMap<HTMLElement,Source>();
export function setScoreOrbSource(host:HTMLElement,source:Source|null){if(source)sources.set(host,source);else sources.delete(host);}
export const SCORE_ORB_RADIUS=34;
export const SCORE_ORB_CENTER_Z=74;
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
 const sphere=new THREE.SphereGeometry(SCORE_ORB_RADIUS,48,32);
 const glass=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.FrontSide,
  uniforms:{},
  vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 vN;varying vec3 vV;void main(){vec3 n=normalize(vN);float f=pow(1.0-clamp(dot(n,normalize(vV)),0.0,1.0),2.5);float h=pow(max(0.0,dot(n,normalize(vec3(-.55,.65,1.0)))),24.0);float h2=pow(max(0.0,dot(n,normalize(vec3(.8,-.25,1.0)))),48.0);vec3 c=mix(vec3(.035,.52,.18),vec3(.68,1.0,.77),clamp(.72*f+.65*h+.5*h2,0.0,1.0));gl_FragColor=vec4(c,clamp(.22+.48*f+.28*h+.12*h2,0.0,.86));}`
 });
 const records=new Map<number,{root:THREE.Group;number:THREE.Sprite;canvas:HTMLCanvasElement;map:THREE.CanvasTexture;value:number|null}>();
 const mesh=(geometry:THREE.BufferGeometry,material:THREE.Material,parent:THREE.Group,z:number)=>{const m=new THREE.Mesh(geometry,material);m.position.z=z;parent.add(m);return m;};
 const make=(seat:number)=>{
  const root=new THREE.Group();root.name='P'+String(seat+1).padStart(2,'0')+' wooden score globe';
  mesh(foot,darkWood,root,2.5);mesh(step,wood,root,7);mesh(woodGeometry,wood,root,9);
  mesh(collar,brass,root,43);mesh(ring,brass,root,47);
  const shell=mesh(sphere,glass,root,SCORE_ORB_CENTER_Z);shell.renderOrder=22;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const number=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:true,toneMapped:false}));
  // Camera-facing lettering is inside the actual sphere, not a DOM overlay.
  number.position.z=SCORE_ORB_CENTER_Z;number.scale.set(64,64,1);number.renderOrder=23;root.add(number);group.add(root);
  const record:{root:THREE.Group;number:THREE.Sprite;canvas:HTMLCanvasElement;map:THREE.CanvasTexture;value:number|null}={root,number,canvas,map,value:null};records.set(seat,record);return record;
 };
 const paint=(r:ReturnType<typeof make>,value:number)=>{
  if(r.value===value)return;r.value=value;
  const ctx=r.canvas.getContext('2d')!;ctx.clearRect(0,0,256,256);
  const glow=ctx.createRadialGradient(128,128,10,128,128,117);glow.addColorStop(0,'#053b1bf5');glow.addColorStop(.63,'#064724d9');glow.addColorStop(.87,'#073a1d78');glow.addColorStop(1,'#153f3000');ctx.fillStyle=glow;ctx.fillRect(0,0,256,256);
  const text=String(value);ctx.textAlign='center';ctx.textBaseline='middle';
  // Fill the internal display, rather than leaving a large transparent
  // margin around the digits. Measure real glyph widths for long scores.
  let fontSize=208;ctx.font='800 '+fontSize+'px system-ui,sans-serif';
  const width=ctx.measureText(text).width;if(width>218){fontSize=Math.floor(fontSize*218/width);ctx.font='800 '+fontSize+'px system-ui,sans-serif';}
  ctx.lineJoin='round';ctx.lineWidth=Math.max(4,fontSize*.065);ctx.strokeStyle='#032312';ctx.strokeText(text,128,128);
  ctx.fillStyle='#f5fff7';ctx.fillText(text,128,128);r.map.needsUpdate=true;
 };
 const remove=(seat:number)=>{const r=records.get(seat);if(!r)return;r.root.removeFromParent();r.map.dispose();r.number.material.dispose();records.delete(seat);};
 const sync=(w:number,h:number)=>{
  const source=sources.get(host),entries=source?.read()??[];
  const sx=w/Math.max(1,source?.app.screen.width??w),sy=h/Math.max(1,source?.app.screen.height??h);
  const active=new Set<number>();
  for(const a of entries){if(!Number.isFinite(a.x+a.y+a.scale+a.angle)||a.scale<=0)continue;active.add(a.seat);
   const r=records.get(a.seat)??make(a.seat);paint(r,a.value);r.root.position.set(a.x*sx,h-a.y*sy,2*a.scale*Math.sqrt(sx*sy));r.root.rotation.z=-a.angle;r.root.scale.setScalar(a.scale*Math.sqrt(sx*sy));}
  for(const seat of records.keys())if(!active.has(seat))remove(seat);
  host.dataset.scoreOrbCount=String(records.size);
  return JSON.stringify(entries);
 };
 return {sync,destroy:()=>{for(const s of records.keys())remove(s);group.removeFromParent();for(const g of [woodGeometry,foot,step,collar,ring,sphere])g.dispose();for(const m of [wood,darkWood,brass,glass])m.dispose();grainMap.dispose();delete host.dataset.scoreOrbCount;}};
}
