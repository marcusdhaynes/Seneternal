/** Shared physical score-counter dimensions, in tabletop units. */
export const SCORE_ORB_RADIUS=40;
export const SCORE_ORB_CENTER_Z=89;
export const SCORE_ORB_MIN_RADIUS_PX=17;
export const SCORE_PLINTH_HALF_DEPTH=23;

/** Physical divider depth/height in the locked battlefield's CSS plane. */
export const DUEL_WALL_DEPTH=16;
export const DUEL_WALL_HEIGHT=20;

/** A small, zoom-aware magnet, bounded in both physical and screen space.
 * At distant viewpoints the world cap prevents long-distance snapping. */
export function isScoreHomeDrop(point:{x:number;y:number},home:{x:number;y:number},project:(p:{x:number;y:number})=>{x:number;y:number}|null):boolean{
 const distance=Math.hypot(point.x-home.x,point.y-home.y);
 if(!Number.isFinite(distance)||distance>48)return false;
 if(distance<=24)return true;
 const a=project(point),b=project(home);
 return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y)<=22;
}
