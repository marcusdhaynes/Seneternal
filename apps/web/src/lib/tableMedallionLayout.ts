// Merge, draw and stack controls follow the actual local tabletop/card
// projection while retaining an undistorted circular screen-space target.
// Eye/Castle retain their separate fixed sizing contract.
import {projectTablePoint3D,type TableProjection} from './tableCameraProjection.ts';
export const TABLE_MEDALLION_DIAMETER=40;
export const MIN_TABLE_MEDALLION_DIAMETER=24;
const MAX_TABLE_MEDALLION_DIAMETER=220;
const GAP=4,CELL_SIZE=64;
type Point={x:number;y:number};
type Placed=Point&{radius:number};
type Basis=readonly [number,number,number,number];
/** The scale is relative to the view's canonical fit, not raw world units. */
export function tableMedallionDiameter(scale:number,width:number,height:number):number{
 // Keep touch targets accessible in overview and prevent extreme closeups
 // from consuming over a third of the smaller viewport dimension.
 const limit=Math.max(TABLE_MEDALLION_DIAMETER,Math.min(MAX_TABLE_MEDALLION_DIAMETER,Math.min(width,height)/3));
 return Math.round(Math.min(limit,Math.max(MIN_TABLE_MEDALLION_DIAMETER,TABLE_MEDALLION_DIAMETER*(Number.isFinite(scale)?Math.max(0,scale):1)))*10)/10;
}
export function projectedMedallionScale(projection:TableProjection|null|undefined,p:Point,z:number,basis:Basis):number{
 const [ax,ay,bx,by]=basis;
 let u={x:ax,y:ay},v={x:bx,y:by};
 if(projection){
  const center=projectTablePoint3D(projection,p.x,p.y,z);
  const right=projectTablePoint3D(projection,p.x+ax,p.y+ay,z);
  const down=projectTablePoint3D(projection,p.x+bx,p.y+by,z);
  u={x:right.x-center.x,y:right.y-center.y};v={x:down.x-center.x,y:down.y-center.y};
 }
 // Largest local screen magnification, invariant under card rotation;
 // a circular control stays readable instead of collapsing into the
 // foreshortened axis of a nearly horizontal table.
 const a=u.x*u.x+u.y*u.y,b=v.x*v.x+v.y*v.y,c=u.x*v.x+u.y*v.y;
 return Math.sqrt(Math.max(0,(a+b+Math.hypot(a-b,2*c))/2));
}
// Bounded, deterministic candidate directions. Multiple radii can share
// the same layout without fixed-size grid assumptions.
const NEARBY:{x:number;y:number;ring:number}[]=[];
for(let ring=1;ring<=6;ring++){
 const n=ring*8;
 for(let i=0;i<n;i++){
  const angle=i*2*Math.PI/n;
  NEARBY.push({x:Math.cos(angle),y:Math.sin(angle),ring});
 }
}
export class TableMedallionLayout{
 private cells=new Map<number,Placed[]>();
 private columns=1;
 private width=0;private height=0;private largestRadius=0;
 reset(width:number,height:number){
  this.cells.clear();this.width=width;this.height=height;this.largestRadius=0;
  this.columns=Math.ceil(width/CELL_SIZE)+3;
 }
 private cell(x:number,y:number){return (y+1)*this.columns+x+1;}
 private clamp(p:Point,radius:number):Point{
  return {x:Math.max(radius,Math.min(this.width-radius,p.x)),y:Math.max(radius,Math.min(this.height-radius,p.y))};
 }
 private clear(p:Point,radius:number){
  const x=Math.floor(p.x/CELL_SIZE),y=Math.floor(p.y/CELL_SIZE);
  const range=Math.ceil((radius+this.largestRadius+GAP)/CELL_SIZE);
  for(let j=Math.max(0,y-range);j<=Math.min(Math.ceil(this.height/CELL_SIZE),y+range);j++)
   for(let i=Math.max(0,x-range);i<=Math.min(Math.ceil(this.width/CELL_SIZE),x+range);i++){
    const bucket=this.cells.get(this.cell(i,j));
    if(bucket?.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<(radius+q.radius+GAP-.001)**2))return false;
   }
  return true;
 }
 private reserve(p:Point,radius:number){
  const key=this.cell(Math.floor(p.x/CELL_SIZE),Math.floor(p.y/CELL_SIZE));
  const bucket=this.cells.get(key),placed={...p,radius};
  if(bucket)bucket.push(placed);else this.cells.set(key,[placed]);
  this.largestRadius=Math.max(this.largestRadius,radius);
  return p;
 }
 // Preserve unobstructed anchors; resolve only real mixed-radius conflicts.
 // Off-table anchors remain off-table. Bounded fallback maintains access
 // under pathological densities/very small screens.
 place(anchor:Point,diameter=TABLE_MEDALLION_DIAMETER):Point{
  const radius=diameter/2;
  if(!Number.isFinite(anchor.x+anchor.y)||anchor.x < -radius || anchor.y < -radius ||
    anchor.x > this.width+radius || anchor.y > this.height+radius ||
    this.width<diameter || this.height<diameter)return anchor;
  const center=this.clamp(anchor,radius);
  if(this.clear(center,radius))return this.reserve(center,radius);
  const spacing=diameter+GAP;
  for(const delta of NEARBY){
   const d=delta.ring*spacing+Math.max(0,this.largestRadius-radius);
   const p=this.clamp({x:center.x+delta.x*d,y:center.y+delta.y*d},radius);
   if(this.clear(p,radius))return this.reserve(p,radius);
  }
  return this.reserve(center,radius);
 }
}
