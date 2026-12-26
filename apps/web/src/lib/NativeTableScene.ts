import * as THREE from 'three';
import {Container,Rectangle,Sprite,type Application} from 'pixi.js';
import {getTableFloor,getTableSolid,type TableProjection,type FloorSource,type CameraPoint} from './tableCameraProjection';
import {buildNativeTableGeometry} from './tableSolidGeometry';
import {readNativeMat,rememberNativeMat} from './nativeMatCache';
import {drawerFaceCornerRadius} from './drawerBodyGeometry';
const proceduralMatKeys=new WeakMap<Container,string>();
export function setProceduralMatKey(node:Container,key:string){proceduralMatKeys.set(node,key);}
export function getProceduralMatKey(node:Container){return proceduralMatKeys.get(node);}

/** Each item is a distinct physical asset, not a region of a viewport
 * screenshot. Pixi supplies the exact artwork and authoritative transforms;
 * the perspective renderer owns all visual geometry and depth. */
export type NativeKind='mat'|'drawer'|'book'|'deckbox'|'card'|'coin'|'control'|'label'|'piece'|'effect'|'pull';
export type NativeAsset={key:string;revision:string;node:Container;kind:NativeKind;depth:number;base:number;layers?:number;order:number;priority?:number;cacheKey?:string;footprint?:Rectangle;art?:HTMLImageElement;clip?:Container};
type AssetSource={app:Application;assets:()=>NativeAsset[];expectedMats:number;battleFelt?:FloorSource|null};
const sources=new WeakMap<HTMLElement,AssetSource>();
const nativeHeights=new WeakMap<Container,number>();
export function getNativeAssetHeight(node:Container){return nativeHeights.get(node)??0;}
export function setNativeAssetSource(host:HTMLElement,source:AssetSource|null){if(source)sources.set(host,source);else sources.delete(host);}
/** On-demand scene evidence for browser qualification; no per-frame
 * telemetry or duplicate geometry. Read the actual rendered asset heights. */
export function inspectNativeAsset(host:HTMLElement,key:string){
 const source=sources.get(host),asset=source?.assets().find(a=>a.key===key);
 if(!source||!asset)return undefined;
 const p=asset.node.toGlobal({x:0,y:0}),u=asset.node.toGlobal({x:1,y:0}),v=asset.node.toGlobal({x:0,y:1});
 const box=source.app.canvas.getBoundingClientRect(),sx=box.width/source.app.screen.width,sy=box.height/source.app.screen.height;
 const scale=Math.sqrt(Math.hypot((u.x-p.x)*sx,(u.y-p.y)*sy)*Math.hypot((v.x-p.x)*sx,(v.y-p.y)*sy));
 return {x:p.x*sx,y:p.y*sy,base:asset.base*scale,top:getNativeAssetHeight(asset.node),scale};
}


type Surface={texture:FloorSource;origin:CameraPoint;right:CameraPoint;down:CameraPoint;tileWidth:number;tileHeight:number};
type MeshRecord={group:THREE.Group;face:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;side:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;art:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;revision:string;shape:string;frame:Rectangle;image?:HTMLImageElement;url:string;generation:number};
function texture(source:FloorSource,repeat=false){
 const map=new THREE.Texture(source);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 if(repeat)map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.needsUpdate=true;return map;
}
function geometry(positions:number[],uv:number[],colors?:number[]){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 if(colors)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();return g;
}
function localQuad(r:Rectangle,z:number){
 const {x,y,width:w,height:h}=r;
 return geometry([x,y,z,x+w,y,z,x+w,y+h,z,x,y,z,x+w,y+h,z,x,y+h,z],[0,1,1,1,1,0,0,1,1,0,0,0]);
}
function replaceGeometry(mesh:THREE.Mesh,g:THREE.BufferGeometry){mesh.geometry.dispose();mesh.geometry=g;}
function roundedOutline(r:Rectangle,kind:NativeKind,cornerRadius?:number){
 if(kind==='pull'){const {x,y,width:w,height:h}=r;return [[.03,.10],[.22,.10],[.49,.18],[.78,.22],[.89,.40],[.89,.60],[.78,.78],[.49,.82],[.22,.90],[.03,.90]].map(([u,v])=>({x:x+u*w,y:y+v*h}));}
 if(kind==='coin')return Array.from({length:48},(_,i)=>({x:r.x+r.width/2+Math.cos(i*Math.PI/24)*r.width/2,y:r.y+r.height/2+Math.sin(i*Math.PI/24)*r.height/2}));
 const radius=Math.min(r.width/2,r.height/2,cornerRadius??(kind==='card'?6:kind==='mat'?8:kind==='book'?4:kind==='deckbox'?7:5));
 const points:CameraPoint[]=[];
 for(let k=0;k<4;k++){
  const cx=k===0||k===3?r.x+r.width-radius:r.x+radius,cy=k<2?r.y+r.height-radius:r.y+radius;
  for(let j=0;j<=6;j++){const a=k*Math.PI/2+j*Math.PI/12;points.push({x:cx+Math.cos(a)*radius,y:cy+Math.sin(a)*radius});}
 }
 return points;
}
function physicalSides(r:Rectangle,kind:NativeKind,base:number,depth:number,layers=1,mirror=false,cornerRadius?:number){
 const pts=roundedOutline(r,kind,cornerRadius).map(p=>mirror?{x:r.x+r.width-(p.x-r.x),y:p.y}:p),p:number[]=[],uv:number[]=[],colors:number[]=[];
 let run=0;const lengths=pts.map((a,i)=>Math.hypot(pts[(i+1)%pts.length].x-a.x,pts[(i+1)%pts.length].y-a.y));
 const total=Math.max(1,lengths.reduce((a,b)=>a+b,0));
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],hi=base+depth;
  p.push(a.x,a.y,base,b.x,b.y,base,b.x,b.y,hi,a.x,a.y,base,b.x,b.y,hi,a.x,a.y,hi);
  const l=run/total,h=(run+lengths[i])/total;uv.push(l,0,h,0,h,layers,l,0,h,layers,l,layers);run+=lengths[i];
  const shade=.60+.35*Math.max(0,Math.cos(i*2*Math.PI/pts.length+.8));
  for(let j=0;j<6;j++)colors.push(shade,shade,shade);
 }
 // Close the actual bottom. The top remains the original textured face;
 // drawer floors and deck sides can no longer be seen through.
 if(depth>0){const cx=r.x+r.width/2,cy=r.y+r.height/2;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];p.push(cx,cy,base,b.x,b.y,base,a.x,a.y,base);uv.push(.5,.5,0,.5,1,.5);for(let j=0;j<3;j++)colors.push(.55,.55,.55);}}
 return geometry(p,uv,colors);
}
function sideColor(image:HTMLCanvasElement,kind:NativeKind){
 if(kind==='book')return new THREE.Color(0xc5ae86);
 if(kind==='card')return new THREE.Color(0xe2dac7);
 if(kind==='mat')return new THREE.Color(0x252c29);
 if(kind==='drawer'||kind==='pull'||kind==='label')return new THREE.Color(0x65482d);
 try{
  const p=image.getContext('2d')?.getImageData(Math.floor(image.width*.20),Math.floor(image.height*.32),1,1).data;
  if(p&&p[3]>0)return new THREE.Color().setRGB(p[0]/255,p[1]/255,p[2]/255,THREE.SRGBColorSpace);
 }catch{}
 return new THREE.Color(0x594b3b);
}
function shown(n:Container){for(let p:Container|null=n;p;p=p.parent)if(!p.visible||!p.renderable||p.destroyed||p.alpha<=0)return false;return true;}
function planes(mask:Container|undefined,h:number,sx:number,sy:number){
 if(!mask||mask.destroyed)return [];
 const b=mask.getLocalBounds().rectangle;
 const ps=[[b.x,b.y],[b.x+b.width,b.y],[b.x+b.width,b.y+b.height],[b.x,b.y+b.height]].map(([x,y])=>{const p=mask.toGlobal({x,y});return new THREE.Vector3(p.x*sx,h-p.y*sy,0);});
 const center=ps.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(.25);
 return ps.map((a,i)=>{const b=ps[(i+1)%4],normal=new THREE.Vector3(-(b.y-a.y),b.x-a.x,0).normalize();if(normal.dot(center.clone().sub(a))<0)normal.negate();return new THREE.Plane().setFromNormalAndCoplanarPoint(normal,a);});
}
function dispose(r:MeshRecord){
 r.generation++;if(r.image){delete r.image.dataset.nativeArt;delete r.image.dataset.nativeHeight;r.image.style.removeProperty('--native-art-height');}
 r.group.removeFromParent();
 for(const mesh of [r.face,r.side,r.art]){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}
}
function surfaceUV(surface:Surface,x:number,y:number){
 const dx=x-surface.origin.x,dy=y-surface.origin.y,det=surface.right.x*surface.down.y-surface.right.y*surface.down.x;
 return [(dx*surface.down.y-dy*surface.down.x)/det/surface.tileWidth,1-(surface.right.x*dy-surface.right.y*dx)/det/surface.tileHeight];
}
function polygonGeometry(points:readonly CameraPoint[],height:number,z:number,surface:Surface,outer=1,inner=0){
 const p:number[]=[],uv:number[]=[],center=points.reduce((a,b)=>({x:a.x+b.x/points.length,y:a.y+b.y/points.length}),{x:0,y:0});
 const at=(a:CameraPoint,k:number)=>({x:center.x+(a.x-center.x)*k,y:center.y+(a.y-center.y)*k});
 const add=(a:CameraPoint)=>{p.push(a.x,height-a.y,z);uv.push(...surfaceUV(surface,a.x,a.y));};
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  if(inner>0){for(const q of [at(a,outer),at(b,outer),at(b,inner),at(a,outer),at(b,inner),at(a,inner)])add(q);}
  else{add(center);add(at(a,outer));add(at(b,outer));}
 }
 return geometry(p,uv);
}
export function createNativeTableScene(host:HTMLElement,scene:THREE.Scene){
 const root=new THREE.Group();root.name='Native tabletop simulation';root.visible=false;scene.add(root);
 const room=new THREE.Group();room.name='Room';root.add(room);
 const table=new THREE.Group();table.name='Physical table';root.add(table);
 const objects=new THREE.Group();objects.name='Individual tabletop assets';table.add(objects);
 // All tabletop components share a real, independent table-local pivot.
 // The floor remains in the sibling room group and cannot inherit this transform.
 const tableOrigin=new THREE.Vector3();
 const records=new Map<string,MeshRecord>();
 const paper=document.createElement('canvas');paper.width=4;paper.height=16;
 const paperCtx=paper.getContext('2d')!;
 paperCtx.fillStyle='#e5dec9';paperCtx.fillRect(0,0,4,16);
 paperCtx.fillStyle='#fff5dc';paperCtx.fillRect(0,2,4,2);
 paperCtx.fillStyle='#756e5c';paperCtx.fillRect(0,14,4,2);
 let initialized=false,presented=false;
 const footprintFor=(a:NativeAsset,frame:Rectangle)=>a.footprint??new Rectangle(frame.x+2,frame.y+2,Math.max(1,frame.width-4),Math.max(1,frame.height-4));
 const mirrorPull=(a:NativeAsset)=>a.kind==='pull'&&(a.node.children[0]?.scale.x??1)<0;
 const cornerRadius=(a:NativeAsset)=>a.kind==='drawer'?drawerFaceCornerRadius(a.node.scale.x):undefined;
 const shapeFor=(a:NativeAsset,r:Rectangle)=>[a.depth,a.layers??1,r.x,r.y,r.width,r.height,mirrorPull(a),cornerRadius(a)].join('|');
 const makeSurface=(name:string,parent:THREE.Group,color=0xffffff)=>{
  const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false}));
  m.name=name;m.frustumCulled=false;parent.add(m);return m;
 };
 const floor=makeSurface('Floor',room),felt=makeSurface('Felt inset',table),rim=makeSurface('Wooden rim',table),edge=makeSurface('Timber edge',table,0x342b23);
 const inlay=makeSurface('Brass inlay',table,0xd6b681);
 const duelFar=makeSurface('Opponent felt surface',table,0xb8c5bf),duelNear=makeSurface('Local felt surface',table);duelFar.visible=duelNear.visible=false;
 const shadow=makeSurface('Table cast shadow',room);shadow.material.transparent=true;shadow.material.depthWrite=false;shadow.material.opacity=.42;shadow.material.polygonOffset=true;shadow.material.polygonOffsetFactor=-1;shadow.material.polygonOffsetUnits=-2;shadow.renderOrder=-100;
 const timberMaterial=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
 const apron=new THREE.Mesh(new THREE.BufferGeometry(),timberMaterial);apron.name='Wooden apron';apron.frustumCulled=false;table.add(apron);
 const legs=new THREE.Group();legs.name='Separate timber supports';table.add(legs);
 const contacts=new THREE.Group();contacts.name='Floor contact shadows';room.add(contacts);
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;
 const ctx=contactCanvas.getContext('2d')!;
 const gradient=ctx.createRadialGradient(32,32,4,32,32,32);gradient.addColorStop(0,'rgba(0,0,0,.65)');gradient.addColorStop(.4,'rgba(0,0,0,.38)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const contactMaterial=new THREE.MeshBasicMaterial({map:texture(contactCanvas),transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
 const tableLocal=(g:THREE.BufferGeometry)=>g.translate(-tableOrigin.x,-tableOrigin.y,0);
 const topology=()=>{root.updateMatrixWorld(true);const floorBounds=new THREE.Box3().setFromObject(floor),tableBounds=new THREE.Box3().setFromObject(apron);const feet=legs.children.map(leg=>new THREE.Box3().setFromObject(leg).min.z);return {independent:floor.parent===room&&table.parent===root&&room.parent===root&&objects.parent===table,closed:legs.children.length===6,tableDepth:tableBounds.max.z-tableBounds.min.z,tableBottom:tableBounds.min.z,floorZ:floorBounds.min.z,footError:Math.max(...feet.map(z=>Math.abs(z-floorBounds.min.z))),feet:feet.length};};
 let floorSource:unknown,rimSource:unknown,feltSource:unknown,shadowSource:unknown,roomKey='',tableKey='',shadowKey='',stopped=false;
 const setMap=(m:THREE.MeshBasicMaterial,source:FloorSource,repeat=true)=>{m.map?.dispose();m.map=texture(source,repeat);m.needsUpdate=true;};
 let duelTexture:FloorSource|null=null,duelKey='',battleMode=false;
 const syncBattle=(projection:TableProjection,source:AssetSource)=>{
  if(!source.battleFelt)return false;
  if(duelTexture!==source.battleFelt){duelTexture=source.battleFelt;setMap(duelFar.material,duelTexture);setMap(duelNear.material,duelTexture);}
  room.visible=false;for(const m of [felt,rim,edge,inlay,apron,legs,contacts])m.visible=false;
  duelFar.visible=duelNear.visible=true;tableOrigin.set(0,0,0);table.position.copy(tableOrigin);
  const {width:w,height:h}=projection.pose,zoom=Number(host.dataset.battleWallZoom)||1,divider=Number(host.dataset.battleWallY)||h/2;
  const extent=Math.max(w,h)*8,tile=240*zoom,key=[w,h,divider,zoom].join('|');
  if(duelKey!==key){duelKey=key;for(const [mesh,top,bottom] of [[duelFar,-extent,divider],[duelNear,divider,h+extent]] as const){const p:number[]=[],uv:number[]=[];for(const [x,y] of [[-extent,top],[w+extent,top],[w+extent,bottom],[-extent,top],[w+extent,bottom],[-extent,bottom]]){p.push(x,h-y,-.15);uv.push(x/tile,1-y/tile);}replaceGeometry(mesh,geometry(p,uv));}}
  return true;
 };
 const syncRoom=(projection:TableProjection)=>{
  room.visible=true;for(const m of [felt,rim,edge,inlay,apron,legs,contacts])m.visible=true;duelFar.visible=duelNear.visible=false;
  const f=getTableFloor(host),s=getTableSolid(host);if(!f||!s||!s.felt||!s.rim)return false;
  const {width:w,height:h}=projection.pose;
  if(floorSource!==f.texture){floorSource=f.texture;setMap(floor.material,f.texture);}
  if(rimSource!==s.rim.texture){rimSource=s.rim.texture;setMap(rim.material,s.rim.texture);setMap(timberMaterial,s.rim.texture);}
  if(feltSource!==s.felt.texture){feltSource=s.felt.texture;setMap(felt.material,s.felt.texture);}
  // Stationary room geometry: the same floor stays beneath the table as
  // the camera orbits. Give it sufficient extent for all supported angles.
  const extent=Math.max(w,h,f.depth)*8;
  const l=w/2-extent,r=w/2+extent,t=h/2-extent,b=h/2+extent;
  const key=JSON.stringify([l,r,t,b,f.origin,f.right,f.down,f.tileWidth,f.tileHeight,f.depth,h]);
  if(key!==roomKey){
   roomKey=key;const p:number[]=[],uv:number[]=[];
   for(const [x,y] of [[l,t],[r,t],[r,b],[l,t],[r,b],[l,b]]){p.push(x,h-y,-f.depth);uv.push(...surfaceUV(f,x,y));}
   replaceGeometry(floor,geometry(p,uv));
  }
  shadow.visible=!!f.shadow;
  if(f.shadow){
   const a=f.shadow;if(shadowSource!==a.texture){shadowSource=a.texture;setMap(shadow.material,a.texture,false);}
   const x=a.origin.x+f.depth*.08,y=a.origin.y+f.depth*.10;
   const key=JSON.stringify([x,y,a.width,a.height,f.right,f.down,f.depth,h]);
   if(key!==shadowKey){
    shadowKey=key;const p:number[]=[],uv:number[]=[];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){p.push(x+f.right.x*u*a.width+f.down.x*v*a.height,h-y-f.right.y*u*a.width-f.down.y*v*a.height,-f.depth+.08);uv.push(u,1-v);}
    replaceGeometry(shadow,geometry(p,uv));
   }
  }
  const tableSignature=JSON.stringify([s.points,s.depth,f.depth,s.tilePixels,s.rim.origin,s.rim.right,s.rim.down,s.rim.tileWidth,s.felt.tileWidth,h]);
  if(tableSignature!==tableKey){
   tableKey=tableSignature;
   const center=s.points.reduce((p,v)=>({x:p.x+v.x/s.points.length,y:p.y+v.y/s.points.length}),{x:0,y:0});
   tableOrigin.set(center.x,h-center.y,0);table.position.copy(tableOrigin);
   const topOffset=Math.max(.035,s.depth*.001);
   replaceGeometry(edge,tableLocal(polygonGeometry(s.points,h,topOffset,s.rim,1,.991)));
   replaceGeometry(rim,tableLocal(polygonGeometry(s.points,h,topOffset*2,s.rim,.991,.972)));
   replaceGeometry(felt,tableLocal(polygonGeometry(s.points,h,topOffset,s.felt,.972)));
   replaceGeometry(inlay,tableLocal(polygonGeometry(s.points,h,topOffset*3,s.rim,.973,.9715)));
   const data=buildNativeTableGeometry(s.points,h,s.depth,f.depth,s.tilePixels);
   const segment=({start,count}:{start:number;count:number})=>tableLocal(geometry(data.positions.slice(start*3,(start+count)*3),data.uv.slice(start*2,(start+count)*2),data.colors.slice(start*3,(start+count)*3)));
   replaceGeometry(apron,segment(data.apron));
   for(const child of [...legs.children,...contacts.children]){(child as THREE.Mesh).geometry.dispose();child.removeFromParent();}
   data.supports.forEach((part,i)=>{
    const leg=new THREE.Mesh(segment(part),timberMaterial);leg.name='Timber support '+(i+1);leg.frustumCulled=false;legs.add(leg);
    leg.geometry.computeBoundingBox();const bounds=leg.geometry.boundingBox!;
    const size=Math.max(bounds.max.x-bounds.min.x,bounds.max.y-bounds.min.y)*1.55;
    const contact=new THREE.Mesh(new THREE.PlaneGeometry(size,size),contactMaterial);contact.name='Foot contact '+(i+1);
    contact.position.set(tableOrigin.x+(bounds.min.x+bounds.max.x)/2,tableOrigin.y+(bounds.min.y+bounds.max.y)/2,-f.depth+.13);
    contacts.add(contact);
   });
   host.dataset.nativeTopology=JSON.stringify(topology());
  }
  return true;
 };
 const capture=(source:AssetSource,a:NativeAsset):MeshRecord|null=>{
  const n=a.node,mask=n.mask,originalAlpha=n.alpha;
  // Local capture is from one asset only. For external drawer clipping
  // use real clipping planes below, never bake a changing viewport crop.
  if(mask instanceof Container)n.mask=null;
  // Bake material pixels at full alpha, then animate mesh opacity independently.
  n.alpha=1;
  const captions=n.children.filter(c=>c.label==='native-drawer-caption');const captionVisibility=captions.map(c=>c.renderable);for(const caption of captions)caption.renderable=false;
  let output:HTMLCanvasElement,frame:Rectangle;
  try{
   const b=n.getLocalBounds().rectangle;
   if(!Number.isFinite(b.x+b.y+b.width+b.height)||b.width<.5||b.height<.5)return null;
   // The drawer is already a complete high-resolution, unmasked material
   // canvas. Re-extraction through a masked RenderLayer can produce an
   // empty face while the opaque timber sides still render. Use the exact
   // same source pixels as overhead and keep clipping purely geometric.
   const sprite=a.kind==='drawer'&&n instanceof Sprite?n:a.kind==='control'&&n.children.length===1&&n.children[0] instanceof Sprite?n.children[0]:null;
   const original=sprite?.texture.source.resource;
   if(original instanceof HTMLCanvasElement){
    frame=new Rectangle(b.x,b.y,b.width,b.height);
    output=original;
   }else{
    frame=new Rectangle(Math.floor(b.x)-1,Math.floor(b.y)-1,Math.ceil(b.width)+3,Math.ceil(b.height)+3);
    const resolution=Math.min(a.kind==='mat'?3:4,2048/Math.max(frame.width,frame.height));
    const cacheKey=a.kind==='mat'&&a.cacheKey?JSON.stringify([a.cacheKey,frame.x,frame.y,frame.width,frame.height,resolution]):null;
    const cached=cacheKey?readNativeMat(cacheKey):undefined;
    if(cached)output=cached;
    else{
     const result=source.app.renderer.extract.canvas({target:n,frame,resolution,clearColor:[0,0,0,0]});
     if(!(result instanceof HTMLCanvasElement))return null;output=result;
     if(cacheKey)rememberNativeMat(cacheKey,output,a.priority===0);
    }
   }
  }finally{n.alpha=originalAlpha;if(mask instanceof Container)n.mask=mask;captions.forEach((c,i)=>{c.renderable=captionVisibility[i];});}
  const map=texture(output);
  const face=new THREE.Mesh(localQuad(frame,a.depth),new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.015,side:THREE.DoubleSide,toneMapped:false,depthWrite:true}));
  const footprint=footprintFor(a,frame);
  const side=new THREE.Mesh(physicalSides(footprint,a.kind,0,a.depth,a.layers,mirrorPull(a),cornerRadius(a)),new THREE.MeshBasicMaterial({color:sideColor(output,a.kind),map:a.kind==='card'?texture(paper,true):null,vertexColors:true,side:THREE.DoubleSide,toneMapped:false}));
  side.visible=a.depth>0;
  const art=new THREE.Mesh(localQuad(new Rectangle(-31,-44,62,88),a.depth+.035),new THREE.MeshBasicMaterial({transparent:true,alphaTest:.015,side:THREE.DoubleSide,toneMapped:false}));
  art.visible=false;const group=new THREE.Group();group.name=a.kind+':'+a.key;group.matrixAutoUpdate=false;group.add(side,face,art);objects.add(group);
  return {group,face,side,art,revision:a.revision,shape:shapeFor(a,footprint),frame,url:'',generation:0};
 };
 const updateArtwork=(r:MeshRecord,a:NativeAsset)=>{
  const image=a.art,url=image?.currentSrc||image?.src||'';
  if(r.image&&r.image!==image){delete r.image.dataset.nativeArt;delete r.image.dataset.nativeHeight;r.image.style.removeProperty('--native-art-height');}
  r.image=image;
  if(url===r.url){if(image&&r.art.visible)image.dataset.nativeArt='true';return;}
  r.generation++;r.url=url;r.art.visible=false;r.art.material.map?.dispose();r.art.material.map=null;if(image)delete image.dataset.nativeArt;
  if(!image||!url)return;
  const generation=r.generation,loader=new Image();loader.crossOrigin='anonymous';loader.decoding='async';
  loader.onload=()=>{if(stopped||r.generation!==generation)return;r.art.material.map=texture(loader);r.art.material.needsUpdate=true;r.art.visible=true;if(r.image)r.image.dataset.nativeArt='true';};
  loader.onerror=()=>{/* Keep the exact original CORS-restricted image as an individual object-local artwork overlay. */};loader.src=url;
 };
 const clear=()=>{
  for(const r of records.values())dispose(r);records.clear();root.visible=false;initialized=false;presented=false;
  delete host.dataset.nativePresented;
  delete host.dataset.nativeScene;delete host.dataset.nativeFloor;delete host.dataset.nativeAssets;delete host.dataset.nativeArtworks;delete host.dataset.nativeTopology;
 };
 const sync=(projection:TableProjection,battle=false)=>{
  const source=sources.get(host);
  if(battleMode!==battle){clear();battleMode=battle;tableKey='';duelKey='';}
  if(!source||!(battle?syncBattle(projection,source):syncRoom(projection))){clear();host.dataset.nativeScene='unavailable';return false;}
  const assets=source.assets().filter(a=>{
   if(!shown(a.node))return false;
   // Already-captured immutable surfaces have proven local geometry.
   // Only new/revised/dynamic surfaces need an expensive Pixi bounds walk.
   const prior=records.get(a.key);
   if(prior&&prior.revision===a.revision&&a.kind!=='effect')return true;
   const b=a.node.getLocalBounds();return Number.isFinite(b.width+b.height)&&b.width>=.5&&b.height>=.5;
  });
  const keep=new Set(assets.map(a=>a.key));
  for(const [key,r] of records)if(!keep.has(key)){dispose(r);records.delete(key);}
  const {width:w,height:h}=projection.pose,sx=w/source.app.screen.width,sy=h/source.app.screen.height;
  // Accelerate initial construction without reducing texture resolution.
  // A bounded work window leaves the event loop responsive on slower GPUs.
  // Keep the first visible frame cheap. Once presented, amortize the
  // expensive GPU readback and subsequent full-scene draw across up to
  // five captures instead of rendering a full frame for each asset.
  let budget=presented?5:battle?5:1,missing=0,mats=0,cards=0,cardLayers=0,maxCardDepth=0;
  const missingKeys:string[]=[];
  const hasMissing=assets.some(a=>!records.has(a.key));
  const counts:Record<string,number>={};
  assets.sort((a,b)=>Number(!records.has(b.key))-Number(!records.has(a.key))||(a.priority??5)-(b.priority??5)||Number(b.kind==='card')-Number(a.kind==='card'));
  const clipCache=new Map<Container,THREE.Plane[]>();
  const noClip:THREE.Plane[]=[];
  for(const a of assets){
   counts[a.kind]=(counts[a.kind]??0)+1;if(a.kind==='mat')mats++;if(a.kind==='card'){cards++;cardLayers+=a.layers??1;maxCardDepth=Math.max(maxCardDepth,a.base+a.depth);}
   let r=records.get(a.key);
   if((!r||(!hasMissing&&r.revision!==a.revision))&&budget>0){
    budget--;
    try{const next=capture(source,a);if(next){if(r){const url=a.art?.currentSrc||a.art?.src||'';if(url&&url===r.url&&r.art.visible){next.art.material.map=r.art.material.map;r.art.material.map=null;next.art.visible=true;next.url=url;next.image=a.art;}dispose(r);}records.set(a.key,next);r=next;}}catch(error){host.dataset.nativeSceneError=String(error);}
   }
   if(!r){missing++;missingKeys.push(a.key);continue;}
   const footprint=footprintFor(a,r.frame),shape=shapeFor(a,footprint);
   if(r.shape!==shape){replaceGeometry(r.face,localQuad(r.frame,a.depth));replaceGeometry(r.side,physicalSides(footprint,a.kind,0,a.depth,a.layers,mirrorPull(a),cornerRadius(a)));replaceGeometry(r.art,localQuad(new Rectangle(-31,-44,62,88),a.depth+.035));r.side.visible=a.depth>0;r.shape=shape;}
   const p=a.node.toGlobal({x:0,y:0}),x=a.node.toGlobal({x:1,y:0}),y=a.node.toGlobal({x:0,y:1});
   const ax=(x.x-p.x)*sx,ay=(x.y-p.y)*sy,bx=(y.x-p.x)*sx,by=(y.y-p.y)*sy,z=Math.sqrt(Math.max(1e-12,Math.hypot(ax,ay)*Math.hypot(bx,by)));
   r.group.matrix.set(ax,bx,0,p.x*sx-tableOrigin.x,-ay,-by,0,h-p.y*sy-tableOrigin.y,0,0,z,a.base*z,0,0,0,1);r.group.matrixWorldNeedsUpdate=true;
   let clip=noClip;
   if(a.clip){const cached=clipCache.get(a.clip);if(cached)clip=cached;else{clip=planes(a.clip,h,sx,sy);clipCache.set(a.clip,clip);}}
   for(const mesh of [r.face,r.side,r.art]){mesh.material.clippingPlanes=clip;mesh.material.opacity=a.node.alpha;}
   r.side.material.transparent=a.node.alpha<.999;r.side.material.depthWrite=a.node.alpha>=.999;r.face.material.depthWrite=a.node.alpha>=.999;r.face.renderOrder=a.order;r.side.renderOrder=a.order;r.art.renderOrder=a.order+1;
   nativeHeights.set(a.node,(a.base+a.depth)*z);
   updateArtwork(r,a);if(a.art){const height=String((a.base+a.depth+.035)*z);if(a.art.dataset.nativeHeight!==height){a.art.dataset.nativeHeight=height;a.art.style.setProperty('--native-art-height',height+'px');}}
  }
  // Keep the physical scene visible during incremental asset updates.
  if(missing===0&&mats>=source.expectedMats)initialized=true;
  // Present the physical room and local mat immediately. All other assets
  // retain their full-resolution capture and stream in without resetting
  // the camera. Full qualification remains distinct from first presentation.
  const localMat=assets.find(a=>a.kind==='mat'&&a.priority===0);
  if(battle){presented=initialized&&missing===0;}else if(initialized||localMat&&records.has(localMat.key))presented=true;
  root.visible=presented;
  host.dataset.nativeScene=initialized?'ready':'building';
  if(presented){host.dataset.nativePresented='true';host.dataset.nativeFloor='true';if(!battle&&!host.dataset.nativeTopology)host.dataset.nativeTopology=JSON.stringify(topology());}else{delete host.dataset.nativePresented;delete host.dataset.nativeFloor;}
  if(initialized&&missing===0)delete host.dataset.nativeSceneError;
  host.dataset.nativeAssets=JSON.stringify({floor:battle?0:1,felt:battle?2:1,rim:battle?0:1,apron:battle?0:1,supports:battle?0:legs.children.length,...counts,meshes:records.size,missing,missingKeys,cards,cardLayers,maxCardDepth});
  host.dataset.nativeArtworks=String([...records.values()].filter(r=>r.art.visible).length);
  return presented;
 };
 return {sync,clear,destroy:()=>{stopped=true;clear();for(const m of [floor,felt,rim,edge,inlay,shadow,duelFar,duelNear]){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}apron.geometry.dispose();for(const leg of legs.children)(leg as THREE.Mesh).geometry.dispose();timberMaterial.map?.dispose();timberMaterial.dispose();for(const c of contacts.children)(c as THREE.Mesh).geometry.dispose();contactMaterial.map?.dispose();contactMaterial.dispose();root.removeFromParent();}};
}
