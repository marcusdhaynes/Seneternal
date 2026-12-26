import {projectTablePoint3D,type TableProjection} from './tableCameraProjection.ts';
type Point={x:number;y:number};
type Bounds={left:number;right:number;top:number;bottom:number};
export type ScorePolygon={points:Point[];bounds:Bounds};
type Frame={version:number;polygons:ScorePolygon[]};
const frames=new WeakMap<HTMLElement,Frame>();
export const scoreOcclusionFrame=(host:HTMLElement)=>frames.get(host);
export function setScoreOcclusionFrame(host:HTMLElement,polygons:ScorePolygon[]){
 frames.set(host,{version:(frames.get(host)?.version??0)+1,polygons});
}
export const clearScoreOcclusionFrame=(host:HTMLElement)=>frames.delete(host);
export function polygonBounds(points:Point[]):Bounds{return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};}
export function polygonHull(points:Point[]):Point[]{
 const sorted=points.filter(p=>Number.isFinite(p.x+p.y)).sort((a,b)=>a.x-b.x||a.y-b.y);
 if(sorted.length<3)return sorted;
 const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const half=(list:Point[])=>{const out:Point[]=[];for(const p of list){while(out.length>=2&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);}out.pop();return out;};
 return [...half(sorted),...half(sorted.slice().reverse())];
}
const overlaps=(a:Bounds,b:Bounds)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
type Affine=readonly [number,number,number,number,number,number];
/** Convert the actual score silhouette in screen pixels back to card-local
 * artwork coordinates. CSS mask only the occluded pixels of CORS fallback
 * artwork; unaffected cards and native texture cards are never touched. */
export function scoreCardMask(projection:TableProjection,affine:Affine,z:number,width:number,height:number,polygons:readonly ScorePolygon[]):string{
 const [ax,ay,bx,by,tx,ty]=affine,m=projection.matrix3D;
 const world=(x:number,y:number)=>projectTablePoint3D(projection,ax*x+bx*y+tx,ay*x+by*y+ty,z);
 const corners=[world(0,0),world(width,0),world(width,height),world(0,height)];
 if(corners.some(p=>!Number.isFinite(p.x+p.y)))return '';
 const bounds=polygonBounds(corners),visible=polygons.filter(p=>overlaps(bounds,p.bounds));
 if(!visible.length)return '';
 const a=m[0]*ax+m[4]*ay,b=m[0]*bx+m[4]*by,c=m[0]*tx+m[4]*ty+m[8]*z+m[12];
 const d=m[1]*ax+m[5]*ay,e=m[1]*bx+m[5]*by,f=m[1]*tx+m[5]*ty+m[9]*z+m[13];
 const g=m[3]*ax+m[7]*ay,h=m[3]*bx+m[7]*by,i=m[3]*tx+m[7]*ty+m[11]*z+m[15];
 const inv=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
 const local=(p:Point)=>{const w=inv[6]*p.x+inv[7]*p.y+inv[8];return {x:(inv[0]*p.x+inv[1]*p.y+inv[2])/w,y:(inv[3]*p.x+inv[4]*p.y+inv[5])/w};};
 const cutouts=visible.map(p=>p.points.map(local)).filter(p=>p.every(v=>Number.isFinite(v.x+v.y))).map(p=>'<polygon fill="black" points="'+p.map(v=>v.x.toFixed(2)+','+v.y.toFixed(2)).join(' ')+'"/>').join('');
 if(!cutouts)return '';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><mask id="m" maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white"/>'+cutouts+'</mask><rect width="100%" height="100%" fill="white" mask="url(#m)"/></svg>';
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
