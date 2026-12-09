import {activeTableProjection,unprojectTableHeight,type TableProjection} from './tableCameraProjection.ts';
import {softTableBoundary,screenPolygon,insideTable,type ContactExtent,type TablePoint} from './tableEdge.ts';
import {visibleDiceBounds,type DiceScreenBounds,type ScreenRect} from './diceScreenWalls.ts';
type Body=Parameters<typeof softTableBoundary>[0];
export function flightViewport(host:HTMLElement,w:number,h:number){
 const rect=host.getBoundingClientRect(),clips:ScreenRect[]=[];
 for(let p=host.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(['hidden','clip','auto','scroll'].some(v=>v===s.overflowX||v===s.overflowY)){const r=p.getBoundingClientRect();clips.push({left:r.left,top:r.top,width:r.width,height:r.height});}}
 const v=window.visualViewport;if(v)clips.push({left:v.offsetLeft,top:v.offsetTop,width:v.width,height:v.height});
 return visibleDiceBounds(rect,window.innerWidth,window.innerHeight,w,h,clips);
}
type Plane={a:number;b:number;c:number};
/** Clip the physical tabletop against the actual camera frustum at the
 * body's current altitude. Sphere support includes every rotating corner. */
export function visibleFlightPolygon(p:TableProjection,b:DiceScreenBounds,table:readonly TablePoint[],z:number,radius:number){
 const m=p.matrix3D,r=Math.max(0,radius);
 const X=[m[0],m[4],m[8],m[12]],Y=[m[1],m[5],m[9],m[13]],W=[m[3],m[7],m[11],m[15]];
 const planes:Plane[]=[];
 const add=(v:number[])=>{const normal=Math.hypot(v[0],v[1],v[2]);planes.push({a:v[0],b:v[1],c:v[2]*z+v[3]-r*normal});};
 const edge=(v:number[],k:number,sign:number)=>add(v.map((n,i)=>sign*(n-k*W[i])));
 edge(X,b.left+1,1);edge(X,b.right-1,-1);edge(Y,b.top+1,1);edge(Y,b.bottom-1,-1);add([W[0],W[1],W[2],W[3]-.001]);
 let poly=table.map(v=>({...v}));
 const center=table.reduce((a,v)=>({x:a.x+v.x/table.length,y:a.y+v.y/table.length}),{x:0,y:0});
 // Erode the table by the same physical radius before clipping, so a
 // correction at a screen edge cannot send a corner over the tabletop.
 for(let i=0;i<table.length;i++){const a=table[i],b=table[(i+1)%table.length],l=Math.hypot(b.x-a.x,b.y-a.y);if(l<1e-8)continue;let nx=-(b.y-a.y)/l,ny=(b.x-a.x)/l;if((center.x-a.x)*nx+(center.y-a.y)*ny<0){nx=-nx;ny=-ny;}planes.push({a:nx,b:ny,c:-nx*a.x-ny*a.y-r});}
 for(const plane of planes){
  const input=poly;poly=[];if(!input.length)break;
  const d=(q:TablePoint)=>plane.a*q.x+plane.b*q.y+plane.c;
  for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],da=d(a),db=d(b);if(da>=0)poly.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);poly.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}}
 }
 return poly.length>=3?poly:[];
}
export function containProjectedFlight(body:Body,p:TableProjection|undefined,bounds:DiceScreenBounds,table:readonly TablePoint[]|undefined,extent:ContactExtent,radius:number,h:number,lift:number,dt:number,restitution=.45){
 const physical=table??screenPolygon({left:0,top:0,right:p?.pose.width??bounds.right,bottom:h});
 if(p){
  const poly=visibleFlightPolygon(p,bounds,physical,body.position.z+lift,radius);
  if(poly.length){softTableBoundary(body,poly,0,h,dt,false,restitution);return;}
  // If the camera is pointed away or the visible sliver cannot fit the
  // object, retain real table containment instead of teleporting it.
  softTableBoundary(body,physical,extent,h,dt,false,.22);return;
 }
 // Both constraints must hold, including at corners where they intersect.
 for(let i=0;i<3;i++){softTableBoundary(body,screenPolygon(bounds),extent,h,dt,false,restitution);softTableBoundary(body,table,extent,h,dt);}
}
export function flightProjection(host:HTMLElement){return host.dataset.nativeScene==='ready'?activeTableProjection(host):undefined;}
/** Convert the final screen flick to a vector in the physical table plane.
 * Keep its magnitude in screen pixels to avoid huge shallow-angle impulses. */
export function physicalFlick(p:TableProjection|undefined,x:number,y:number,dx:number,dy:number,z=0){
 if(!p||Math.hypot(dx,dy)<.5)return {dx,dy};
 const a=unprojectTableHeight(p,x-dx,y-dy,z),b=unprojectTableHeight(p,x,y,z),vx=b.x-a.x,vy=b.y-a.y,l=Math.hypot(vx,vy),speed=Math.hypot(dx,dy);
 const w=(q:TablePoint)=>p.matrix3D[3]*q.x+p.matrix3D[7]*q.y+p.matrix3D[11]*z+p.matrix3D[15];
 return Number.isFinite(l)&&l>1e-6&&w(a)>0&&w(b)>0?{dx:vx/l*speed,dy:vy/l*speed}:{dx,dy};
}
