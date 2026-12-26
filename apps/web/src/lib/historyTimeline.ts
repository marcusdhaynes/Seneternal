import {applyCommand,expireThrownDice,replay,type EventRecord,type GameState} from '@seneternal/core';
import {receiptForCommand,type ReceiptRow} from './actionReceipt.ts';

export const UNDO_LIMIT=100;
export type HistoryDirection='Undo'|'Redo';
export function canStepHistory(history:readonly EventRecord[],redo:readonly EventRecord[],direction:HistoryDirection){
  return direction==='Undo'?history.length>0&&redo.length<UNDO_LIMIT:redo.length>0;
}
/** Undo/redo is a cursor over full recorded game commands, not the UI log.
 * A new command discards redo, but the receipt keeps its audit trail. */
export function stepHistory(initial:GameState,history:readonly EventRecord[],redo:readonly EventRecord[],
  direction:HistoryDirection,at:number,id:string){
  if(!canStepHistory(history,redo,direction))return null;
  const record=(direction==='Undo'?history:redo).at(-1)!;
  const beforeHistory=direction==='Undo'?history.slice(0,-1):history.slice();
  const before=replay(initial,beforeHistory),after=applyCommand(before,record);
  const nextHistory=direction==='Undo'?beforeHistory:[...beforeHistory,record];
  const nextRedo=direction==='Undo'?[...redo,record]:redo.slice(0,-1);
  const row=receiptForCommand(record,before,after);
  const receipt:ReceiptRow={id,at,type:direction,location:'#'+record.seq+' · '+row.location,
    description:row.type+(row.description&&row.description.toLowerCase()!==row.type.toLowerCase()?' · '+row.description:'')};
  return {game:expireThrownDice(direction==='Undo'?before:after,at,nextHistory),history:nextHistory,redo:nextRedo,receipt};
}
