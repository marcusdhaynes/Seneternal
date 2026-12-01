/** Advance physics on the first displayed frame, never paint a stopped pose. */
export function initialFlightStep(releasedAt:number,readyAt:number){
 return Math.max(1/120,Math.min(1/30,(readyAt-releasedAt)/1000));
}
