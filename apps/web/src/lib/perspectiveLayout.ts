/** Invertible seat-to-display projection. The canonical world coordinates
 * never change when the local camera switches between views. */
export type CameraPoint={x:number;y:number};
export type SeatPose=CameraPoint&{angle:number};
export function mapSeatPoint(point:CameraPoint,from:SeatPose,to:SeatPose):CameraPoint{
  const dx=point.x-from.x,dy=point.y-from.y,delta=to.angle-from.angle;
  const c=Math.cos(delta),s=Math.sin(delta);
  return {x:to.x+dx*c-dy*s,y:to.y+dx*s+dy*c};
}
export function choosePerspectiveOpponent(seat:number,players:readonly number[],occupied:readonly number[]):number{
  const valid=(n:number)=>Number.isInteger(n)&&n>=0&&n<12&&n!==seat;
  const candidates=[...new Set([...players.filter(valid),...occupied.filter(valid)])];
  // Prefer a registered opponent, then any other occupied seat, otherwise
  // display an empty mat across from the local player.
  return candidates[0]??((seat+6)%12);
}
export function perspectiveSeatPose(seat:number,localSeat:number,matHeight:number):SeatPose{
  return {x:0,y:(seat===localSeat?1:-1)*(matHeight/2+18),angle:seat===localSeat?0:Math.PI};
}
