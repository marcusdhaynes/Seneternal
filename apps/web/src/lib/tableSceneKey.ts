import type {GameState} from '@seneternal/core';
/** Preserve exactly the same visible stack membership and z-order. Isolated
 * public table cards may move/rotate without reconstructing the whole table. */
export function tableSceneKey(state:GameState):string{
 const stacks=new Map<string,string[]>();
 for(const o of state.objects)if(o.kind==='card'||o.kind==='deck'){
  const key=[o.zone,o.matSeat??-1,Math.round(o.x),Math.round(o.y),o.scale??1].join(':');
  const ids=stacks.get(key)??[];ids.push(o.id);stacks.set(key,ids);
 }
 const topology=[...stacks.values()].filter(ids=>ids.length>1).map(ids=>ids.join('|')).sort();
 const objects=state.objects.map(o=>{
  if(o.zone!=='TABLE'||!Number.isInteger(o.matSeat)||o.throwDice||!['card','deck','token','marker','miniature'].includes(o.kind)||o.carrierId)return o;
  const {x,y,rotation,...shape}=o;
  return o.frameUrls?.length?{...shape,rotation}:shape;
 });
 return JSON.stringify([state.roomId,state.kind,state.centerMerges,state.appearances,state.players.map(p=>[p.id,p.seat,p.name]),objects,topology,/shuffle/i.test(state.message)?state.seq:0]);
}
