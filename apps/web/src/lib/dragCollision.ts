/** Deterministic swept tabletop dragging. No path planning or corner
 * teleporting: blocked inward motion is discarded while free tangential
 * pointer motion continues, exactly like sliding a coin along a book edge. */
export interface DragPoint {x:number;y:number}
export interface DragObstacle {left:number;top:number;right:number;bottom:number;radius:number}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const finite=(n:number)=>Number.isFinite(n);
const valid=(o:DragObstacle)=>[o.left,o.right,o.top,o.bottom,o.radius].every(finite)&&
  o.left<=o.right&&o.top<=o.bottom&&o.radius>=0;
export const CONTACT_CLEARANCE=.001;
const EPSILON=CONTACT_CLEARANCE;
/** Rounded-rectangle/disc contact; zero-size rectangles represent dice or coins. */
export function overlapsDragObstacle(p:DragPoint,o:DragObstacle):boolean{
  const nearX=clamp(p.x,o.left,o.right),nearY=clamp(p.y,o.top,o.bottom);
  const dx=p.x-nearX,dy=p.y-nearY;
  return dx*dx+dy*dy<(o.radius+EPSILON)**2-1e-7;
}
const free=(p:DragPoint,obstacles:readonly DragObstacle[])=>
  !obstacles.some(o=>overlapsDragObstacle(p,o));
/** Old overlapping saved positions are separated once, by the minimum
 * correction. A drag never repeatedly replans or snaps to distant corners. */
function depenetrate(start:DragPoint,obstacles:readonly DragObstacle[]):DragPoint{
  let p={...start};
  for(let attempt=0;attempt<obstacles.length*2+2;attempt++){
    const o=obstacles.find(ob=>overlapsDragObstacle(p,ob));
    if(!o)break;
    const x=clamp(p.x,o.left,o.right),y=clamp(p.y,o.top,o.bottom);
    const dx=p.x-x,dy=p.y-y,len=Math.hypot(dx,dy);
    if(len>1e-6){
      const push=o.radius+EPSILON+.0001-len;
      p={x:p.x+dx/len*push,y:p.y+dy/len*push};
    }else{
      const edges=[
        {x:o.left-o.radius-EPSILON-.0001,y:p.y},
        {x:o.right+o.radius+EPSILON+.0001,y:p.y},
        {x:p.x,y:o.top-o.radius-EPSILON-.0001},
        {x:p.x,y:o.bottom+o.radius+EPSILON+.0001}];
      // Stable order breaks ties consistently instead of oscillating.
      edges.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
      p=edges[0];
    }
  }
  return p;
}
/** Continuous collision checking on each short pointer step. No A* detours,
 * no implicit momentum, and no sudden travel to the far side of an obstacle.
 * Users guide objects around solid items by actually dragging around them. */
export function slideDrag(start:DragPoint,target:DragPoint,raw:readonly DragObstacle[],
  maxTravel=1800):DragPoint{
  if(![start.x,start.y,target.x,target.y].every(finite))return {...start};
  const obstacles=raw.filter(valid);
  if(!obstacles.length)return {...target};
  let p=depenetrate(start,obstacles);
  const dx=target.x-p.x,dy=target.y-p.y,dist=Math.hypot(dx,dy);
  if(dist<.00001)return p;
  const distance=Math.min(dist,Math.max(0,maxTravel));
  if(distance<.00001)return p;
  const goal={x:p.x+dx*distance/dist,y:p.y+dy*distance/dist};
  const steps=Math.max(1,Math.ceil(distance/1.25));
  const increment={x:(goal.x-p.x)/steps,y:(goal.y-p.y)/steps};
  for(let i=0;i<steps;i++){
    const whole={x:p.x+increment.x,y:p.y+increment.y};
    if(free(whole,obstacles)){p=whole;continue;}
    // Resolve the final fraction of the movement to physical contact.
    const approach=(from:DragPoint,to:DragPoint):DragPoint=>{
      if(free(to,obstacles))return to;
      let lo=0,hi=1;
      for(let n=0;n<16;n++){
        const t=(lo+hi)/2,q={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
        if(free(q,obstacles))lo=t;else hi=t;
      }
      return {x:from.x+(to.x-from.x)*lo,y:from.y+(to.y-from.y)*lo};
    };
    p=approach(p,whole);
    const xFirst=Math.abs(increment.x)>=Math.abs(increment.y);
    p=approach(p,xFirst?{x:whole.x,y:p.y}:{x:p.x,y:whole.y});
    p=approach(p,xFirst?{x:p.x,y:whole.y}:{x:whole.x,y:p.y});
  }
  return p;
}
export const bookAgainstDie=(die:DragPoint,radius:number,halfWidth:number,halfHeight:number):DragObstacle=>({
  left:die.x-halfWidth,right:die.x+halfWidth,
  top:die.y-halfHeight,bottom:die.y+halfHeight,radius
});
export const dieAgainstBook=(book:{left:number;right:number;top:number;bottom:number},radius:number):DragObstacle=>({
  ...book,radius
});
export const dieAgainstDie=(die:DragPoint,radius:number):DragObstacle=>({
  left:die.x,right:die.x,top:die.y,bottom:die.y,radius
});

/** Actual visible coin face (34px), excluding shadow and hover magnification. */
export const coinContactRadius=(size:number)=>17*1.08*Math.max(.75,Math.min(1.3,size));
export const drawerCoinScale=(size:number)=>Math.min(.72,.68/Math.max(.75,Math.min(1.3,size)));
/** The generator is stationary; only its newly spawned clone may exit
 * its own footprint. Once separated, it becomes an ordinary obstacle. */
export function leavingCoinSource(clone:DragPoint,source:DragPoint,cloneRadius:number,sourceRadius:number){
 return Math.hypot(clone.x-source.x,clone.y-source.y)<cloneRadius+sourceRadius+.001;
}
export const dieContactRadius=(sides:number)=>sides===2?13.4:sides===100?14:13.7;

/** A soft detent on the physical wall, with swept entry detection. A
 * fast pointer sample cannot skip contact, and stationary samples do
 * not push through. Continued normal movement releases the detent. */
export interface SoftWallContact {side?:-1|1;hit?:boolean;firstDepth?:number;passed?:boolean}
export function softWallDrag(from:DragPoint,target:DragPoint,centerY:number,halfDepth:number,footprint:number,pressure:number,contact:SoftWallContact):DragPoint{
 if(![from.y,target.x,target.y,centerY,halfDepth,footprint,pressure].every(Number.isFinite)||halfDepth<=0||pressure<=0)return target;
 const reach=halfDepth+Math.max(0,footprint);
 if(contact.side===undefined||(from.y-centerY)*contact.side<-reach-.001){
  contact.side=from.y>=centerY?1:-1;
  contact.hit=false;contact.firstDepth=undefined;contact.passed=false;
 }
 const side=contact.side,entry=centerY+side*reach;
 const penetration=(entry-target.y)*side;
 if(penetration<=0){contact.hit=false;contact.firstDepth=undefined;contact.passed=false;return target;}
 if(contact.passed)return target;
 // A drag that starts inside the wall should be allowed to leave its
 // original side, without a sudden jump backwards to the contact face.
 const startingDepth=Math.max(0,(entry-from.y)*side);
 if(!contact.hit){
  if(startingDepth>0&&penetration<=startingDepth)return target;
  contact.hit=true;contact.firstDepth=Math.max(startingDepth,penetration);
  const actual=Math.max(startingDepth,Math.min(pressure*.06,penetration*.06));
  return {x:target.x,y:entry-side*actual};
 }
 const first=contact.firstDepth??0;
 const extra=Math.max(0,penetration-first);
 if(Math.abs(penetration-first)<1e-9)return {x:target.x,y:from.y};
 const threshold=pressure+Math.min(first,pressure)*.25;
 // Even if the pointer jumped completely across on the first sample,
 // a small additional deliberate push breaks through.
 const pushNeeded=first>pressure*2?Math.min(60,pressure*.65):threshold;
 if(extra>=pushNeeded){contact.passed=true;return target;}
 const actual=Math.max(startingDepth,Math.min(penetration*.10,pressure*.16));
 return {x:target.x,y:entry-side*actual};
}
