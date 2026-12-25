import type {EventRecord,GameState} from '@seneternal/core';
import type {ReceiptRow} from './actionReceipt';
type Roll={sides:number;rolls:number[]};
function isRoll(value:unknown):value is Roll{
  if(!value||typeof value!=='object')return false;
  const r=value as Record<string,unknown>;
  return typeof r.sides==='number'&&Array.isArray(r.rolls)&&
    r.rolls.every(n=>typeof n==='number'&&Number.isFinite(n));
}
export function formatDiceRoll(throws:readonly Roll[]):string{
  let total=0;
  const parts=throws.map(roll=>{
    const sides=roll.sides;
    const numbers=roll.rolls;
    if(sides===2){
      const heads=numbers.filter(n=>n===1).length;
      return numbers.length+'Flip('+
        numbers.map(n=>n===1?'H':'T').join('+')+')'+(heads?'':'');
    }
    total+=numbers.reduce((a,b)=>a+b,0);
    return numbers.length+'D'+sides+'('+numbers.join('+')+')';
  });
  if(throws.length&&throws.every(x=>x.sides===2))
    return 'Flip = '+parts.join(', ');
  return 'Roll = '+total+' ['+parts.join(', ')+']';
}
/** Latest journal record, not a separately maintained description, so undo
 * and redo always show precisely the state currently at the timeline tip. */
export function formatActionDisplay(event:EventRecord,_initial:GameState,history:readonly EventRecord[]):string{
  const p=event.payload??{};
  if(event.type==='THROW_TRAY'){
    const rolls=Array.isArray(p.throws)?p.throws.filter(isRoll):[];
    return rolls.length?formatDiceRoll(rolls):'Dice throw';
  }
  if(event.type==='REROLL_DIE'){
    const original=history.find(e=>e.type==='THROW_TRAY'&&
      Array.isArray(e.payload.throws)&&
      e.payload.throws.some((_:unknown,i:number)=>e.id+'-throw-'+i===p.id));
    const throws=original&&Array.isArray(original.payload.throws)?original.payload.throws:[];
    const n=typeof p.id==='string'?Number(p.id.split('-throw-').at(-1)):0;
    const originalSides=isRoll(throws[n])?throws[n].sides:6;
    const entry={sides:originalSides,rolls:Array.isArray(p.rolls)?
      p.rolls.filter((x):x is number=>typeof x==='number'):[]};
    return 'Reroll · '+formatDiceRoll([entry]);
  }
  const objects=p.object&&typeof p.object==='object'?
    [(p.object as Record<string,unknown>).name]:[];
  const action=event.type==='BATCH_CARD_ACTION'?String(p.action??'Card action'):
    event.type==='COIN_MODIFY'?'Coin adjusted':
    event.type==='TOKEN_ADJUST'?'Coins changed':
    event.type==='TOKEN_PLACE'?'Coin placed':
    event.type==='MOVE_STACK'?'Stack moved':
    event.type==='SET_ZONE'?'Card zone changed':
    event.type.toLowerCase().replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
  const suffix=[...objects,p.id,typeof p.delta==='number'?
    (p.delta>0?'+':'')+p.delta:undefined]
    .filter(x=>typeof x==='string'||typeof x==='number').map(String);
  return action+(suffix.length?' · '+suffix.join(' · '):'');
}

/** Compact live selection for the integrated LCD, never a floating dialog. */
export function formatDiceSelection(counts:Readonly<Record<number,number>>):string{
  const names=[2,4,6,8,10,12,20,100] as const;
  const tokens=names.filter(sides=>(counts[sides]??0)>0)
    .map(sides=>String(counts[sides])+(sides===2?'Flip':'D'+sides));
  return tokens.length?'Roll · '+tokens.join(' + '):'';
}

/** Compact LCD summaries use the authoritative event plus its human-readable
 * receipt, never opaque object IDs. Keep the result first at narrow widths. */
export function formatLatestAction(initial:GameState,history:readonly EventRecord[],rows:readonly ReceiptRow[],game:GameState):string{
  const last=history.at(-1);
  const relevant=rows.filter(row=>row.commandId||!['View','Open'].includes(row.type)).at(-1);
  if(relevant&&!relevant.commandId&&(!last||relevant.at>=last.at)){
    if(relevant.type==='Undo'||relevant.type==='Redo')return relevant.type+' · '+relevant.description.toLowerCase().replace(/^./,c=>c.toUpperCase());
    if(relevant.type==='Move')return 'Moved · '+relevant.location.split(' · ')[0];
    return relevant.type+' · '+relevant.description;
  }
  if(!last)return 'Ready';
  const p=last.payload??{},row=[...rows].reverse().find(r=>r.commandId===last.id);
  if(last.type==='THROW_TRAY'||last.type==='REROLL_DIE'){
    const throws=last.type==='THROW_TRAY'&&Array.isArray(p.throws)?p.throws.filter(isRoll):
      last.type==='REROLL_DIE'&&Array.isArray(p.rolls)?[{sides:game.objects.find(o=>o.id===p.id)?.sides??6,rolls:p.rolls.filter((n):n is number=>typeof n==='number'&&Number.isFinite(n))}]:[];
    if(!throws.length)return formatActionDisplay(last,initial,history);
    const dice=throws.filter(r=>r.sides!==2),coins=throws.filter(r=>r.sides===2).flatMap(r=>r.rolls);
    const result=dice.length?(dice.length===1?dice[0].rolls.length+'D'+dice[0].sides:'Roll')+': '+dice.reduce((sum,r)=>sum+r.rolls.reduce((a,b)=>a+b,0),0):'';
    const flip=coins.length===1?(coins[0]===1?'Heads':'Tails'):coins.length?coins.filter(n=>n===1).length+'H / '+coins.filter(n=>n!==1).length+'T':'';
    return (last.type==='REROLL_DIE'?'Re: ':'')+[result,flip].filter(Boolean).join(' · ');
  }
  if(last.type==='ROLL'){
    const o=game.objects.find(o=>o.id===p.id);
    return o?'D'+(o.sides??6)+': '+(o.value??0):'Die rolled';
  }
  if(last.type==='PLAYER_SCORE'){
    const score=game.playerScores?.[Number(p.seat)],seat='P'+String(Number(p.seat)+1).padStart(2,'0');
    if(p.action==='turn')return game.message;
    if(p.action==='turn-direction')return 'Turn direction changed';
    return p.action==='move'?seat+' Counter moved':p.action==='unit'?seat+' Unit: '+(score?.unit||'—'):seat+' Score: '+(score?.value??0);
  }
  if(last.type==='DRAW')return 'Card drawn';
  if(last.type==='SHUFFLE')return 'Deck shuffled';
  if(last.type==='NEXT_TURN')return 'Turn: P'+String(game.turnSeat+1).padStart(2,'0');
  if(row){
    if(row.type==='Move'){
      const destination=row.location.split(' → ').at(-1)?.replace(/\s*\([^)]*\)/g,'').split(' · ').at(-1);
      return 'Moved'+(destination&&destination!=='Table'?' → '+destination:'')+(row.description&&row.description!=='move'?' · '+row.description:'');
    }
    return row.type+(row.description&&row.description.toLowerCase()!==row.type.toLowerCase()?' · '+row.description:'');
  }
  return last.type.toLowerCase().replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
}
