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
