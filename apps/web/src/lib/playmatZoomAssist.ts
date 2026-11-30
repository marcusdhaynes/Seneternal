/** A soft, zoom-rate-independent alignment bias in screen pixels.
 * A wide approach window fades continuously to zero; outside it the
 * pointer remains the exact zoom anchor. No snapping on zoom-out or pan. */
export function playmatZoomAssist(width:number,height:number,centerX:number,centerY:number,ratio:number,onMat:boolean){
 if(width<=0||height<=0||!Number.isFinite(ratio)||ratio<=1)return {x:0,y:0};
 // A confirmed own-mat gesture gets a continuous, visible correction
 // on both axes even if the playmat begins near the screen edge. The
 // gain depends on log zoom so high-resolution trackpads behave similarly.
 if(onMat){
   const gain=Math.min(.46,1-Math.exp(-Math.log(ratio)*1.65));
   return {x:(width/2-centerX)*gain,y:(height/2-centerY)*gain};
 }
 // Unconfirmed zooms retain the original very gentle horizontal assist.
 const strength=Math.min(.14,1-Math.exp(-Math.log(ratio)*.48));
 const delta=width/2-centerX,proximity=Math.max(0,1-Math.abs(delta)/(width*.25));
 return {x:proximity===0||delta===0?0:delta*strength*proximity*proximity,y:0};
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

/** The own mat is already in the central portion of the viewport. */
export function ownMatNearCenter(width:number,height:number,x:number,y:number){
 return width>0&&height>0&&Math.abs(x-width/2)<=width*.24&&Math.abs(y-height/2)<=height*.24;
}
