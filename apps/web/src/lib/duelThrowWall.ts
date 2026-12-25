import {DUEL_WALL_DEPTH} from './scoreOrbDimensions.ts';
export type DuelThrowWall={centerY:number;halfDepth:number};
/** CSS tabletop-plane coordinates, not the perspective screen projection. */
export function duelThrowWall(host:Pick<HTMLElement,'dataset'>,enabled=true):DuelThrowWall|undefined{
 if(!enabled||host.dataset.tableView!=='versus'||host.dataset.battleWallY===undefined)return;
 const centerY=Number(host.dataset.battleWallY),zoom=Number(host.dataset.battleWallZoom)||1;
 if(!Number.isFinite(centerY)||!Number.isFinite(zoom)||zoom<=0)return;
 return {centerY,halfDepth:DUEL_WALL_DEPTH*zoom/2};
}
/** More deliberate pointer pressure, but manually moving pieces across the wall stays possible. */
export const duelDragPressure=(zoom:number)=>Math.max(80,Math.min(160,120*zoom));
/** Capture the source side once; even a frame skipping the entire divider
 * cannot turn a crossing into a new valid side. A radius encloses all
 * tumbling corners and the wall is impenetrable at every throw altitude. */
export function throwWallLimit(wall:DuelThrowWall|undefined,sourceY:number,radius:number){
 if(!wall)return;
 const side=sourceY>=wall.centerY?1:-1;
 return {side,edge:wall.centerY+side*(wall.halfDepth+Math.max(0,radius)+.001)};
}
type Body={position:{y:number};velocity:{y:number};aabbNeedsUpdate?:boolean};
/** Cannon uses positive-up table Y; the public coordinates are positive-down.
 * Stop inward momentum, preserve tangential and vertical motion/rotation. */
export function stopAtThrowWall(body:Body,height:number,limit:ReturnType<typeof throwWallLimit>){
 if(!limit||(height-body.position.y-limit.edge)*limit.side>=0)return;
 body.position.y=height-limit.edge;
 if(body.velocity.y*limit.side>0)body.velocity.y=0;
 body.aabbNeedsUpdate=true;
}
export function limitThrowLanding(y:number,limit:ReturnType<typeof throwWallLimit>){
 if(!limit)return y;
 return limit.side>0?Math.max(y,limit.edge):Math.min(y,limit.edge);
}
