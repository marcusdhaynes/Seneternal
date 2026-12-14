/** Shared physical camera and inverse tabletop input projection. The native
 * renderer owns independent room and table geometry; only object-local DOM
 * fallbacks and controls use the matching CSS perspective. */
/** Tilt is measured from overhead; 85° leaves a 5° elevation above the tabletop. */
export const MAX_TABLE_CAMERA_TILT=85*Math.PI/180;
export type CameraMode='flat'|'tcg'|'free';
export type CameraPoint={x:number;y:number};
export type CameraVector=[number,number,number];
export type FreeTableCamera={eye:CameraVector;yaw:number;tilt:number;focalLength:number;referenceDistance:number;width:number;height:number;principalY?:number};
export type CameraPose={width:number;height:number;tilt:number;yaw:number;distance:number;zoom:number;targetX?:number;targetY?:number;eye?:CameraVector;focalLength?:number;principalY?:number};
export type TableProjection={matrix:readonly number[];inverse:readonly number[];matrix3D:readonly number[];css:string;pose:CameraPose};
/** One physical pinhole camera in the existing Three renderer's y-up world. */
export function perspectiveCameraPose(pose:CameraPose){
 const {width,height,tilt,yaw,distance,zoom}=pose;
 const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const target:[number,number,number]=[pose.targetX??width/2,height-(pose.targetY??height/2),0];
 const position:CameraVector=pose.eye?[...pose.eye]:[target[0]+distance*st*s,target[1]-distance*st*c,distance*ct];
 if(pose.eye){target[0]=position[0]-distance*st*s;target[1]=position[1]+distance*st*c;target[2]=position[2]-distance*ct;}
 const up:[number,number,number]=[-ct*s,ct*c,st];
 return {target,position,up,fov:2*Math.atan(height/(2*(pose.focalLength??distance*zoom)))*180/Math.PI,aspect:width/height};
}
const project=(m:readonly number[],x:number,y:number):CameraPoint=>{
 const w=m[6]*x+m[7]*y+m[8];
 return {x:(m[0]*x+m[1]*y+m[2])/w,y:(m[3]*x+m[4]*y+m[5])/w};
};
function invert(m:readonly number[]):number[]{
 const [a,b,c,d,e,f,g,h,i]=m;
 const adj=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
 const det=a*adj[0]+b*adj[3]+c*adj[6];return adj.map(v=>v/det);
}
export function makeTableProjection(width:number,height:number,tilt:number,yaw:number,dolly=1,panX=0,panY=0):TableProjection{
 const cx=width/2,cy=height/2,tx=cx+panX,ty=cy+panY;
 const t=Math.max(0,Math.min(MAX_TABLE_CAMERA_TILT,tilt)),c=Math.cos(yaw),s=Math.sin(yaw);
 const ct=Math.cos(t),st=Math.sin(t),distance=Math.max(1,width,height)*2.4/Math.max(.65,Math.min(2.4,dolly));
 // Compensate for foreshortening: center vertical card size equals the
 // original view; horizontal scale grows naturally instead of shrinking.
 const scale=Math.min(1.18,1/ct)*Math.max(.65,Math.min(2.4,dolly));
 const g=-st*s/distance,h=-st*c/distance,i=1-g*tx-h*ty;
 const a=scale*c+cx*g,b=-scale*s+cx*h,d=scale*ct*s+cy*g,e=scale*ct*c+cy*h;
 const m=[a,b,cx-a*tx-b*ty,d,e,cy-d*tx-e*ty,g,h,i];
 const k=-ct/distance;
 // Full 3D projection, including height, shared with the actual mesh camera.
 const matrix3D=[m[0],m[3],st*s,m[6],m[1],m[4],st*c,m[7],cx*k,-scale*st+cy*k,ct,k,m[2],m[5],-st*(s*tx+c*ty),m[8]];
 const css='matrix3d('+matrix3D.join(',')+')';
 return {matrix:m,inverse:invert(m),matrix3D,css,pose:{width,height,tilt:t,yaw,distance,zoom:scale,targetX:tx,targetY:ty}};
}
/** A first-person camera stores its eye separately from its look direction.
 * It never rotates around the tabletop or moves the game coordinate system. */
export function freeCameraBasis(yaw:number,tilt:number){
 const s=Math.sin(yaw),c=Math.cos(yaw),st=Math.sin(tilt),ct=Math.cos(tilt);
 return {forward:[-st*s,st*c,-ct] as CameraVector,right:[c,s,0] as CameraVector,up:[-ct*s,ct*c,st] as CameraVector};
}
const dot=(a:CameraVector,b:CameraVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function createFreeTableCamera(width:number,height:number,tilt:number):FreeTableCamera{
 const p=makeTableProjection(width,height,tilt,0).pose;
 return {eye:perspectiveCameraPose(p).position,yaw:0,tilt:p.tilt,focalLength:p.distance*p.zoom,referenceDistance:p.distance,width,height};
}
/** Reset to the viewer's actual seat at the near edge of the physical table.
 * Geometry is in unprojected CSS coordinates; the eye is in y-up world space.
 * A human-scale eye height and lens replace the distant overhead orbit pose. */
export function createSeatedTableCamera(width:number,height:number,points:readonly CameraPoint[],tableDepth?:number):FreeTableCamera{
 const fallbackRadius=Math.min(width,height)*.42;
 const polygon=points.length>=3?points:[{x:width/2-fallbackRadius,y:height/2-fallbackRadius},{x:width/2+fallbackRadius,y:height/2-fallbackRadius},{x:width/2+fallbackRadius,y:height/2+fallbackRadius},{x:width/2-fallbackRadius,y:height/2+fallbackRadius}];
 const center=polygon.reduce((a,b)=>({x:a.x+b.x/polygon.length,y:a.y+b.y/polygon.length}),{x:0,y:0});
 const edge=polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}).sort((a,b)=>b.y-a.y||Math.abs(a.x-center.x)-Math.abs(b.x-center.x))[0];
 const radius=Math.max(1,Math.hypot(edge.x-center.x,edge.y-center.y));
 const nx=(edge.x-center.x)/radius,ny=(edge.y-center.y)/radius;
 // Calibrated against the reference mat's near/far widths and row heights.
 // Keep the physical lens fixed relative to the reference viewport. A
 // vertical lens shift crops the composition without pitching or moving
 // the table, so taller windows never expose a strip beneath the apron.
 // The inset lower apron must project below the top rail, not behind it.
 const eyeDistance=radius*1.65,eyeHeight=radius*.82;
 const eye:CameraVector=[center.x+nx*eyeDistance,height-center.y-ny*eyeDistance,eyeHeight];
 const yaw=Math.atan2(nx,ny),tilt=1.48;
 const focalLength=Math.min(width*1160/957,height*1160/672);
 const depth=tableDepth??radius*104/1650;
 // The lower wooden molding uses the .958 inset in tableSolidGeometry.
 // Project that exact point at z=-depth; its center meets the bottom.
 const u=eyeDistance-radius*.958,v=eyeHeight+depth;
 const railOffset=focalLength*(v*Math.sin(tilt)-u*Math.cos(tilt))/(v*Math.cos(tilt)+u*Math.sin(tilt));
 const plateNear=radius*(1+9/1650),plateHeight=radius*7/1650;
 const plateU=eyeDistance-plateNear,plateV=eyeHeight-plateHeight;
 const plateOffset=focalLength*(plateV*Math.sin(tilt)-plateU*Math.cos(tilt))/(plateV*Math.cos(tilt)+plateU*Math.sin(tilt));
 const crop=Math.max(0,railOffset-plateOffset+height*.006);
 const principalY=height-railOffset+crop;
 const referenceDistance=Math.hypot(eyeHeight,eyeDistance-radius);
 return {eye,yaw,tilt,focalLength,referenceDistance,width,height,principalY};
}
export function resizeFreeTableCamera(camera:FreeTableCamera,width:number,height:number):FreeTableCamera{
 const scale=Math.max(width,height)/Math.max(camera.width,camera.height,1);
 return {...camera,width,height,eye:[width/2+(camera.eye[0]-camera.width/2)*scale,height/2+(camera.eye[1]-camera.height/2)*scale,camera.eye[2]*scale],focalLength:camera.focalLength*scale,referenceDistance:camera.referenceDistance*scale,principalY:camera.principalY===undefined?undefined:height/2+(camera.principalY-camera.height/2)*scale};
}
export function lookFreeTableCamera(camera:FreeTableCamera,dx:number,dy:number):FreeTableCamera{
 if(!Number.isFinite(dx+dy))return camera;
 // Positive screen X turns the VIEW toward its right; negative Y looks up.
 // The eye and lens are untouched. Look above the horizon as well as down.
 return {...camera,yaw:camera.yaw-dx*.006,tilt:Math.max(.025,Math.min(Math.PI-.025,camera.tilt-dy*.004))};
}
export function panFreeTableCamera(camera:FreeTableCamera,dx:number,dy:number):FreeTableCamera{
 if(!Number.isFinite(dx+dy))return camera;
 const {right}=freeCameraBasis(camera.yaw,camera.tilt);
 const forward:CameraVector=[-Math.sin(camera.yaw),Math.cos(camera.yaw),0];
 const gain=camera.referenceDistance/camera.focalLength;
 return {...camera,eye:[camera.eye[0]+gain*(right[0]*dx-forward[0]*dy),camera.eye[1]+gain*(right[1]*dx-forward[1]*dy),camera.eye[2]]};
}
export function dollyFreeTableCamera(camera:FreeTableCamera,ratio:number,speed=25):FreeTableCamera{
 if(!Number.isFinite(ratio)||ratio<=0)return camera;
 const {forward}=freeCameraBasis(camera.yaw,camera.tilt);
 let step=camera.referenceDistance*.55*Math.log(ratio)*Math.max(.05,Math.min(1,speed/100));
 // Bound travel on the very same ray, never by independently clamping XYZ.
 // Keep the eye above the tabletop so the planar input map stays invertible.
 const minHeight=8,maxHeight=camera.referenceDistance*8;
 if(forward[2]<-1e-8)step=Math.max((maxHeight-camera.eye[2])/forward[2],Math.min((minHeight-camera.eye[2])/forward[2],step));
 else if(forward[2]>1e-8)step=Math.max((minHeight-camera.eye[2])/forward[2],Math.min((maxHeight-camera.eye[2])/forward[2],step));
 return {...camera,eye:[camera.eye[0]+forward[0]*step,camera.eye[1]+forward[1]*step,camera.eye[2]+forward[2]*step]};
}
/** Dolly along the ray through the cursor, rather than the optical axis.
 * All points on that ray retain their projected location, even off-center. */
export function dollyFreeTableCameraAt(camera:FreeTableCamera,ratio:number,speed=25,x=camera.width/2,y=camera.height/2):FreeTableCamera{
 const next=dollyFreeTableCamera(camera,ratio,speed);
 const {forward,right,up}=freeCameraBasis(camera.yaw,camera.tilt);
 const dx=(x-camera.width/2)/camera.focalLength,dy=((camera.principalY??camera.height/2)-y)/camera.focalLength;
 const step=dot(forward,[next.eye[0]-camera.eye[0],next.eye[1]-camera.eye[1],next.eye[2]-camera.eye[2]]);
 const ray=forward.map((v,i)=>v+right[i]*dx+up[i]*dy);
 let travel=step;const dz=ray[2];
 if(Math.abs(dz)>1e-8){const a=(8-camera.eye[2])/dz,b=(camera.referenceDistance*8-camera.eye[2])/dz;travel=Math.max(Math.min(a,b),Math.min(Math.max(a,b),travel));}
 return {...camera,eye:[camera.eye[0]+ray[0]*travel,camera.eye[1]+ray[1]*travel,camera.eye[2]+ray[2]*travel]};
}
export function makeFreeTableProjection(camera:FreeTableCamera):TableProjection{
 const {width,height,eye,yaw,tilt,focalLength,referenceDistance:distance}=camera;
 const {forward,right,up}=freeCameraBasis(yaw,tilt),cx=width/2,cy=camera.principalY??height/2;
 // Convert the y-up physical view into CSS's y-down world. Both use this
 // exact pinhole projection, including raised card faces and hit testing.
 const cssEye:CameraVector=[eye[0],height-eye[1],eye[2]];
 const f:CameraVector=[forward[0],-forward[1],forward[2]];
 const r:CameraVector=[right[0],-right[1],right[2]];
 const u:CameraVector=[up[0],-up[1],up[2]];
 const w=[f[0]/distance,f[1]/distance,f[2]/distance,-dot(f,cssEye)/distance];
 const horizontal=[...r,-dot(r,cssEye)],vertical=[...u,-dot(u,cssEye)];
 const x=w.map((v,i)=>cx*v+focalLength/distance*horizontal[i]);
 const y=w.map((v,i)=>cy*v-focalLength/distance*vertical[i]);
 const z=w.map((v,i)=>-distance*v+(i===3?distance:0));
 const matrix3D=Array.from({length:4},(_,i)=>[x[i],y[i],z[i],w[i]]).flat();
 const matrix=[x[0],x[1],x[3],y[0],y[1],y[3],w[0],w[1],w[3]];
 return {matrix,inverse:invert(matrix),matrix3D,css:'matrix3d('+matrix3D.join(',')+')',pose:{width,height,tilt,yaw,distance,zoom:focalLength/distance,eye:[...eye],focalLength,principalY:camera.principalY}};
}
export const projectTablePoint=(p:TableProjection,x:number,y:number)=>project(p.matrix,x,y);
export function projectTablePoint3D(p:TableProjection,x:number,y:number,z:number):CameraPoint{
 const m=p.matrix3D,w=m[3]*x+m[7]*y+m[11]*z+m[15];
 return {x:(m[0]*x+m[4]*y+m[8]*z+m[12])/w,y:(m[1]*x+m[5]*y+m[9]*z+m[13])/w};
}
/** Exact card-local homography at the physical face height. CSS depth is
 * flattened AFTER projection, not before: corners and icons share the
 * same perspective as the native card, without browser 3D sorting drift. */
export function cardAttachedProjection(p:TableProjection,a:readonly [number,number,number,number,number,number],height:number){
 const m=p.matrix3D,[ax,ay,bx,by,tx,ty]=a;
 const column=(cx:number,cy:number,cz:number,cw:number)=>[0,1,3].map(i=>m[i]*cx+m[i+4]*cy+m[i+8]*cz+m[i+12]*cw);
 const u=column(ax,ay,0,0),v=column(bx,by,0,0),o=column(tx,ty,height,1);
 return 'matrix3d('+[u[0],u[1],0,u[2],v[0],v[1],0,v[2],0,0,1,0,o[0],o[1],0,o[2]].join(',')+')';
}
/** Fixed arena lens: keep the existing complete matchup layout inside the
 * viewport, with a wider near edge and receding opposing play area. */
export function makeLockedBattleProjection(width:number,height:number,equalSides=false):TableProjection{
 // The duel uses a centered elevated eye with visible convergence,
 // like the supplied TCG references. The optical magnification makes
 // the SOURCE Pixi viewport cover the complete destination viewport:
 // fitting only projected corners otherwise clips the unrendered edges.
 // This does not zoom the gameplay view: the paired mat fit compensates.
 const tilt=equalSides?.78:.46;
 const distance=equalSides?Math.max(1,height*.85,Math.min(height*1.35,width*1.5)):Math.max(1,height)*2.6;
 const focalLength=equalSides
  ?distance*(1+Math.sin(tilt)*height/(2*distance))/Math.cos(tilt)*1.12
  :distance*(1-Math.sin(tilt)*height/(2*distance))*.985;
 return makeFreeTableProjection({width,height,eye:[width/2,height/2-distance*Math.sin(tilt),distance*Math.cos(tilt)],yaw:0,tilt,focalLength,referenceDistance:distance});
}
export type FloorSource=HTMLCanvasElement|HTMLImageElement|ImageBitmap|OffscreenCanvas;
export type TableMaterialSurface={texture:FloorSource;origin:CameraPoint;right:CameraPoint;down:CameraPoint;tileWidth:number;tileHeight:number};
export type TableFloorSnapshot=TableMaterialSurface&{depth:number;light?:{texture:FloorSource;origin:CameraPoint;width:number;height:number};shadow?:{texture:FloorSource;origin:CameraPoint;width:number;height:number}};
type FloorProvider={read:()=>TableFloorSnapshot|null;active:(enabled:boolean)=>void};
const floors=new WeakMap<Element,FloorProvider>();
export function setTableFloorProvider(host:Element,provider:FloorProvider|null){if(provider)floors.set(host,provider);else floors.delete(host);}
export function getTableFloor(host:Element){return floors.get(host)?.read()??null;}
export function enableNativeFloor(host:Element,enabled:boolean){floors.get(host)?.active(enabled);}
export function unprojectTableHeight(p:TableProjection,x:number,y:number,z:number):CameraPoint{
 const m=p.matrix3D;
 return project(invert([m[0],m[4],m[12]+m[8]*z,m[1],m[5],m[13]+m[9]*z,m[3],m[7],m[15]+m[11]*z]),x,y);
}
export type TableSolidSnapshot={points:CameraPoint[];depth:number;floorDepth:number;tilePixels:number;texture:FloorSource;rim:TableMaterialSurface;felt:TableMaterialSurface};
const solids=new WeakMap<Element,()=>TableSolidSnapshot|null>();
export function setTableSolidProvider(host:Element,provider:(()=>TableSolidSnapshot|null)|null){if(provider)solids.set(host,provider);else solids.delete(host);}
export function getTableSolid(node:Element){return solids.get(node.closest('.pixi-host')??node)?.()??null;}
export const unprojectTablePoint=(p:TableProjection,x:number,y:number)=>project(p.inverse,x,y);
const active=new WeakMap<Element,TableProjection>();
export function setTableProjection(host:Element,p:TableProjection|null){if(p)active.set(host,p);else active.delete(host);}
export function activeTableProjection(node:Element){return active.get(node.closest('.pixi-host')??node);}
export function tableCanvasRect(canvas:HTMLCanvasElement):DOMRect{
 const host=canvas.closest('.pixi-host');
 return host&&active.has(host)?host.getBoundingClientRect():canvas.getBoundingClientRect();
}
export function tableLocalPointer(node:Element,x:number,y:number):CameraPoint{
 const host=node.closest('.pixi-host')??node;
 const p=active.get(host),r=host.getBoundingClientRect();
 return p&&((host as HTMLElement).dataset.nativePresented==='true'||(host as HTMLElement).dataset.lockedBattle==='true')?unprojectTablePoint(p,x-r.left,y-r.top):{x:x-r.left,y:y-r.top};
}
