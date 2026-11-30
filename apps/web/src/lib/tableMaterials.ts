import {Texture} from 'pixi.js';
import {playmatWeaveCanvas,playmatEdgeCanvas,playmatGlossCanvas} from './playmatCloth';
import {specialtyMaterialCanvas} from './specialtyMaterial';
import {STONE_TILE_SIZES,stoneFloorCanvas} from './stoneFloor';
import {TIMBER_TILE_SIZES,timberCanvas} from './timberGrain';
import {FELT_TILE_SIZES,wovenFeltCanvas,addWoolNap} from './wovenFelt';
import {EMERALD_FELT_REFERENCE_URL} from './emeraldFeltReference';
import {GRAY_FELT_REFERENCE_URL} from './grayFeltReference';
export {GENERATED_MATERIAL_SLOTS,isGeneratedMaterial,generatedPreviewStyle,type GeneratedMaterialId} from './generatedMaterialAtlas';
import {detailFabric,normalizeTextureQuality,texturePixelSize,type TextureQuality} from './materialDetail';
export {normalizeTextureQuality,texturePixelSize,type TextureQuality} from './materialDetail';

/** Independent, GPU-cached materials for the tabletop, its wooden rim and
 * the surrounding floor. Nothing is fetched and no per-frame renderer runs. */
export type TableMaterialId =
  'emerald-felt'|'burgundy-felt'|'midnight-felt'|'walnut'|'oak'|
  'mahogany'|'slate'|'marble'|'leather'|'obsidian-glass'|'custom-pattern'|'emerald-felt-tile'|'gray-felt-tile'|
  'premium-emerald-felt'|'premium-gray-felt'|'premium-burgundy-felt'|'premium-navy-felt'|
  'premium-walnut'|'premium-oak'|'premium-mahogany'|'brushed-brass'|'premium-slate-tiles'|'premium-ivory-marble'|
  'forest-felt'|'olive-felt'|'charcoal-felt'|'royal-purple-felt'|'sand-felt'|'crimson-felt'|'teal-felt'|'ebony-wood'|'rosewood-wood'|'maple-wood'|'cherry-wood'|'ash-wood'|'blue-slate'|'sandstone-slate'|'black-marble'|'rose-marble'|'travertine-slate'|'black-leather'|'oxblood-leather'|'brushed-copper'|'brushed-steel'|'brushed-bronze'|'smoked-glass';
export interface TableMaterials {
  table:TableMaterialId;
  rim:TableMaterialId;
  floor:TableMaterialId;
}
export const DEFAULT_TABLE_MATERIALS:TableMaterials={
  table:'emerald-felt',rim:'walnut',floor:'slate'
};
export const TABLE_MATERIAL_OPTIONS:{id:TableMaterialId;label:string}[]=[
  {id:'emerald-felt',label:'Emerald billiard felt'},
  {id:'emerald-felt-tile',label:'Emerald Felt · Supplied Repeating Pattern'},
  {id:'gray-felt-tile',label:'Gray Felt · Supplied Repeating Pattern'},
  {id:'burgundy-felt',label:'Burgundy tournament felt'},
  {id:'midnight-felt',label:'Midnight blue felt'},
  {id:'walnut',label:'Oiled black walnut'},
  {id:'oak',label:'Honey oak wood'},
  {id:'mahogany',label:'Polished mahogany'},
  {id:'slate',label:'Natural charcoal slate'},
  {id:'marble',label:'Ivory veined marble'},
  {id:'leather',label:'Cognac full-grain leather'},
  {id:'obsidian-glass',label:'Smoked obsidian glass'},
  {id:'premium-emerald-felt',label:'Championship Emerald Wool · Fine finish'},
  {id:'premium-gray-felt',label:'Championship Charcoal Wool · Fine finish'},
  {id:'premium-burgundy-felt',label:'Championship Burgundy Wool · Fine finish'},
  {id:'premium-navy-felt',label:'Championship Midnight Wool · Fine finish'},
  {id:'premium-walnut',label:'Dark Walnut Wood · Fine finish'},
  {id:'premium-oak',label:'Honey Oak Wood · Fine finish'},
  {id:'premium-mahogany',label:'Polished Mahogany · Fine finish'},
  {id:'brushed-brass',label:'Antique Brushed Brass · Fine finish'},
  {id:'premium-slate-tiles',label:'Dark Slate Tiles · Fine finish'},
  {id:'premium-ivory-marble',label:'Ivory Marble · Fine finish'},
  {id:'forest-felt',label:'Forest green wool felt'},
  {id:'olive-felt',label:'Olive tournament wool'},
  {id:'charcoal-felt',label:'Charcoal wool felt'},
  {id:'royal-purple-felt',label:'Royal amethyst wool'},
  {id:'sand-felt',label:'Warm sand wool felt'},
  {id:'crimson-felt',label:'Crimson tournament wool'},
  {id:'teal-felt',label:'Deep teal wool felt'},
  {id:'ebony-wood',label:'Satin ebony'},
  {id:'rosewood-wood',label:'Indian rosewood'},
  {id:'maple-wood',label:'Natural maple'},
  {id:'cherry-wood',label:'Warm cherry hardwood'},
  {id:'ash-wood',label:'Smoked ash'},
  {id:'blue-slate',label:'Blue-gray slate'},
  {id:'sandstone-slate',label:'Warm sandstone tiles'},
  {id:'black-marble',label:'Nero marble'},
  {id:'rose-marble',label:'Rose marble'},
  {id:'travertine-slate',label:'Ivory travertine tiles'},
  {id:'black-leather',label:'Black full-grain leather'},
  {id:'oxblood-leather',label:'Oxblood full-grain leather'},
  {id:'brushed-copper',label:'Brushed copper'},
  {id:'brushed-steel',label:'Brushed gunmetal steel'},
  {id:'brushed-bronze',label:'Antique brushed bronze'},
  {id:'smoked-glass',label:'Smoked blue glass'},
  {id:'custom-pattern',label:'My repeating floor pattern'}
];
const colors:Record<TableMaterialId,[number,number,number]>={
  'emerald-felt':[23,78,56], 'burgundy-felt':[96,31,48],
  'midnight-felt':[31,47,75], walnut:[88,56,35],
  oak:[158,112,62], mahogany:[98,39,33], slate:[53,61,65],
  marble:[206,201,182], leather:[120,64,40],
  'obsidian-glass':[20,29,36], 'custom-pattern':[53,61,65], 'emerald-felt-tile':[18,109,73], 'gray-felt-tile':[91,91,91],
  'premium-emerald-felt':[12,110,67],'premium-gray-felt':[79,79,79],
  'premium-burgundy-felt':[89,15,29],'premium-navy-felt':[11,30,61],
  'premium-walnut':[85,47,29],'premium-oak':[188,120,46],
  'premium-mahogany':[112,33,19],'brushed-brass':[172,123,43],
  'premium-slate-tiles':[62,63,65],'premium-ivory-marble':[224,215,196],
  'forest-felt':[35,68,44],
  'olive-felt':[91,103,53],
  'charcoal-felt':[48,52,55],
  'royal-purple-felt':[70,44,91],
  'sand-felt':[167,145,104],
  'crimson-felt':[119,37,43],
  'teal-felt':[25,81,84],
  'ebony-wood':[42,30,24],
  'rosewood-wood':[105,53,43],
  'maple-wood':[184,150,103],
  'cherry-wood':[137,77,46],
  'ash-wood':[99,93,79],
  'blue-slate':[56,69,83],
  'sandstone-slate':[139,113,85],
  'black-marble':[44,45,48],
  'rose-marble':[168,126,121],
  'travertine-slate':[172,155,128],
  'black-leather':[40,38,36],
  'oxblood-leather':[96,35,36],
  'brushed-copper':[170,94,62],
  'brushed-steel':[102,115,121],
  'brushed-bronze':[134,104,67],
  'smoked-glass':[30,47,57]
};
export function materialPreviewColor(id:TableMaterialId):string{
  return '#'+colors[id].map(c=>Math.max(0,Math.min(255,c)).toString(16).padStart(2,'0')).join('');
}
export function normalizeTableMaterials(value:unknown):TableMaterials{
  const v=value&&typeof value==='object'?value as Record<string,unknown>:{};
  const valid=(id:unknown):id is TableMaterialId=>
    typeof id==='string'&&Object.prototype.hasOwnProperty.call(colors,id);
  return {
    table:valid(v.table)?v.table:DEFAULT_TABLE_MATERIALS.table,
    rim:valid(v.rim)?v.rim:DEFAULT_TABLE_MATERIALS.rim,
    floor:valid(v.floor)?v.floor:DEFAULT_TABLE_MATERIALS.floor
  };
}
const cache=new Map<TableMaterialId,Texture>();
const detailedCache=new Map<string,Texture>();
const referenceImages=new Map<TableMaterialId,HTMLImageElement>();
/** GPU-friendly trilinear/mipmap sampling also eliminates sparkle at zoomed
 * out angles, while anisotropic sampling retains grain clarity at a tilt. */
function configureSampling(texture:Texture):Texture{
  texture.source.magFilter='linear';
  texture.source.minFilter='linear';
  texture.source.mipmapFilter='linear';
  texture.source.maxAnisotropy=8;
  texture.source.autoGenerateMipmaps=true;
  return texture;
}
// One neutral weave for every TCG pocket. A fixed small texture replaces
// thousands of per-pocket vector strokes and is reused across scene rebuilds.
let pocketFelt:Texture|null=null;
export function playmatFeltTexture():Texture{
  if(!pocketFelt||pocketFelt.destroyed){
    pocketFelt=configureSampling(Texture.from(playmatWeaveCanvas()));
  }
  return pocketFelt;
}
// Dimensions are fixed by the core's mat and merge geometry. A bounded
// cache holds only these reusable shapes, not one texture per player.
const playmatEdgeCache=new Map<string,Texture>();
export function playmatEdgeTexture(w:number,h:number,r:number,binding=false):Texture{
  const key=[w,h,r,binding].join(':');
  const old=playmatEdgeCache.get(key);if(old&&!old.destroyed)return old;
  const texture=configureSampling(Texture.from(playmatEdgeCanvas(w,h,r,binding)));
  playmatEdgeCache.set(key,texture);return texture;
}
let playmatGloss:Texture|null=null;
export function playmatGlossTexture():Texture{
  if(!playmatGloss||playmatGloss.destroyed)playmatGloss=Texture.from(playmatGlossCanvas());
  return playmatGloss;
}
let emeraldTexturePromise:Promise<Texture>|null=null;
let grayTexturePromise:Promise<Texture>|null=null;
/** Decode the bundled WebP before creating a Pixi texture. Pixi v8's
 * Texture.from(URL) only retrieves previously loaded assets, so an unprimed
 * data URI can silently render empty. Preloading avoids blank table tiles. */
export function preloadEmeraldFeltTexture():Promise<Texture>{
  const loaded=cache.get('emerald-felt-tile');
  if(loaded)return Promise.resolve(loaded);
  if(emeraldTexturePromise)return emeraldTexturePromise;
  emeraldTexturePromise=(async()=>{
    const img=new Image();
    img.src=EMERALD_FELT_REFERENCE_URL;
    if(typeof img.decode==='function')await img.decode();
    else await new Promise<void>((resolve,reject)=>{
      img.onload=()=>resolve();
      img.onerror=()=>reject(Error('Emerald felt texture could not be decoded'));
    });
    const texture=configureSampling(Texture.from(img));
    referenceImages.set('emerald-felt-tile',img);
    cache.set('emerald-felt-tile',texture);
    return texture;
  })().catch(error=>{
    emeraldTexturePromise=null;
    throw error;
  });
  return emeraldTexturePromise;
}
/** Loads the user's bundled gray reference texture once. Unlike using
 * Texture.from(dataURI), the decoded image source is always ready before
 * the Pixi TilingSprite is composed, avoiding an empty first frame. */
export function preloadGrayFeltTexture():Promise<Texture>{
  const loaded=cache.get('gray-felt-tile');
  if(loaded)return Promise.resolve(loaded);
  if(grayTexturePromise)return grayTexturePromise;
  grayTexturePromise=(async()=>{
    const img=new Image();
    img.src=GRAY_FELT_REFERENCE_URL;
    if(typeof img.decode==='function')await img.decode();
    else await new Promise<void>((resolve,reject)=>{
      img.onload=()=>resolve();
      img.onerror=()=>reject(Error('Gray felt texture could not be decoded'));
    });
    const texture=configureSampling(Texture.from(img));
    referenceImages.set('gray-felt-tile',img);
    cache.set('gray-felt-tile',texture);
    return texture;
  })().catch(error=>{
    grayTexturePromise=null;
    throw error;
  });
  return grayTexturePromise;
}
/** All stock presets use native material generators. Legacy IDs remain
 * valid so saved rooms and settings need no destructive migration. */
export function materialFamily(id:TableMaterialId):'felt'|'wood'|'stone'|'leather'|'metal'|'glass'{
  if(id.includes('felt'))return 'felt';
  if(/walnut|oak|mahogany|wood/.test(id))return 'wood';
  if(/slate|marble|custom-pattern/.test(id))return 'stone';
  if(id.includes('leather'))return 'leather';
  if(id.startsWith('brushed-'))return 'metal';
  return 'glass';
}
function nativeMaterialCanvas(id:TableMaterialId,size:number,preview=false):HTMLCanvasElement{
  const family=materialFamily(id);
  const seed=Array.from(id).reduce((n,ch)=>Math.imul(n,31)+ch.charCodeAt(0),121);
  if(family==='felt'){
    const canvas=wovenFeltCanvas(size,colors[id],id==='emerald-felt'?713:seed);
    addWoolNap(canvas,id==='emerald-felt'?713:seed,preview?900:14500);
    return canvas;
  }
  if(family==='wood'){
    const woodSeed=id==='walnut'?841:id==='oak'?431:id==='mahogany'?193:seed;
    return timberCanvas(size,colors[id],woodSeed);
  }
  if(family==='stone')return stoneFloorCanvas(size,colors[id],id.includes('marble'));
  return specialtyMaterialCanvas(size,colors[id],family,seed);
}
const previewCache=new Map<TableMaterialId,string>();
/** A small actual material sample, not a generic gradient or old atlas.
 * Generate once per gallery entry; never allocate full-quality GPU maps
 * for unselected materials. */
export function materialPreviewImage(id:TableMaterialId):string{
  const cached=previewCache.get(id);if(cached)return cached;
  const canvas=nativeMaterialCanvas(id,128,true);
  const url=canvas.toDataURL('image/webp',.82);
  previewCache.set(id,url);return url;
}
export function tableMaterialTexture(
  id:TableMaterialId,requestedQuality:TextureQuality='high'
):Texture{
  const quality=normalizeTextureQuality(requestedQuality);
  const key=id+':'+quality;
  const existing=detailedCache.get(key);
  if(existing&&!existing.destroyed)return existing;
  let canvas:HTMLCanvasElement;
  const family=materialFamily(id);
  // Preserve the user's supplied images as their actual albedo. Enhance
  // those references with the same native wool staple finish.
  if(id==='emerald-felt-tile'||id==='gray-felt-tile'){
    const image=referenceImages.get(id);
    if(image){
      canvas=detailFabric(image,texturePixelSize(quality),id);
      addWoolNap(canvas);
    }else return cache.get(id)??Texture.WHITE;
  }else{
    const size=family==='felt'?FELT_TILE_SIZES[quality]:
      family==='wood'?TIMBER_TILE_SIZES[quality]:STONE_TILE_SIZES[quality];
    canvas=nativeMaterialCanvas(id,size);
  }
  const texture=configureSampling(Texture.from(canvas));
  detailedCache.set(key,texture);return texture;
}

/** Decode custom high-resolution imagery before constructing a Pixi sprite.
 * The old Texture.from(dataURI) path was invalid on Pixi v8 unless the
 * resource was preloaded. Keep one active custom image per browser session. */
let activeCustom:{url:string;texture:Texture}|null=null;
let customPending:Promise<Texture>|null=null;
let pendingUrl:string|null=null;
export function preloadCustomFloorTexture(dataUrl:string):Promise<Texture>{
  if(!/^data:image\/(?:png|webp|jpeg);base64,/.test(dataUrl)||
    dataUrl.length>3_000_000)return Promise.reject(Error('Unsupported floor tile'));
  if(activeCustom?.url===dataUrl)return Promise.resolve(activeCustom.texture);
  if(customPending&&pendingUrl===dataUrl)return customPending;
  const pending=(async()=>{
    const img=new Image();
    img.src=dataUrl;
    if(typeof img.decode==='function')await img.decode();
    else await new Promise<void>((resolve,reject)=>{
      img.onload=()=>resolve();
      img.onerror=()=>reject(Error('Custom floor texture could not be decoded'));
    });
    const texture=configureSampling(Texture.from(img));
    // Keep the previous source alive until Pixi's old scene is detached.
    activeCustom={url:dataUrl,texture};
    return texture;
  })();
  pendingUrl=dataUrl;
  customPending=pending.finally(()=>{
    if(pendingUrl===dataUrl){pendingUrl=null;customPending=null;}
  });
  return customPending;
}
export function customFloorTexture(imageDataUrl:string):Texture{
  return activeCustom?.url===imageDataUrl?activeCustom.texture:Texture.WHITE;
}
/** Optional memory reclamation after an already-rendered table is replaced.
 * Disposes only inactive resolutions/materials; active ones stay cached. */
export function releaseUnusedMaterialTextures(
  selected:readonly TableMaterialId[],quality:TextureQuality
):void{
  const keep=new Set(selected.map(id=>id+':'+quality));
  // A non-felt overview material still uses emerald in duel/castle mode.
  // Do not dispose that live texture when the overview preference changes.
  if(selected.some(id=>!id.includes('felt')))keep.add('emerald-felt:'+quality);
  for(const [key,texture] of detailedCache){
    if(keep.has(key))continue;
    detailedCache.delete(key);
    texture.destroy(true);
  }
}
