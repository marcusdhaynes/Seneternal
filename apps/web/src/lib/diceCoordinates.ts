/** The static Three.js die overlay lives in CSS pixels, while Pixi's
 * toGlobal() reports *logical* renderer pixels. The HTML canvas's width
 * attribute is its DPR-scaled GPU backing size and MUST NOT be used here. */
export function diceToCssTransform(
  cssWidth:number,cssHeight:number,pixiWidth:number,pixiHeight:number
):{x:number;y:number}{
  if(!Number.isFinite(cssWidth)||!Number.isFinite(cssHeight)||
    !Number.isFinite(pixiWidth)||!Number.isFinite(pixiHeight)||
    cssWidth<=0||cssHeight<=0||pixiWidth<=0||pixiHeight<=0)
    return {x:1,y:1};
  return {x:cssWidth/pixiWidth,y:cssHeight/pixiHeight};
}
/** Dice display at the compact source coin diameter, including flipcoins. */
export const DICE_SOURCE_RACK_SCALE=.902;
/** Leave breathing room above and below the engraved drawer labels. */
export const DICE_RACK_LABEL_OFFSET=19;
export const DICE_RACK_LABEL_HEIGHT=15;
export function diceRackLocations(
  boxX:number,top:number,deckboxTop=top+213.5
):{x:number;y:number}[]{
  // Balance the actual visual edges, including the engraved captions.
  const coinBottom=top+25+18+8.8;
  const dieTop=14*DICE_SOURCE_RACK_SCALE;
  const labelBottom=DICE_RACK_LABEL_OFFSET+DICE_RACK_LABEL_HEIGHT/2;
  const rowHeight=dieTop+labelBottom;
  const gap=(deckboxTop-coinBottom-4*rowHeight)/5;
  const first=coinBottom+gap+dieTop;
  return Array.from({length:8},(_,i)=>({
    x:boxX+(i%2===0?-15:15),
    y:first+Math.floor(i/2)*(rowHeight+gap)
  }));
}

/** Loose dice stay visible until their requested lifetime expires, then
 * dissolve over 850ms. Zero disables automatic fading. */
export function looseDieOpacity(elapsedMs:number,fadeAfterMs:number):number {
  if(fadeAfterMs<=0)return 1;
  if(elapsedMs<=fadeAfterMs)return 1;
  const t=Math.max(0,Math.min(1,(elapsedMs-fadeAfterMs)/850));
   return 1-t*t*(3-2*t);
}

/** Convert actual rendered WebGL normalized coordinates into fixed CSS pixels. */
export function diceViewportCenter(ndc:{x:number;y:number},rect:{left:number;top:number;width:number;height:number}){
  return {x:rect.left+(ndc.x+1)*rect.width/2,y:rect.top+(1-ndc.y)*rect.height/2};
}
