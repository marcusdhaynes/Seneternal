// Shared screen-space geometry for merge, draw and stack controls only.
// The independent camera controls intentionally retain their own sizing.
export const TABLE_MEDALLION_DIAMETER=40;
const RADIUS=TABLE_MEDALLION_DIAMETER/2;
const SPACING=TABLE_MEDALLION_DIAMETER+4;
const MIN_DISTANCE_SQUARED=(SPACING-.001)**2;
type Point={x:number;y:number};
// Bounded, precomputed candidates: no trig, unbounded viewport scans or
// quadratic global comparisons in the animation-frame placement path.
const NEARBY:Point[]=[];
for(let ring=1;ring<=6;ring++){
 const n=ring*8;
 for(let i=0;i<n;i++){
  const angle=i*2*Math.PI/n;
  NEARBY.push({x:Math.cos(angle)*ring*SPACING,y:Math.sin(angle)*ring*SPACING});
 }
}
export class TableMedallionLayout{
 private cells=new Map<number,Point[]>();
 private columns=1;
 private width=0;private height=0;
 reset(width:number,height:number){
  this.cells.clear();this.width=width;this.height=height;
  this.columns=Math.ceil(width/SPACING)+3;
 }
 private cell(x:number,y:number){return (y+1)*this.columns+x+1;}
 private clamp(p:Point):Point{
  return {x:Math.max(RADIUS,Math.min(this.width-RADIUS,p.x)),y:Math.max(RADIUS,Math.min(this.height-RADIUS,p.y))};
 }
 private clear(p:Point){
  const x=Math.floor(p.x/SPACING),y=Math.floor(p.y/SPACING);
  for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
   const bucket=this.cells.get(this.cell(i,j));
   if(bucket?.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<MIN_DISTANCE_SQUARED))return false;
  }
  return true;
 }
 private reserve(p:Point){
  const key=this.cell(Math.floor(p.x/SPACING),Math.floor(p.y/SPACING));
  const bucket=this.cells.get(key);
  if(bucket)bucket.push(p);else this.cells.set(key,[p]);
  return p;
 }
 // Preserve any unobstructed anchor. At dense piles/low camera zoom,
 // nudge only conflicting controls to the nearest available local slot.
 // Off-table anchors remain off-table during panning.
 place(anchor:Point):Point{
  if(!Number.isFinite(anchor.x+anchor.y)||anchor.x < -RADIUS || anchor.y < -RADIUS ||
    anchor.x > this.width+RADIUS || anchor.y > this.height+RADIUS ||
    this.width<TABLE_MEDALLION_DIAMETER || this.height<TABLE_MEDALLION_DIAMETER)return anchor;
  const center=this.clamp(anchor);
  if(this.clear(center))return this.reserve(center);
  for(const delta of NEARBY){
   const p=this.clamp({x:center.x+delta.x,y:center.y+delta.y});
   if(this.clear(p))return this.reserve(p);
  }
  // At extreme densities a finite viewport cannot display all controls
  // without overlap. Never scan indefinitely or move controls arbitrarily
  // far from their cards just to find a free pixel.
  return this.reserve(center);
 }
}
