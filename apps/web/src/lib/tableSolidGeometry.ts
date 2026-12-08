import type {CameraPoint} from './tableCameraProjection';

/** The overhead design is authoritative. Only dimensions invisible in
 * overhead mode (the vertical timber construction) are introduced here.
 * 62 tabletop units correspond to the width of one standard card. */
export function tablePhysicalDimensions(scale:number){
 return {depth:104*scale,floorDepth:680*scale,railDepth:36*scale};
}
type V=[number,number,number];
export type PhysicalPart={start:number;count:number};
export function buildNativeTableGeometry(points:readonly CameraPoint[],height:number,depth:number,floorDepth:number,tilePixels:number){
 const positions:number[]=[],uv:number[]=[],colors:number[]=[],top:number[]=[];
 const supports:PhysicalPart[]=[];let apron:PhysicalPart={start:0,count:0};
 if(points.length<3||!(floorDepth>depth&&depth>0&&tilePixels>0))return {positions,uv,colors,top,legs:0,apron,supports};
 const center=points.reduce((p,v)=>({x:p.x+v.x/points.length,y:p.y+v.y/points.length}),{x:0,y:0});
 const radius=Math.hypot(points[0].x-center.x,points[0].y-center.y);
 const vertex=(p:CameraPoint,z:number):V=>[p.x,height-p.y,z];
 const inset=(p:CameraPoint,factor:number)=>({x:center.x+(p.x-center.x)*factor,y:center.y+(p.y-center.y)*factor});
 const shade=(a:CameraPoint,b:CameraPoint,base:number)=>{
  const x=(a.x+b.x)/2-center.x,y=(a.y+b.y)/2-center.y;
  return base*(.71+.24*Math.max(0,(-x-y)/(Math.max(.0001,Math.hypot(x,y))*Math.SQRT2)));
 };
 const quad=(a:V,b:V,c:V,d:V,u:number,v:number,dy:number,brightness:number)=>{
  positions.push(...a,...b,...c,...a,...c,...d);
  uv.push(u,0,v,0,v,dy,u,0,v,dy,u,dy);
  for(let j=0;j<6;j++)colors.push(brightness,brightness,brightness);
 };
 const ring=(from:number,to:number,z1:number,z2:number,base:number)=>{
  let run=0;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   const len=Math.hypot(b.x-a.x,b.y-a.y);
   quad(vertex(inset(a,from),z1),vertex(inset(b,from),z1),vertex(inset(b,to),z2),vertex(inset(a,to),z2),run/tilePixels,(run+len)/tilePixels,Math.max(.01,Math.abs(z1-z2)/tilePixels),shade(a,b,base));
   run+=len;
  }
 };
 // Close both ends of every timber volume. The upper cap is under the
 // original separately textured felt/rim; the underside is actual wood.
 const cap=(pts:readonly CameraPoint[],z:number,brightness:number,reverse=false)=>{
  for(let i=1;i<pts.length-1;i++){
   const tri=reverse?[pts[0],pts[i+1],pts[i]]:[pts[0],pts[i],pts[i+1]];
   for(const p of tri){positions.push(...vertex(p,z));uv.push((p.x-center.x)/tilePixels,(p.y-center.y)/tilePixels);colors.push(brightness,brightness,brightness);}
  }
 };
 // Exact existing outline at the top, followed by a narrow chamfer,
 // rounded-looking timber fascia, recessed apron and lower molding.
 ring(1,.997,0,-depth*.10,1);
 ring(.997,.993,-depth*.10,-depth*.33,.96);
 ring(.993,.973,-depth*.33,-depth*.40,.88);
 ring(.973,.967,-depth*.40,-depth*.94,.79);
 ring(.967,.958,-depth*.94,-depth,.70);
 for(let i=1;i<points.length-1;i++)top.push(...vertex(points[0],0),...vertex(points[i],0),...vertex(points[i+1],0));
 cap(points,0,.82);
 cap(points.map(p=>inset(p,.958)),-depth,.55,true);
 apron={start:0,count:positions.length/3};
 // Supports are inset from the original footprint. Their cross-sections
 // taper toward the floor, and use the same selected rim material.
 const legs=Math.min(6,Math.floor(points.length/2));
 for(let i=0;i<legs;i++){
  const start=positions.length/3;
  const a=points[Math.floor(i*points.length/legs)],b=points[(Math.floor(i*points.length/legs)+1)%points.length];
  const at=inset({x:(a.x+b.x)/2,y:(a.y+b.y)/2},.73);
  const angle=Math.atan2(at.y-center.y,at.x-center.x);
  const rx=Math.cos(angle),ry=Math.sin(angle),tx=-ry,ty=rx;
  const cross=(factor:number,offset:number)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([r,t])=>({x:at.x+rx*(r*radius*.045*factor+offset)+tx*t*radius*.049*factor,y:at.y+ry*(r*radius*.045*factor+offset)+ty*t*radius*.049*factor}));
  const rings=[{z:-depth*.88,p:cross(1.13,0)},{z:-depth*1.05,p:cross(1,0)},{z:-floorDepth*.93,p:cross(.72,-radius*.012)},{z:-floorDepth,p:cross(.79,-radius*.012)}];
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<4;j++){
   const n=(j+1)%4,A=rings[k],B=rings[k+1],p=A.p[j],q=A.p[n];
   const len=Math.hypot(q.x-p.x,q.y-p.y);
   quad(vertex(p,A.z),vertex(q,A.z),vertex(B.p[n],B.z),vertex(B.p[j],B.z),0,len/tilePixels,Math.abs(A.z-B.z)/tilePixels,shade(p,q,.82));
  }
  cap(rings[0].p,rings[0].z,.82);
  cap(rings[rings.length-1].p,-floorDepth,.46,true);
  supports.push({start,count:positions.length/3-start});
 }
 return {positions,uv,colors,top,legs,apron,supports};
}
