/**
 * High-quality Disney Lorcana symbols, sourced as the original vector
 * files served by dreamborn.ink (/images/*.svg, 200x200 viewBox) and
 * stored locally under src/assets/lorcana/. These replace the previous
 * 26x26px-per-icon screenshot sprite (dreamborn-filter-icons.webp),
 * which pixelated at every size above a favicon.
 *
 * dreamborn.ink publishes exactly thirteen Lorcana symbol files:
 * the six inks, the ink-cost hexagon, the inkwell glyph, and the
 * Common / Uncommon / Rare / Super Rare / Legendary rarity marks.
 * It has no image files for Epic, Enchanted, Iconic or Special, nor
 * for lore / strength / willpower / movement — its own UI renders
 * those as styled text. The four remaining rarities therefore use
 * crisp inline SVG diamonds drawn in the same style and official
 * rarity colours, so they stay sharp at any size too.
 */
import amber from '../assets/lorcana/amber.svg';
import amethyst from '../assets/lorcana/amethyst.svg';
import emerald from '../assets/lorcana/emerald.svg';
import ruby from '../assets/lorcana/ruby.svg';
import sapphire from '../assets/lorcana/sapphire.svg';
import steel from '../assets/lorcana/steel.svg';
import inkcost from '../assets/lorcana/inkcost.svg';
import inkwell from '../assets/lorcana/inkwell.svg';
import common from '../assets/lorcana/common.svg';
import uncommon from '../assets/lorcana/uncommon.svg';
import rare from '../assets/lorcana/rare.svg';
import superRare from '../assets/lorcana/super_rare.svg';
import legendary from '../assets/lorcana/legendary.svg';

import amberStarlight from '../assets/lorcana/amber-starlight.svg';
import amethystStarlight from '../assets/lorcana/amethyst-starlight.svg';
import emeraldStarlight from '../assets/lorcana/emerald-starlight.svg';
import rubyStarlight from '../assets/lorcana/ruby-starlight.svg';
import sapphireStarlight from '../assets/lorcana/sapphire-starlight.svg';
import steelStarlight from '../assets/lorcana/steel-starlight.svg';

const canon=(v:string)=>v.toLowerCase().replace(/_/g,' ').trim();

const INK_FILES:Record<string,string>={
 amber,amethyst,emerald,ruby,sapphire,steel,
};
const RARITY_FILES:Record<string,string>={
 common,uncommon,rare,'super rare':superRare,legendary,
};
/** Official rarity colours for the four rarities dreamborn.ink does
 * not publish as files; drawn as vector diamonds below. */
const RARITY_DRAWN:Record<string,{fill:string;stroke:string}>={
 epic:{fill:'#3b1d5e',stroke:'#a06cd5'},
 enchanted:{fill:'#0e4a4a',stroke:'#7fe7dc'},
 iconic:{fill:'#5e4303',stroke:'#f7af00'},
 special:{fill:'#123a5e',stroke:'#6cb2f5'},
 promo:{fill:'#123a5e',stroke:'#6cb2f5'},
 promotional:{fill:'#123a5e',stroke:'#6cb2f5'},
};

const STARLIGHT_INKS:Record<string,string>={amber:amberStarlight,amethyst:amethystStarlight,emerald:emeraldStarlight,ruby:rubyStarlight,sapphire:sapphireStarlight,steel:steelStarlight};
export function StarlightInkCrest({ink}:{ink:string}){
 const src=STARLIGHT_INKS[canon(ink)];
 return src?<img className="sl-ink-crest" src={src} alt={ink} width={200} height={200} draggable={false}/>:<span className="sl-ink-crest-fallback">{ink}</span>;
}

export function InkIcon({ink,size=14}:{ink:string;size?:number}){
 const src=INK_FILES[canon(ink)];
 if(!src)return null;
 return <img className="tcgb-ink-icon" src={src} width={size} height={size} alt="" aria-hidden="true" draggable={false}/>;
}

export function RarityIcon({rarity,size=14}:{rarity:string;size?:number}){
 const key=canon(rarity);
 const src=RARITY_FILES[key];
 if(src)return <img className="tcgb-rarity-icon" src={src} width={size} height={size} alt="" aria-hidden="true" draggable={false}/>;
 const drawn=RARITY_DRAWN[key];
 if(!drawn)return null;
 return <svg className="tcgb-rarity-icon" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
  <polygon points="100,14 178,84 100,186 22,84" fill={drawn.fill} stroke={drawn.stroke} strokeWidth="12" strokeLinejoin="round"/>
  <polygon points="100,52 148,86 100,150 52,86" fill={drawn.stroke} opacity="0.55"/>
 </svg>;
}

/** Ink cost exactly as dreamborn.ink and the printed cards show it:
 * the gold inkcost hexagon with the number centred inside. */
export function CostIcon({cost,size=22}:{cost:string;size?:number}){
 return <span className="tcgb-cost-icon" style={{width:size,height:size}}>
  <img src={inkcost} width={size} height={size} alt="" aria-hidden="true" draggable={false}/>
  <b style={{fontSize:Math.max(9,Math.round(size*0.52))}}>{cost}</b>
 </span>;
}

export function InkwellIcon({inkable,size=20}:{inkable:boolean;size?:number}){
 return <img className="tcgb-inkwell-icon" src={inkable?inkwell:inkcost} width={size} height={size}
  alt="" aria-hidden="true" draggable={false}/>;
}

/** The icon for one filter option, or null when the group/value is
 * text-only on dreamborn.ink as well (types, sets, keywords, stats). */
export function FilterIcon({group,value}:{group:string;value:string}){
 switch(group){
  case 'colors':return <InkIcon ink={value} size={20}/>;
  case 'inkwell':return <InkwellIcon inkable={canon(value)==='inkable'} size={20}/>;
  case 'cost':return <CostIcon cost={value} size={22}/>;
  case 'rarity':return <RarityIcon rarity={value} size={18}/>;
  default:return null;
 }
}

export function hasFilterIcon(group:string,value:string):boolean{
 if(group==='colors')return canon(value) in INK_FILES;
 if(group==='inkwell'||group==='cost')return true;
 if(group==='rarity')return canon(value) in RARITY_FILES||canon(value) in RARITY_DRAWN;
 return false;
}
