/** One authoritative throw-direction pipeline, shared by drawer dice and rerolls.
 * Pointer and simulation input are CSS pixels with positive Y downward.
 * The physics engine converts only the Y velocity to its positive-up axis. */
export interface DiePointerSample {x:number;y:number;t:number}
export interface DieReleaseGesture {
  dx:number;dy:number;durationMs:number;flick:boolean;
}
const finite=(n:number)=>Number.isFinite(n);
type PointerInput={clientX:number;clientY:number;timeStamp:number;nativeEvent?:unknown;getCoalescedEvents?:()=>readonly PointerInput[]};
export function pointerSampleTime(event:PointerInput){
 const native=event.nativeEvent;
 const t=native&&typeof native==='object'&&'timeStamp' in native&&typeof native.timeStamp==='number'?native.timeStamp:event.timeStamp;
 const now=performance.now();
 const converted=t>1e12?t-performance.timeOrigin:t;
 return Number.isFinite(converted)&&converted>=0&&Math.abs(converted-now)<60000?converted:now;
}
export function recordPointerSamples(history:DiePointerSample[],event:PointerInput){
 const samples=event.getCoalescedEvents?.()??[];
 for(const point of [...samples,event]){
   const t=pointerSampleTime(point),last=history[history.length-1];
   if(last&&t<last.t)continue;
   if(last&&t===last.t){last.x=point.clientX;last.y=point.clientY;continue;}
   history.push({x:point.clientX,y:point.clientY,t});
 }
 const end=history[history.length-1]?.t??0;
 while(history.length>2&&(history[1].t<end-180||history.length>128))history.shift();
}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));

/** Follow the LAST meaningful movement, not the full drag or an arbitrary
 * history timestamp. Once the hand reverses, older opposing samples must
 * not contribute to the launch direction. A stationary release is a drop. */
export function measureDieRelease(
  samples:readonly DiePointerSample[],release:{x:number;y:number},now:number
):DieReleaseGesture{
  const zero:DieReleaseGesture={dx:0,dy:0,durationMs:120,flick:false};
  if(!finite(now)||!finite(release.x)||!finite(release.y))return zero;
  const points=samples.filter(p=>finite(p.x)&&finite(p.y)&&finite(p.t)&&p.t<=now)
    .slice(-128);
  if(!points.length)return zero;
  const last=points[points.length-1];
  // Do not launch on stale momentum after the pointer has stopped.
  const releaseDelta=Math.hypot(release.x-last.x,release.y-last.y);
  if(now-last.t>100&&(releaseDelta<3||now-last.t>180))return zero;
  if(releaseDelta>.1){
    if(now===last.t)points[points.length-1]={x:release.x,y:release.y,t:now};
    else points.push({x:release.x,y:release.y,t:now});
  }
  let dx=0,dy=0,totalMs=0,lastDirection:{x:number;y:number}|null=null;
  let newestMotionAge=Infinity;
  // Accumulate subpixel/high-rate movements into a meaningful segment.
  let end=points[points.length-1];
  for(let i=points.length-2;i>=0;i--){
    const a=points[i],b=end;
    const sx=b.x-a.x,sy=b.y-a.y;
    const length=Math.hypot(sx,sy),dt=b.t-a.t;
    if(dt<=0||length<2||now-b.t>100)continue;
    end=a;
    if(!lastDirection){
      lastDirection={x:sx/length,y:sy/length};
      newestMotionAge=now-b.t;
    }else if((sx*lastDirection.x+sy*lastDirection.y)/length<.55){
      // A reversal or sharp turn defines a NEW throw direction.
      break;
    }
    if(now-a.t>180||totalMs>0&&now-a.t>115)break;
    dx+=sx;dy+=sy;totalMs+=dt;
    if(totalMs>=85)break;
  }
  const length=Math.hypot(dx,dy);
  const durationMs=clamp(totalMs,8,160);
  const speed=length/durationMs;
  if(lastDirection&&newestMotionAge<=110&&length>=5&&speed>=.18)
    return {dx,dy,durationMs,flick:true};
  // Coalesced events may deliver only the final large displacement.
  // Use the newest meaningful segment, not a stale full-drag vector.
  const endPoint=points[points.length-1];
  if(now-endPoint.t>110)return zero;
  for(let i=points.length-2;i>=0;i--){
    const a=points[i],age=endPoint.t-a.t;
    if(age>180)break;
    const x=endPoint.x-a.x,y=endPoint.y-a.y,len=Math.hypot(x,y);
    if(len<5)continue;
    const ms=clamp(age,8,160);
    if(len/ms>=.18)return {dx:x,dy:y,durationMs:ms,flick:true};
    break;
  }
  return zero;
}

export interface DieLaunchVelocity {
  x:number;y:number;z:number;
  spinX:number;spinY:number;spinZ:number;
}
/** Momentum always has a positive dot product with the user's final flick.
 * Random die orientation and collision responses happen AFTER launch, not
 * inside its direction vector. Gentle drops have no horizontal impulse. */
export function dieLaunchVelocity(
  aimX:number,aimY:number,durationMs:number,gentleDrop:boolean,throwDistance=100
):DieLaunchVelocity{
  const still:DieLaunchVelocity={x:0,y:0,z:0,spinX:0,spinY:0,spinZ:0};
  const length=Math.hypot(aimX,aimY);
  if(gentleDrop||!finite(length)||length<.5)return still;
  const distanceScale=Number.isFinite(throwDistance)?clamp(throwDistance,25,200)/100:1;
  const speed=clamp(length/Math.max(.035,Math.min(.24,durationMs/1000))*.68,110,790)*distanceScale;
  const nx=aimX/length,ny=-aimY/length;
  const spin=clamp(speed/46,5,19);
  return {x:nx*speed,y:ny*speed,z:135+speed*.22,
    spinX:ny*spin,spinY:-nx*spin,spinZ:0};
}
