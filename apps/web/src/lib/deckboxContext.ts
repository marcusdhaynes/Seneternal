import {accountStorage as localStorage} from './accountStorage.ts';
import {TCGS,tcgCardBack,type TcgId} from './tcgCatalog.ts';
import type {SavedDeck} from './deckWorkspace.ts';
const KEY='seneternal.deckbox.tcg.v1';
export function rememberDeckboxGame(game:TcgId){try{localStorage.setItem(KEY,game);}catch{}}
export function rememberedDeckboxGame():TcgId{try{const id=localStorage.getItem(KEY);return TCGS.find(t=>t.id===id)?.id??'lorcana';}catch{return 'lorcana';}}
export function currentDeckboxGame(cards:readonly {kind:string;matSeat?:number;backUrl?:string;faceUrl?:string}[],seat:number,fallback:TcgId):TcgId{
 const totals=new Map<TcgId,number>();
 for(const card of cards){
  if(card.kind!=='card'||card.matSeat!==seat)continue;
  const match=TCGS.find(t=>{const back=tcgCardBack(t.id);return Boolean(back&&card.backUrl===back);});
  const image=card.faceUrl??'';
  const inferred=match?.id??(image.includes('cards.lorcast.io')?'lorcana':image.includes('cards.scryfall.io')?'mtg':undefined);
  if(inferred)totals.set(inferred,(totals.get(inferred)??0)+1);
 }
 return [...totals].sort((a,b)=>b[1]-a[1])[0]?.[0]??fallback;
}
export function savedDecksForGame(decks:readonly SavedDeck[],game:TcgId){
 return decks.filter(d=>d.game===game).sort((a,b)=>b.updated-a.updated||a.name.localeCompare(b.name));
}
