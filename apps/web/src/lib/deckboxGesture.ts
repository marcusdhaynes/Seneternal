// A stationary hold opens the editor; a tap opens the physical deck box.
export const DECKBOX_HOLD_MS=450;
export const DECKBOX_DRAG_SLOP=6;
export type DeckboxIntent='tap'|'hold';
export function deckboxIntent(elapsed:number,moved:boolean,cancelled=false):DeckboxIntent|null{
 return moved||cancelled?null:elapsed>=DECKBOX_HOLD_MS?'hold':'tap';
}
