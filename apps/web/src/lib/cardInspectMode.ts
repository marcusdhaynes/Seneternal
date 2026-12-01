export type CardInspectMode='off'|'hover'|'trace'|'trace-all';
export const CARD_INSPECT_MODES=['hover','trace','trace-all'] as const;
export function toggleCardInspectMode(current:CardInspectMode,pressed:Exclude<CardInspectMode,'off'>):CardInspectMode{
 return current===pressed?'off':pressed;
}
export function cardInspectState(mode:CardInspectMode,active:boolean,hasImage:boolean){
 if(mode==='off')return {trace:false,info:false,quantity:false};
 const trace=hasImage&&(mode==='trace-all'||mode==='trace'&&active);
 return {trace,info:active&&(mode==='hover'||!hasImage),quantity:active};
}
