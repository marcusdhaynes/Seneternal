export type CardInspectMode='hover'|'trace'|'trace-all';
export const CARD_INSPECT_MODES=['hover','trace','trace-all'] as const;
export function cardInspectState(mode:CardInspectMode,active:boolean,hasImage:boolean){
 const trace=hasImage&&(mode==='trace-all'||mode==='trace'&&active);
 return {trace,info:active&&(mode==='hover'||!hasImage),quantity:active};
}
