/** A soft, zoom-rate-independent alignment bias in screen pixels.
 * A wide approach window fades continuously to zero; outside it the
 * pointer remains the exact zoom anchor. No snapping on zoom-out or pan. */
export function playmatZoomAssist(width:number,height:number,centerX:number,centerY:number,ratio:number,onMat:boolean){
 if(width<=0||height<=0||!Number.isFinite(ratio)||ratio<=1)return {x:0,y:0};
 const strength=Math.min(.14,1-Math.exp(-Math.log(ratio)*.48));
 const axis=(delta:number,range:number)=>{
   const proximity=Math.max(0,1-Math.abs(delta)/range);
   return proximity===0||delta===0?0:delta*strength*proximity*proximity;
 };
 return {x:axis(width/2-centerX,width*.25),y:onMat?axis(height/2-centerY,height*.30):0};
}

/** A small perimeter tolerance includes the felt border and corner controls,
 * without claiming zooms over an adjacent opponent's playmat. */
export function ownMatZoomIntent(localX:number,localY:number,matWidth:number,matHeight:number){
 return matWidth>0&&matHeight>0&&Math.abs(localX)<=matWidth*.56&&Math.abs(localY)<=matHeight*.56;
}
/** Exact screen-center correction at the current zoom, independent of seat. */
export function centeredMatPan(width:number,height:number,centerX:number,centerY:number,panX:number,panY:number){
 return {panX:panX+width/2-centerX,panY:panY+height/2-centerY};
}
