/** Advance physics on the first displayed frame, never paint a stopped pose.
 * Bound initial motion to 33 ms even after a slow renderer setup: the first
 * visible position must remain near the actual release point. */
export function initialFlightStep(releasedAt:number,readyAt:number){
 return Math.max(1/120,Math.min(1/30,(readyAt-releasedAt)/1000));
}

/** Track actually integrated rigid-body time, not time lost to GPU stalls.
 * The 240Hz fixed step remains unchanged; catch up at most 100ms per paint. */
export const FLIGHT_STEP=1/240;
export function advanceFlightPhysics(world:{stepnumber:number;step:(dt:number,elapsed:number,maxSubSteps:number)=>void},wallSeconds:number){
 const dt=Math.max(0,Math.min(.1,wallSeconds));
 const before=world.stepnumber;
 world.step(FLIGHT_STEP,dt,24);
 return (world.stepnumber-before)*FLIGHT_STEP;
}
