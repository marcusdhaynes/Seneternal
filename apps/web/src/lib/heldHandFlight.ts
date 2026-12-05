/** Game-engine flight choreography for private hand cards, presented by
 * the independent browser compositor rather than the expensive 3D scene. */
export type HandFlightPose={x:number;y:number;angle:number;scale:number};
export type HandFlightCard={id:string;from:HandFlightPose;to:HandFlightPose;handX:number};
export type HandFlightTrack=HandFlightCard&{delay:number;duration:number};
export const HAND_FLIGHT_MS=480;
export function planHandFlight(cards:readonly HandFlightCard[],collapse:boolean):HandFlightTrack[]{
 const ordered=[...cards].sort((a,b)=>(collapse?b.handX-a.handX:a.handX-b.handX)||(collapse?b.id.localeCompare(a.id):a.id.localeCompare(b.id)));
 // Start the next card in approximately two frames. Cap the overall tail
 // so a large hand still feels like one gesture, never a long queue.
 const gap=Math.min(32,260/Math.max(1,ordered.length-1));
 return ordered.map((card,i)=>({...card,delay:i*gap,duration:HAND_FLIGHT_MS}));
}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function sampleHandFlight(track:HandFlightTrack,elapsed:number):HandFlightPose{
 const {from,to}=track;
 const u=(elapsed-track.delay)/track.duration;
 if(u<=0)return {...from};
 if(u>=1)return {...to};
 // Symmetric quintic easing has zero velocity and acceleration at both ends.
 // The separate arc envelope adds lift and banking only during travel.
 const t=u*u*u*(10+u*(-15+6*u));
 const envelope=Math.sin(Math.PI*t)**2;
 const dx=to.x-from.x,dy=to.y-from.y;
 const distance=Math.hypot(dx,dy);
 const lift=Math.min(84,distance*.115);
 const bank=Math.sign(dx)*Math.min(19,Math.abs(dx)*.052);
 return {x:mix(from.x,to.x,t),y:mix(from.y,to.y,t)-lift*envelope,
  angle:mix(from.angle,to.angle,t)+bank*envelope,
  scale:mix(from.scale,to.scale,t)};
}
export function handFlightTransform(p:HandFlightPose):string{
 return `translate3d(${p.x}px,${p.y}px,0) translateX(-50%) rotate(${p.angle}deg) scale(${p.scale})`;
}

/** A visual clock may slow down under load, but it must never skip a flight.
 * At 60/120 Hz use real frame deltas. After a blocked frame, advance at
 * most 32 ms so staggered takeoffs, intermediate poses and landings are
 * actually presented instead of jumping straight to the destination. */
export function advanceHandFlightClock(elapsed:number,previous:number|undefined,now:number):number{
 if(previous===undefined)return elapsed;
 const delta=now-previous;
 return elapsed+(Number.isFinite(delta)?Math.max(0,Math.min(32,delta)):0);
}
