/** Project the canonical, already textured tabletop as one live plane.
 * No game state, scene objects, materials or card assets are copied. */
export type CameraMode='flat'|'tcg'|'free';
export type CameraPoint={x:number;y:number};
export type TableProjection={matrix:readonly number[];inverse:readonly number[];css:string};
const project=(m:readonly number[],x:number,y:number):CameraPoint=>{
 const w=m[6]*x+m[7]*y+m[8];
 return {x:(m[0]*x+m[1]*y+m[2])/w,y:(m[3]*x+m[4]*y+m[5])/w};
};
function invert(m:readonly number[]):number[]{
 const [a,b,c,d,e,f,g,h,i]=m;
 const adj=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
 const det=a*adj[0]+b*adj[3]+c*adj[6];return adj.map(v=>v/det);
}
export function makeTableProjection(width:number,height:number,tilt:number,yaw:number):TableProjection{
 const cx=width/2,cy=height/2;
 const t=Math.max(0,Math.min(Math.PI/3,tilt)),c=Math.cos(yaw),s=Math.sin(yaw);
 const ct=Math.cos(t),st=Math.sin(t),distance=Math.max(1,width,height)*2.4;
 // Compensate for foreshortening: center vertical card size equals the
 // original view; horizontal scale grows naturally instead of shrinking.
 const scale=1/ct;
 const g=-st*s/distance,h=-st*c/distance,i=1-g*cx-h*cy;
 const a=scale*c+cx*g,b=-scale*s+cx*h,d=scale*ct*s+cy*g,e=scale*ct*c+cy*h;
 const m=[a,b,cx-a*cx-b*cy,d,e,cy-d*cx-e*cy,g,h,i];
 const css='matrix3d('+[m[0],m[3],0,m[6],m[1],m[4],0,m[7],0,0,1,0,m[2],m[5],0,m[8]].join(',')+')';
 return {matrix:m,inverse:invert(m),css};
}
export const projectTablePoint=(p:TableProjection,x:number,y:number)=>project(p.matrix,x,y);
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
 return p?unprojectTablePoint(p,x-r.left,y-r.top):{x:x-r.left,y:y-r.top};
}
