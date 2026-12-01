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
