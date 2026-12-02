import type {CatalogCard} from './tcgCatalog.ts';
export const INKS=['Amber','Amethyst','Emerald','Ruby','Sapphire','Steel'];
export const COSTS=['1','2','3','4','5','6','7','8','9+'];
export const RARITIES=['Common','Uncommon','Rare','Super Rare','Legendary','Epic','Enchanted','Iconic','Special'];
export const SETS=['The First Chapter','Rise of the Floodborn','Into the Inklands',"Ursula's Return",'Shimmering Skies','Azurite Sea',"Archazia's Island",'Reign of Jafar','Fabled','Whispers in the Well','Winterspell','Wilds Unknown','Attack of the Vine!','Hyperia City'];
export const KEYWORDS=['Adventurous','Alert','Bodyguard','Boost','Challenger','Combo Shift','Duo Shift','Evasive','Floodborn Shift','Madrigal Shift','Potato Shift','Puppy Shift','Reckless','Resist','Rush','Shift','Singer','Sing Together','Support','Temporary Red Panda Shift','Temporary Shift','Universal Shift','Vanish','Ward'];
export const CLASSIFICATIONS=['Action','Alien','Ally','Broom','Captain','Deity','Detective','Dinosaur','Dragon','Dreamborn','Fairy','Floodborn','Gargoyle','Ghost','Giant','Hero','Hunny','Hyena','Hyperia City','Illusion','Inventor','Item','King','Knight','Location','Madrigal','Mentor','Monster','Musketeer','Pirate','Prince','Princess','Puppy','Queen','Racer','Red Panda','Robot','Seven Dwarfs','Song','Sorcerer','Storyborn','Super','Team','Tigger','Titan','Toy','Villain','Vineling','Whisper'];
export const FRANCHISES=['101 Dalmatians','Aladdin','Alice in Wonderland','Atlantis','Bambi','Beauty and the Beast','Big Hero 6','Bolt','Brave','Brother Bear',"Chip 'n Dale Rescue Rangers",'Cinderella','Coco','Darkwing Duck','Disney Lorcana','DuckTales','Dumbo','Encanto','Fantasia','Frozen','Gargoyles','Hercules','Incredibles','Lady and the Tramp','Lilo & Stitch','Mickey & Friends','Moana','Monsters, Inc.','Mulan','Peter Pan','Pinocchio','Pocahontas','Raya and the Last Dragon','Robin Hood','Sleeping Beauty','Snow White and the Seven Dwarfs','TaleSpin','Tangled','The Aristocats','The Black Cauldron',"The Emperor's New Groove",'The Fox and the Hound','The Great Mouse Detective','The Jungle Book','The Lion King','The Little Mermaid','The Princess and the Frog','The Rescuers','The Sword in the Stone','Toy Story','Treasure Planet','Turning Red','Up','Winnie the Pooh','Wreck-It Ralph','Zootopia'];
export const FILTER_KEYS=['colors','types','cost','inkwell','legality','set','rarity','strength','willpower','lore','movement','keywords','classifications','franchise','artist','language','layout','releaseDate','setCode','power','toughness','hp','ap','level','traits','counter','attribute','life','stage','dex','mana','energy','might','tags','atk','def','race','archetype','inkCount','number','banned','notLegal','banStatus'] as const;
export type FilterKey=typeof FILTER_KEYS[number];
export type CardFilters=Partial<Record<FilterKey,string[]>>;
export const canonical=(x:string)=>x.toLowerCase().replace(/_/g,' ').trim();
const rarityName=(x:string)=>['promo','promotional'].includes(canonical(x))?'special':canonical(x);
const split=(v:string|undefined)=>v?v.split('|').map(x=>x.trim()).filter(Boolean):[];
const formatName=(k:string)=>canonical(k)==='core'?'Core Constructed':canonical(k)==='infinity'?'Infinity':k;
export function cardValues(c:CatalogCard,key:FilterKey):string[]{
 switch(key){
 case 'colors':return c.colors;
 case 'types':return c.types.length?c.types:[c.type];
 case 'cost':return [c.cost];
 case 'set':return [c.set];
 case 'rarity':return [rarityName(c.rarity)];
 case 'inkwell':return c.attributes.Inkable==='true'?['Inkable']:c.attributes.Inkable==='false'?['Uninkable']:[];
 case 'legality':return Object.entries(c.legalities).filter(([,v])=>['legal','true'].includes(canonical(v))).map(([k])=>formatName(k));
 case 'banned':return Object.entries(c.legalities).filter(([,v])=>canonical(v)==='banned').map(([k])=>formatName(k));
 case 'notLegal':return Object.entries(c.legalities).filter(([,v])=>['not legal','false'].includes(canonical(v))).map(([k])=>formatName(k));
 case 'inkCount':return c.game==='lorcana'&&(c.attributes.InkKnown==='true'||c.colors.length)?[c.colors.length===0?'Colorless':c.colors.length===1?'Single Ink':'Multi Ink']:[];
 case 'number':return [c.number];
 case 'banStatus':return ['TCG','OCG','Master Duel'].flatMap(k=>c.attributes[k]?[k+': '+c.attributes[k]]:[]);
 case 'artist':return split(c.attributes["Artist"]);
 case 'language':return split(c.attributes["Language"]);
 case 'layout':return split(c.attributes["Layout"]);
 case 'releaseDate':return split(c.attributes["Release Date"]);
 case 'setCode':return split(c.attributes["Set Code"]);
 case 'power':return split(c.attributes["Power"]);
 case 'toughness':return split(c.attributes["Toughness"]);
 case 'hp':return split(c.attributes["HP"]);
 case 'ap':return split(c.attributes["AP"]);
 case 'level':return split(c.attributes["Level"]);
 case 'traits':return split(c.attributes["Traits"]);
 case 'counter':return split(c.attributes["Counter"]);
 case 'attribute':return split(c.attributes["Attribute"]);
 case 'life':return split(c.attributes["Life"]);
 case 'stage':return split(c.attributes["Stage"]);
 case 'dex':return split(c.attributes["Dex"]);
 case 'mana':return split(c.attributes["Mana"]);
 case 'energy':return split(c.attributes["Energy"]);
 case 'might':return split(c.attributes["Might"]);
 case 'tags':return split(c.attributes["Tags"]);
 case 'atk':return split(c.attributes["ATK"]);
 case 'def':return split(c.attributes["DEF"]);
 case 'race':return split(c.attributes["Race"]);
 case 'archetype':return split(c.attributes["Archetype"]);
 case 'strength':return [c.attributes.Strength||''];
 case 'willpower':return [c.attributes.Willpower||''];
 case 'lore':return [c.attributes.Lore||''];
 case 'movement':return [c.attributes.Movement||''];
 case 'keywords':return split(c.attributes.Keywords);
 case 'classifications':return [...split(c.attributes.Classifications),...c.types];
 case 'franchise':return split(c.attributes.Franchise);
 }
}
const numeric=new Set<FilterKey>(['cost','strength','willpower','lore','movement']);
export function matchesCardFilters(c:CatalogCard,filters:CardFilters){
 return FILTER_KEYS.every(key=>{
  const selected=filters[key];if(!selected?.length)return true;
  const values=cardValues(c,key).filter(Boolean);
  return selected.some(s=>values.some(v=>numeric.has(key)&&s==='9+'?Number(v)>=9:canonical(s)===canonical(v)));
 });
}
export function toggleFilter(filters:CardFilters,key:FilterKey,value:string):CardFilters{
 const old=filters[key]??[];
 return {...filters,[key]:old.some(x=>canonical(x)===canonical(value))?old.filter(x=>canonical(x)!==canonical(value)):[...old,value]};
}
export function sortCards(cards:CatalogCard[],sort:string,descending=false){
 const order=(list:string[],value:string)=>{const i=list.findIndex(x=>canonical(x)===canonical(value));return i<0?list.length:i;};
 const stat=(c:CatalogCard,key:string)=>{const v=key==='cost'?c.cost:c.attributes[key];return v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):Infinity;};
 return cards.sort((a,b)=>{
  let v=0;
  switch(sort){
  case 'color':v=order(INKS,a.colors[0]??'')-order(INKS,b.colors[0]??'')||a.colors.join('/').localeCompare(b.colors.join('/'));break;
  case 'cost':case 'Strength':case 'Willpower':case 'Lore':case 'Movement':v=stat(a,sort)-stat(b,sort);break;
  case 'price':v=(a.price??Infinity)-(b.price??Infinity);break;
  case 'set':v=order(SETS,a.set)-order(SETS,b.set)||a.set.localeCompare(b.set)||a.number.localeCompare(b.number,undefined,{numeric:true});break;
  case 'rarity':v=order(RARITIES,rarityName(a.rarity))-order(RARITIES,rarityName(b.rarity))||a.rarity.localeCompare(b.rarity);break;
  case 'type':v=a.type.localeCompare(b.type);break;
  case 'name':v=a.name.localeCompare(b.name);break;
  }
  return (descending?-1:1)*(v||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 });
}
export function extractLorcanaKeywords(text:string){
 // Lorcast supplies plain text rather than a keyword array. Only recognize
 // keyword ability lines, not arbitrary mentions inside another effect.
 return KEYWORDS.filter(keyword=>text.split(/\n/).some(line=>{
  const first=line.trim().toLowerCase(),k=keyword.toLowerCase();
  return first===k||first.startsWith(k+' (')||new RegExp('^'+k+' [+-]?\\d+(?:\\s|$)').test(first);
 }));
}
