import {useEffect,useRef,useState} from 'react';
import {materialPreviewColor,type TableMaterials} from '../lib/tableMaterials';
import type {GameState,TableObject} from '@seneternal/core';
import {BOARD_CENTER,TCG_MAT,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,tcgMatOrigin,tcgMatRegions,tcgDropZone} from '@seneternal/core';
import * as THREE from 'three';
import {choosePerspectiveOpponent,mapSeatPoint,perspectiveSeatPose} from '../lib/perspectiveLayout';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CSS3DObject,CSS3DRenderer} from 'three/addons/renderers/CSS3DRenderer.js';

export type CameraMode='flat'|'tcg'|'free';
type Props={mode:Exclude<CameraMode,'flat'>;state:GameState;seat:number;actorId:string;readonly:boolean;materials:TableMaterials;onMove:(id:string,x:number,y:number)=>void;onSelect:(id:string|null)=>void;onExit:()=>void;onDraw:()=>void;onCardAction:(id:string,action:'tap'|'flip')=>void};
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const coord=(x:number,y:number)=>new THREE.Vector3(x-BOARD_CENTER,0,y-BOARD_CENTER);
const angle=(o:TableObject)=>o.rotation*Math.PI/180;
type Visual={mesh:THREE.Mesh;face?:CSS3DObject;object:TableObject;depth:number};
/** Conservative presentation: hands and deck interiors never enter this
 * renderer; deck faces are always backs. The canonical 2D renderer remains
 * the authority for private hand, drawer and unusual zone presentation. */
function publicObjects(state:GameState,seat:number){
  const byId=new Map(state.objects.map(o=>[o.id,o]));
  const decks=new Map<number,TableObject>();
  for(const o of state.objects){
    if(o.zone==='DECK'){const key=o.matSeat??seat;const prior=decks.get(key);
      if(!prior||o.order<prior.order)decks.set(key,o);}
  }
  return state.objects.filter(o=>{
    if(o.zone==='HAND')return false;
    if(o.zone==='DECK'&&decks.get(o.matSeat??seat)?.id!==o.id)return false;
    let carrier=o.carrierId;const seen=new Set<string>();
    while(carrier){if(seen.has(carrier))return false;seen.add(carrier);
      const p=byId.get(carrier);if(!p||p.zone==='HAND'||p.zone==='DECK')return false;carrier=p.carrierId;}
    return Number.isFinite(o.x)&&Number.isFinite(o.y)&&Number.isFinite(o.rotation);
  }).sort((a,b)=>a.order-b.order);
}
function cardArt(o:TableObject){return o.zone!=='DECK'&&o.faceUp?o.faceUrl:o.backUrl;}
function faceElement(o:TableObject,width:number,height:number){
  const root=document.createElement('div');root.style.cssText='position:relative;box-sizing:border-box;overflow:hidden;border-radius:3px;pointer-events:none;user-select:none;background:#293c3a;color:#ead9a6;display:flex;align-items:center;justify-content:center;text-align:center;border:1px solid #d9c18b;';
  root.style.width=width+'px';root.style.height=height+'px';
  root.textContent=o.zone!=='DECK'&&o.faceUp?o.name:'Card back';
  const src=cardArt(o);
  if(src){const image=document.createElement('img');image.draggable=false;image.decoding='async';
    image.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;';
    image.addEventListener('error',()=>image.remove(),{once:true});image.src=src;root.append(image);}
  return root;
}
/** An isolated, demand-rendered perspective renderer. No game mutations
 * occur except the existing onMove command for an eligible TABLE card. */
export default function CameraTable3D(props:Props){
  const host=useRef<HTMLDivElement>(null),latest=useRef(props);latest.current=props;
  const api=useRef<{update:()=>void;mode:()=>void}|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const root=host.current;if(!root)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
    catch{setError('3D graphics are unavailable on this device.');return;}
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x171b1a);
    const cssScene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(42,1,1,20000);
    const canvas=renderer.domElement;canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    const css=new CSS3DRenderer();css.domElement.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;';
    root.append(canvas,css.domElement);
    const controls=new OrbitControls(camera,canvas);
    controls.enableDamping=false;controls.enablePan=true;controls.minDistance=110;controls.maxDistance=8500;
    controls.minPolarAngle=.015;controls.maxPolarAngle=Math.PI/2-.14;
    controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};
    controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE};
    const table=new THREE.Group(),objects=new THREE.Group();scene.add(table,objects);
    const visuals=new Map<string,Visual>(),materials=new Map<string,THREE.MeshBasicMaterial>();
    const geometries=new Map<string,THREE.BufferGeometry>();
    let frame=0,disposed=false,layoutKey='',lastSeat=-1,selectedId:string|null=null,renderCount=0;
    const material=(color:string|number)=>{const key=String(color);let m=materials.get(key);if(!m){m=new THREE.MeshBasicMaterial({color});materials.set(key,m);}return m;};
    const box=(w:number,h:number,d:number,color:string|number)=>{const key=w+':'+h+':'+d;let g=geometries.get(key);if(!g){g=new THREE.BoxGeometry(w,h,d);geometries.set(key,g);}return new THREE.Mesh(g,material(color));};
    const cylinder=(r:number,h:number,color:string|number,sides=12)=>{const key='c:'+r+':'+h+':'+sides;let g=geometries.get(key);if(!g){g=new THREE.CylinderGeometry(r,r,h,sides);geometries.set(key,g);}return new THREE.Mesh(g,material(color));};
    const invalidate=()=>{if(disposed||frame||document.hidden)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed)return;renderer.render(scene,camera);css.render(cssScene,camera);root.dataset.cameraFrames=String(++renderCount);});};
    controls.addEventListener('change',invalidate);
    const resize=()=>{const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);renderer.setSize(w,h,false);css.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();};
    const observer=new ResizeObserver(resize);observer.observe(root);resize();
    const displayPoint=(x:number,y:number,seat:number)=>{const p=latest.current;if(p.mode==='free')return coord(x,y);const point=mapSeatPoint({x,y},tcgMatOrigin(seat),perspectiveSeatPose(seat,p.seat,TCG_MAT_HEIGHT));return new THREE.Vector3(point.x,0,point.y);};
    const displayAngle=(rotation:number,seat:number)=>latest.current.mode==='free'?rotation:rotation+perspectiveSeatPose(seat,latest.current.seat,TCG_MAT_HEIGHT).angle-tcgMatOrigin(seat).angle;
    const canonicalPoint=(x:number,z:number,seat:number)=>latest.current.mode==='free'?{x:x+BOARD_CENTER,y:z+BOARD_CENTER}:mapSeatPoint({x,y:z},perspectiveSeatPose(seat,latest.current.seat,TCG_MAT_HEIGHT),tcgMatOrigin(seat));
    const resetMode=()=>{
      const p=latest.current;const origin=tcgMatOrigin(p.seat);const target=new THREE.Vector3();
      const outward=p.mode==='tcg'?new THREE.Vector3(0,0,1):coord(origin.x,origin.y).normalize();
      const distance=p.mode==='tcg'?Math.max(1250,Math.max((TCG_MAT_WIDTH+80)/camera.aspect,TCG_MAT_HEIGHT*2+90)*1.65):Math.min(8500,Math.max(4800,5000/camera.aspect));
      const tilt=p.mode==='tcg'?Math.PI/6:Math.PI/4;
      controls.target.copy(target);
      camera.position.copy(target).addScaledVector(outward,Math.sin(tilt)*distance);camera.position.y=distance*Math.cos(tilt);
      controls.enableRotate=p.mode==='free';controls.update();lastSeat=p.seat;invalidate();
    };
    const update=()=>{
      const p=latest.current;
      const occupied=p.state.objects.flatMap(o=>o.matSeat===undefined?[]:[o.matSeat]);
      const opponent=choosePerspectiveOpponent(p.seat,p.state.players.map(a=>a.seat),occupied);
      const seats=p.mode==='tcg'?[p.seat,opponent]:Array.from({length:12},(_,i)=>i);
      const key=p.mode+':'+p.seat+':'+p.state.kind+':'+seats.join(',')+':'+(p.state.centerMerges??[]).join(',')+':'+Object.values(p.materials).join(',');
      if(key!==layoutKey){
        layoutKey=key;table.clear();scene.background=new THREE.Color(materialPreviewColor(p.materials.floor));
        const rimColor=materialPreviewColor(p.materials.rim),feltColor=materialPreviewColor(p.materials.table);
        const base=p.mode==='tcg'?box(TCG_MAT_WIDTH+110,54,2*TCG_MAT_HEIGHT+126,rimColor):cylinder(1790,54,rimColor,12);base.position.y=-31;table.add(base);
        const felt=p.mode==='tcg'?box(TCG_MAT_WIDTH+82,8,2*TCG_MAT_HEIGHT+100,feltColor):cylinder(1708,8,feltColor,12);felt.position.y=-4;table.add(felt);
        for(const seat of seats){
          const origin=tcgMatOrigin(seat);
          const mat=box(TCG_MAT_WIDTH+10,3,TCG_MAT_HEIGHT+10,0x122a25);mat.position.copy(displayPoint(origin.x,origin.y,seat));mat.position.y=1.5;mat.rotation.y=-displayAngle(origin.angle,seat);table.add(mat);
          for(const cell of tcgMatRegions(seat,p.state.centerMerges??[])){
            const tile=box(cell.width-2,1,cell.height-2,cell.column===1?0x315b4b:0x514b3a);
            tile.position.copy(displayPoint(cell.x,cell.y,seat));tile.position.y=3.5;tile.rotation.y=-displayAngle(cell.angle,seat);table.add(tile);
          }
        }
      }
      const visible=publicObjects(p.state,p.seat).filter(o=>p.mode==='free'||seats.includes(o.matSeat??p.seat));
      const ids=new Set(visible.map(o=>o.id));
      for(const [id,v] of visuals){if(!ids.has(id)){objects.remove(v.mesh);if(v.face){cssScene.remove(v.face);v.face.element.remove();}visuals.delete(id);}}
      const pileLevels=new Map<string,number>();
      for(const o of visible){
        const isCard=o.kind==='card'||o.kind==='deck',scale=clamp(o.scale??1,.1,5);
        const width=TCG_MAT.cardWidth*scale,height=TCG_MAT.cardHeight*scale;
        const key=o.zone+':'+Math.round(o.x)+':'+Math.round(o.y);
        const level=pileLevels.get(key)??0;pileLevels.set(key,level+1);
        const count=o.zone==='DECK'?p.state.objects.filter(a=>a.zone==='DECK'&&(a.matSeat??p.seat)===(o.matSeat??p.seat)).length:1;
        const depth=isCard?clamp(count*.42,.7,24):o.kind==='die'?24:6;
        const signature=[o.kind,width,height,depth,cardArt(o),o.zone,o.faceUp,o.zone==='DECK'||!o.faceUp?'':o.name,o.color].join('|');
        let v=visuals.get(o.id);
        if(!v||v.mesh.userData.signature!==signature){
          if(v){objects.remove(v.mesh);if(v.face){cssScene.remove(v.face);v.face.element.remove();}}
          const mesh=isCard?box(width,depth,height,0xd8cfb5):o.kind==='die'?box(24*scale,depth,24*scale,o.color||'#e0d4b9'):cylinder(16*scale,depth,o.color||'#c6a66b',16);
          mesh.userData={id:o.id,signature};objects.add(mesh);
          const face=isCard?new CSS3DObject(faceElement(o,width,height)):undefined;
          if(face){face.element.style.pointerEvents='none';cssScene.add(face);}
          v={mesh,face,object:o,depth};visuals.set(o.id,v);
        }
        v.object=o;const ownerSeat=o.matSeat??p.seat;const orientation=displayAngle(angle(o),ownerSeat);v.mesh.position.copy(displayPoint(o.x,o.y,ownerSeat));v.mesh.position.y=4+depth/2+level*(depth+.2);v.mesh.rotation.y=-orientation;
        if(v.face){v.face.position.copy(v.mesh.position);v.face.position.y+=depth/2+.3;v.face.rotation.set(-Math.PI/2,-orientation,0,'YXZ');}
      }
      if(lastSeat!==p.seat)resetMode();invalidate();
    };
    const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-4);
    const pointer=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();camera.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);};
    let drag:{id:string;pointer:number;origin:THREE.Vector3;offset:THREE.Vector3;startX:number;startY:number;destination?:THREE.Vector3}|null=null;
    const eligible=(o:TableObject)=>!latest.current.readonly&&o.kind==='card'&&o.zone==='TABLE'&&!o.locked&&!o.carrierId&&(o.matSeat??latest.current.seat)===latest.current.seat&&(!o.owner||o.owner===latest.current.actorId||o.owner==='local');
    const down=(e:PointerEvent)=>{
      if(e.button!==0||e.pointerType==='touch'||drag)return;
      pointer(e);camera.updateMatrixWorld();scene.updateMatrixWorld(true);const hit=ray.intersectObjects(objects.children,false)[0];const v=hit?visuals.get(String(hit.object.userData.id)):undefined;
      if(!v||!eligible(v.object)){selectedId=null;latest.current.onSelect(null);return;}
      const ground=ray.ray.intersectPlane(plane,new THREE.Vector3());if(!ground)return;
      e.stopImmediatePropagation();e.preventDefault();controls.enabled=false;
      drag={id:v.object.id,pointer:e.pointerId,origin:v.mesh.position.clone(),offset:v.mesh.position.clone().sub(ground),startX:e.clientX,startY:e.clientY};
      canvas.setPointerCapture(e.pointerId);selectedId=v.object.id;latest.current.onSelect(v.object.id);
    };
    const move=(e:PointerEvent)=>{
      if(!drag||e.pointerId!==drag.pointer)return;e.stopImmediatePropagation();e.preventDefault();
      pointer(e);const ground=ray.ray.intersectPlane(plane,new THREE.Vector3());const v=visuals.get(drag.id);if(!ground||!v)return;
      const dest=ground.add(drag.offset);dest.y=drag.origin.y;drag.destination=dest;
      v.mesh.position.copy(dest);if(v.face){v.face.position.copy(dest);v.face.position.y+=v.depth/2+.3;}invalidate();
    };
    const finish=(e:PointerEvent,commit:boolean)=>{
      if(!drag||e.pointerId!==drag.pointer)return;e.stopImmediatePropagation();
      const active=drag;drag=null;controls.enabled=true;
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      const v=visuals.get(active.id),d=active.destination,p=latest.current;
      if(commit&&v&&eligible(v.object)&&d&&Math.hypot(e.clientX-active.startX,e.clientY-active.startY)>3){
        const {x,y}=canonicalPoint(d.x,d.z,p.seat);
        // Only unambiguous public TABLE drops are supported in this first
        // adapter. Other pockets and stack gestures stay in the 2D renderer.
        if(tcgDropZone(x,y,p.seat)?.zone==='TABLE')p.onMove(active.id,x,y);
      }
      update();
    };
    const up=(e:PointerEvent)=>finish(e,true),cancel=(e:PointerEvent)=>finish(e,false);
    canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointermove',move,true);canvas.addEventListener('pointerup',up,true);canvas.addEventListener('pointercancel',cancel,true);canvas.addEventListener('lostpointercapture',cancel,true);
    const visibility=()=>{if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else invalidate();};
    const keydown=(e:KeyboardEvent)=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;const key=e.key.toLowerCase();const p=latest.current;if(key==='0'){e.preventDefault();resetMode();return;}if(p.readonly||drag)return;if(key==='d'){e.preventDefault();p.onDraw();}else if(selectedId&&(key==='f'||key==='t')){const v=visuals.get(selectedId);if(v&&eligible(v.object)){e.preventDefault();p.onCardAction(selectedId,key==='f'?'flip':'tap');}}};
    window.addEventListener('keydown',keydown);
    const lost=(e:Event)=>{e.preventDefault();setError('3D graphics context lost. Return to overhead view.');};
    canvas.addEventListener('webglcontextlost',lost);document.addEventListener('visibilitychange',visibility);
    api.current={update,mode:()=>{update();resetMode();}};update();resetMode();
    return()=>{disposed=true;api.current=null;observer.disconnect();if(frame)cancelAnimationFrame(frame);
      window.removeEventListener('keydown',keydown);document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointermove',move,true);canvas.removeEventListener('pointerup',up,true);canvas.removeEventListener('pointercancel',cancel,true);canvas.removeEventListener('lostpointercapture',cancel,true);
      controls.dispose();for(const v of visuals.values())v.face?.element.remove();for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();renderer.dispose();canvas.remove();css.domElement.remove();};
  },[]);
  useEffect(()=>{api.current?.update();},[props.state,props.seat,props.actorId,props.readonly,props.materials]);
  useEffect(()=>{api.current?.mode();},[props.mode]);
  return <div ref={host} className="seneternal-perspective-stage" data-camera-mode={props.mode} aria-label={props.mode==='tcg'?'Angled tabletop camera':'Free orbit tabletop camera'} style={{position:'absolute',inset:0,zIndex:140,overflow:'hidden',background:'#171b1a',touchAction:'none'}} onPointerDown={e=>e.stopPropagation()} onContextMenu={e=>e.preventDefault()} onWheel={e=>e.stopPropagation()}>
    <div style={{position:'absolute',top:12,left:'50%',transform:'translateX(-50%)',zIndex:2,maxWidth:'85%',padding:'5px 10px',background:'#19201de8',border:'1px solid #b49762',borderRadius:6,color:'#f0d7a0',fontSize:12,textAlign:'center',pointerEvents:'none'}}>
      {props.mode==='tcg'?'Angled · drag empty space to pan · scroll to zoom':'Free camera · right-drag to orbit · drag empty space to pan · scroll / pinch to zoom'} · 0 resets camera · Esc returns overhead
    </div>
    {error&&<div role="alert" style={{position:'absolute',inset:0,zIndex:3,display:'grid',placeContent:'center',gap:12,textAlign:'center',background:'#19201d',color:'#f0d7a0'}}><span>{error}</span><button type="button" onClick={props.onExit}>Return to overhead</button></div>}
  </div>;
}
