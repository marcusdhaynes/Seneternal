export interface TablePoint{x:number;y:number}
export function tablePolygon(cx:number,cy:number,apothem:number):TablePoint[]{
 const radius=apothem/Math.cos(Math.PI/12);
 return Array.from({length:12},(_,i)=>{const a=i*Math.PI/6-Math.PI/2-Math.PI/12;return {x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a)};});
}
type Edge={a:TablePoint;nx:number;ny:number};
const cached=new WeakMap<readonly TablePoint[],Edge[]>();
function sides(polygon:readonly TablePoint[]){
 const old=cached.get(polygon);if(old)return old;
 const center=polygon.reduce((p,q)=>({x:p.x+q.x/polygon.length,y:p.y+q.y/polygon.length}),{x:0,y:0});
 const edges=polygon.map((a,i)=>{
   const b=polygon[(i+1)%polygon.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
   let nx=-dy/len,ny=dx/len;
   if((center.x-a.x)*nx+(center.y-a.y)*ny<0){nx=-nx;ny=-ny;}
   return {a,nx,ny};
 });
 cached.set(polygon,edges);return edges;
}
export function insideTable(p:TablePoint,polygon:readonly TablePoint[],margin=0){
 return sides(polygon).every(({a,nx,ny})=>(p.x-a.x)*nx+(p.y-a.y)*ny>=margin-1e-6);
}
export function containTablePoint(p:TablePoint,polygon:readonly TablePoint[],margin=0):TablePoint{
 let x=p.x,y=p.y;
 const edges=sides(polygon);
 for(let i=0;i<8;i++)for(const {a,nx,ny} of edges){
   const missing=margin-((x-a.x)*nx+(y-a.y)*ny);
   if(missing>0){x+=nx*missing;y+=ny*missing;}
 }
 return {x,y};
}
export type ContactExtent=number|((nx:number,ny:number)=>number);
type Body={position:{x:number;y:number;z:number};velocity:{x:number;y:number;z:number};aabbNeedsUpdate?:boolean;wakeUp?:()=>void};
/** Contact only at the real edge, never in an invisible approach band. */
export function softTableBoundary(body:Body,polygon:readonly TablePoint[]|undefined,extent:ContactExtent,height:number,_dt:number,_final=false,restitution=.22){
 if(!polygon?.length)return;
 let x=body.position.x,y=height-body.position.y,vx=body.velocity.x,vy=-body.velocity.y;
 const edges=sides(polygon);let touched=false;
 for(let pass=0;pass<4;pass++){
   let changed=false;
   for(const {a,nx,ny} of edges){
     const margin=Math.max(0,typeof extent==='number'?extent:extent(nx,ny));
     const distance=(x-a.x)*nx+(y-a.y)*ny-margin;
     if(distance>=-1e-7)continue;
     x-=distance*nx;y-=distance*ny;changed=touched=true;
     const vn=vx*nx+vy*ny;
     if(vn<0){vx-=(1+restitution)*vn*nx;vy-=(1+restitution)*vn*ny;}
   }
   if(!changed)break;
 }
 if(touched){body.position.x=x;body.position.y=height-y;body.aabbNeedsUpdate=true;body.wakeUp?.();}
 body.velocity.x=vx;body.velocity.y=-vy;
}
export function screenPolygon(b:{left:number;right:number;top:number;bottom:number}):TablePoint[]{
 return [{x:b.left,y:b.top},{x:b.right,y:b.top},{x:b.right,y:b.bottom},{x:b.left,y:b.bottom}];
}
export function rotatedContactExtent(vertices:readonly {x:number;y:number;z:number}[],q:{x:number;y:number;z:number;w:number}){
 const {x,y,z,w}=q,xx=1-2*(y*y+z*z),xy=2*(x*y-z*w),xz=2*(x*z+y*w),
 yx=2*(x*y+z*w),yy=1-2*(x*x+z*z),yz=2*(y*z-x*w);
 const projected=vertices.map(v=>({x:xx*v.x+xy*v.y+xz*v.z,y:-(yx*v.x+yy*v.y+yz*v.z)}));
 return (nx:number,ny:number)=>{let max=0;for(const v of projected)max=Math.max(max,-v.x*nx-v.y*ny);return max;};
}
export function coinContactExtent(radius:number,thickness:number,q:{x:number;y:number;z:number;w:number}){
 const ax=2*(q.x*q.z+q.y*q.w),ay=-2*(q.y*q.z-q.x*q.w);
 return (nx:number,ny:number)=>{const a=Math.min(1,Math.abs(nx*ax+ny*ay));return radius*Math.sqrt(Math.max(0,1-a*a))+thickness*.5*a;};
}
