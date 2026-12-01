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
type Body={position:{x:number;y:number;z:number};velocity:{x:number;y:number;z:number};aabbNeedsUpdate?:boolean;wakeUp?:()=>void};
/** Damped edge contact, applied to rolling bodies only; dragging is free. */
export function softTableBoundary(body:Body,polygon:readonly TablePoint[]|undefined,radius:number,height:number,dt:number,final=false){
 if(!polygon?.length)return;
 const r=Math.max(0,radius),band=Math.max(5,Math.min(30,r*.8));
 const x=body.position.x,y=height-body.position.y;
 let vx=body.velocity.x,vy=-body.velocity.y;
 for(const {a,nx,ny} of sides(polygon)){
   const distance=(x-a.x)*nx+(y-a.y)*ny-r;
   const vn=vx*nx+vy*ny;
   if(distance<0&&vn<0){vx-=1.22*vn*nx;vy-=1.22*vn*ny;}
   else if(!final&&distance<band&&vn<0){
     const gain=Math.min(1,Math.max(0,(band-distance)/band)*Math.max(0,dt)*18);
     vx-=vn*gain*nx;vy-=vn*gain*ny;
   }
 }
 if(!insideTable({x,y},polygon,r)){
   const safe=containTablePoint({x,y},polygon,r);
   body.position.x=safe.x;body.position.y=height-safe.y;body.aabbNeedsUpdate=true;body.wakeUp?.();
 }
 body.velocity.x=vx;body.velocity.y=-vy;
}
