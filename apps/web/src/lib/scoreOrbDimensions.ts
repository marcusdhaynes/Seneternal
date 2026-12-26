/** Shared physical score-counter dimensions, in tabletop units. */
export const SCORE_ORB_RADIUS=40;
export const SCORE_ORB_CENTER_Z=89;
export const SCORE_ORB_MIN_RADIUS_PX=17;
export const SCORE_PLINTH_HALF_DEPTH=23;

/** In a locked matchup, the inward top edge is backed by the wall.
 * Saved or pointer positions must remain entirely on their own side.
 * Preserve sideways and outward positions and never alter stored presets. */
export function clampBattleScorePosition(point:{x:number;y:number},matHeight:number){
 return {x:point.x,y:Math.max(-matHeight/2-SCORE_PLINTH_HALF_DEPTH,point.y)};
}


/** Physical divider depth/height in the locked battlefield's CSS plane. */
export const DUEL_WALL_DEPTH=16;
export const DUEL_WALL_HEIGHT=20;

/** Docking uses the actual projected counter center plus a bounded
 * physical ellipse. A retained magnet has a slightly wider exit zone
 * to avoid jitter at the edge while the pointer is held. */
export function isScoreHomeDrop(point:{x:number;y:number},home:{x:number;y:number},project:(p:{x:number;y:number})=>{x:number;y:number}|null,retained=false):boolean{
 const dx=point.x-home.x,dy=point.y-home.y,factor=retained?1.25:1;
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx/(104*factor),dy/(80*factor))>1)return false;
 if(Math.hypot(dx,dy)<=36*factor)return true;
 const a=project(point),b=project(home);
 return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y)<=46*factor;
}
