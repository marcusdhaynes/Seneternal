/** One sleeved card is 0.42 tabletop units thick. The physical underlay
 * stands for all culled cards, not just the second visible proxy. */
export const CARD_THICKNESS=.42;
export const CARD_SURFACE=3.2;
export function nativeCardDepth(count:number,top:boolean,hasUnderlay:boolean){
 const total=Math.max(1,Math.floor(Number.isFinite(count)?count:1));
 const thickness=Math.min(CARD_THICKNESS,42/total);
 const layers=hasUnderlay?(top?1:Math.max(1,total-1)):total;
 const base=CARD_SURFACE+(hasUnderlay&&top?(total-1)*thickness:0);
 return {base,depth:layers*thickness,layers};
}
