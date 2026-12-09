/** Shared physical camera and inverse tabletop input projection. The native
 * renderer owns independent room and table geometry; only object-local DOM
 * fallbacks and controls use the matching CSS perspective. */
/** Tilt is measured from overhead; 85° leaves a 5° elevation above the tabletop. */
export const MAX_TABLE_CAMERA_TILT=85*Math.PI/180;
export type CameraMode='flat'|'tcg'|'free';
export type CameraPoint={x:number;y:number};
export type CameraPose={width:number;height:number;tilt:number;yaw:number;distance:number;zoom:number;targetX?:number;targetY?:number};
export type TableProjection={matrix:readonly number[];inverse:readonly number[];matrix3D:readonly number[];css:string;pose:CameraPose};
/** One physical pinhole camera in the existing Three renderer's y-up world. */
export function perspectiveCameraPose(pose:CameraPose){
 const {width,height,tilt,yaw,distance,zoom}=pose;
 const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const target:[number,number,number]=[pose.targetX??width/2,height-(pose.targetY??height/2),0];
 const position:[number,number,number]=[target[0]+distance*st*s,target[1]-distance*st*c,distance*ct];
 const up:[number,number,number]=[-ct*s,ct*c,st];
 return {target,position,up,fov:2*Math.atan(height/(2*distance*zoom))*180/Math.PI,aspect:width/height};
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
export const projectTablePoint=(p:TableProjection,x:number,y:number)=>project(p.matrix,x,y);
export function projectTablePoint3D(p:TableProjection,x:number,y:number,z:number):CameraPoint{
 const m=p.matrix3D,w=m[3]*x+m[7]*y+m[11]*z+m[15];
 return {x:(m[0]*x+m[4]*y+m[8]*z+m[12])/w,y:(m[1]*x+m[5]*y+m[9]*z+m[13])/w};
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
 return p&&(host as HTMLElement).dataset.nativeScene==='ready'?unprojectTablePoint(p,x-r.left,y-r.top):{x:x-r.left,y:y-r.top};
}
