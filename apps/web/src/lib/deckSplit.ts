export const DECK_RAIL_WIDTH=18;
export const clampDeckShare=(value:number)=>Math.max(0,Math.min(1,Number.isFinite(value)?value:0));
export function deckShareFromPointer(x:number,left:number,width:number){
 const available=width-DECK_RAIL_WIDTH;
 if(available<=0)return 0;
 return clampDeckShare((left+width-DECK_RAIL_WIDTH/2-x)/available);
}
export function snapDeckShare(value:number){
 const share=clampDeckShare(value);
 return share<.055?0:share>.945?1:Math.abs(share-.5)<.035?.5:share;
}
export function toggleDeckShare(value:number){
 return value===0?.5:value===1?.5:0;
}
export function deckSplitColumns(value:number){
 const share=clampDeckShare(value);
 return 'minmax(0,1fr) '+DECK_RAIL_WIDTH+'px minmax(0,calc('+share*100+'% - '+share*DECK_RAIL_WIDTH+'px))';
}

/** Smooth, monotonic settle, with no overshoot or discontinuous endpoints. */
export function deckSettleDuration(from:number,to:number){
 return Math.min(270,Math.max(120,140+Math.abs(to-from)*120));
}
export function deckSettleFrame(from:number,to:number,elapsed:number,duration:number){
 const t=Math.max(0,Math.min(1,duration>0?elapsed/duration:1));
 if(t===1)return to;
 return from+(to-from)*(1-Math.pow(1-t,3));
}
