import {Texture} from 'pixi.js';
import {STONE_TILE_SIZES,stoneFloorCanvas} from './stoneFloor';
import {TIMBER_TILE_SIZES,timberCanvas} from './timberGrain';
import {FELT_TILE_SIZES,wovenFeltCanvas,addWoolNap} from './wovenFelt';
import {EMERALD_FELT_REFERENCE_URL} from './emeraldFeltReference';
import {GRAY_FELT_REFERENCE_URL} from './grayFeltReference';
import {GENERATED_MATERIAL_ATLAS_URI,GENERATED_MATERIAL_SLOTS,isGeneratedMaterial} from './generatedMaterialAtlas';
export {GENERATED_MATERIAL_SLOTS,isGeneratedMaterial,generatedPreviewStyle,type GeneratedMaterialId} from './generatedMaterialAtlas';
import {detailFabric,detailProcedural,normalizeTextureQuality,texturePixelSize,type TextureQuality} from './materialDetail';
export {normalizeTextureQuality,texturePixelSize,type TextureQuality} from './materialDetail';

/** Independent, GPU-cached materials for the tabletop, its wooden rim and
 * the surrounding floor. Nothing is fetched and no per-frame renderer runs. */
export type TableMaterialId =
  'emerald-felt'|'burgundy-felt'|'midnight-felt'|'walnut'|'oak'|
  'mahogany'|'slate'|'marble'|'leather'|'obsidian-glass'|'custom-pattern'|'emerald-felt-tile'|'gray-felt-tile'|
  'premium-emerald-felt'|'premium-gray-felt'|'premium-burgundy-felt'|'premium-navy-felt'|
  'premium-walnut'|'premium-oak'|'premium-mahogany'|'brushed-brass'|'premium-slate-tiles'|'premium-ivory-marble';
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
  {id:'premium-emerald-felt',label:'Premium Emerald Felt · Generated'},
  {id:'premium-gray-felt',label:'Premium Charcoal Felt · Generated'},
  {id:'premium-burgundy-felt',label:'Premium Burgundy Felt · Generated'},
  {id:'premium-navy-felt',label:'Premium Midnight Felt · Generated'},
  {id:'premium-walnut',label:'Dark Walnut Wood · Generated'},
  {id:'premium-oak',label:'Honey Oak Wood · Generated'},
  {id:'premium-mahogany',label:'Polished Mahogany · Generated'},
  {id:'brushed-brass',label:'Antique Brushed Brass · Generated'},
  {id:'premium-slate-tiles',label:'Dark Slate Tiles · Generated'},
  {id:'premium-ivory-marble',label:'Ivory Marble · Generated'},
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
  'premium-slate-tiles':[62,63,65],'premium-ivory-marble':[224,215,196]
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
const generatedBaseTiles=new Map<string,HTMLCanvasElement>();
let generatedAtlasImage:HTMLImageElement|null=null;
let generatedAtlasPending:Promise<void>|null=null;
/** Decode one offline 5×2 atlas before the Pixi scene builds. */
export function preloadGeneratedMaterialAtlas():Promise<void>{
  if(generatedAtlasImage)return Promise.resolve();
  if(generatedAtlasPending)return generatedAtlasPending;
  generatedAtlasPending=(async()=>{
    const image=new Image();
    image.src=GENERATED_MATERIAL_ATLAS_URI;
    if(typeof image.decode==='function')await image.decode();
    else await new Promise<void>((resolve,reject)=>{
      image.onload=()=>resolve();image.onerror=()=>reject(Error('Generated material atlas failed to load'));
    });
    if(image.naturalWidth!==640||image.naturalHeight!==256)
      throw Error('Unexpected generated material atlas dimensions');
    generatedAtlasImage=image;
  })().catch(error=>{generatedAtlasPending=null;throw error;});
  return generatedAtlasPending;
}
function generatedBaseTile(id:keyof typeof GENERATED_MATERIAL_SLOTS):HTMLCanvasElement|null{
  if(!generatedAtlasImage)return null;
  const existing=generatedBaseTiles.get(id);
  if(existing)return existing;
  const {column,row}=GENERATED_MATERIAL_SLOTS[id];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const context=canvas.getContext('2d',{alpha:false});
  if(!context)return null;
  context.drawImage(generatedAtlasImage,column*128,row*128,128,128,0,0,128,128);
  generatedBaseTiles.set(id,canvas);
  return canvas;
}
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
    const canvas=wovenFeltCanvas(256,[39,48,43],231);
    addWoolNap(canvas,231);
    pocketFelt=configureSampling(Texture.from(canvas));
  }
  return pocketFelt;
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
function random(seed:number):()=>number{
  let value=seed>>>0;
  return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
}
const clamp=(n:number)=>Math.min(255,Math.max(0,Math.round(n)));
/** Full material generator. Balanced=1K, High=2K, Ultra=4K.
 * Individual surfaces are cached and never regenerated per animation frame. */
export function tableMaterialTexture(
  id:TableMaterialId,requestedQuality:TextureQuality='high'
):Texture{
  const quality=normalizeTextureQuality(requestedQuality);
  const key=id+':'+quality;
  const existing=detailedCache.get(key);
  if(existing&&!existing.destroyed)return existing;
  // The default play surface is real wool-like microstructure, not white
  // noise or a giant upscaled image. Bypass the legacy double canvas path.
  if(id==='emerald-felt'||id==='burgundy-felt'||id==='midnight-felt'){
    const canvas=wovenFeltCanvas(FELT_TILE_SIZES[quality],colors[id]);
    addWoolNap(canvas);
    const texture=configureSampling(Texture.from(canvas));
    detailedCache.set(key,texture);
    return texture;
  }
  if(id==='walnut'||id==='oak'||id==='mahogany'){
    const seed=id==='walnut'?841:id==='oak'?431:193;
    const canvas=timberCanvas(TIMBER_TILE_SIZES[quality],colors[id],seed);
    const texture=configureSampling(Texture.from(canvas));
    detailedCache.set(key,texture);
    return texture;
  }
  if(id==='slate'||id==='marble'){
    const canvas=stoneFloorCanvas(STONE_TILE_SIZES[quality],colors[id],id==='marble');
    const texture=configureSampling(Texture.from(canvas));
    detailedCache.set(key,texture);
    return texture;
  }
  if(isGeneratedMaterial(id)){
    const base=generatedBaseTile(id);
    if(base){
      const size=texturePixelSize(quality);
      const detailed=id.includes('felt')?detailFabric(base,size,id):
        detailProcedural(base,id,size);
      const texture=configureSampling(Texture.from(detailed));
      detailedCache.set(key,texture);
      return texture;
    }
    // If image decoding is temporarily unavailable, fall through to the
    // existing deterministic material generator rather than displaying white.
  }
  if(id==='emerald-felt-tile'||id==='gray-felt-tile'){
    const image=referenceImages.get(id);
    if(!image)return cache.get(id)??Texture.WHITE;
    // Original supplied artwork remains the albedo. Additional microscopic
    // felt fibers are drawn at actual 2K/4K resolution instead of scaling
    // the former 256/512px color map and calling it restored detail.
    const canvas=detailFabric(image,texturePixelSize(quality),id);
    const output=configureSampling(Texture.from(canvas));
    detailedCache.set(key,output);
    return output;
  }
  const size=1024,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Table material canvas unavailable');
  const c=colors[id],isFelt=id.includes('felt'),
    wood=['walnut','oak','mahogany'].some(type=>id.includes(type)),
    stone=id.includes('slate')||id.includes('marble'),glass=id==='obsidian-glass';
  const seed=Array.from(id).reduce((n,ch)=>Math.imul(n,31)+ch.charCodeAt(0),121);
  const rand=random(seed);
  const pixels=ctx.createImageData(size,size),data=pixels.data;
  const noiseBand=new Float32Array(size);
  let wander=0;
  for(let y=0;y<size;y++){
    wander=wanderNoise(wander,rand);
    noiseBand[y]=wander;
  }
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const at=(y*size+x)*4,grain=rand()-.5;
      const woodGrain=wood?Math.sin((y+noiseBand[y]*28+Math.sin(x*.012)*18)*.095)*13+
        Math.sin((y+noiseBand[y]*12)*.31)*5:0;
      const marbleVein=id.includes('marble')?Math.sin((x+y*.46+Math.sin(y*.02)*30)*.029)*8:0;
      const texture=isFelt?grain*16:wood?grain*10+woodGrain:
        stone?grain*19+marbleVein:glass?grain*3:grain*11+Math.sin(y*.21+noiseBand[y])*3;
      const light=1+Math.sin(x/size*Math.PI)*.045-
        Math.abs(y-size*.45)/size*.045;
      data[at]=clamp(c[0]*light+texture);
      data[at+1]=clamp(c[1]*light+texture);
      data[at+2]=clamp(c[2]*light+texture);
      data[at+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  if(isFelt){
    for(let i=0;i<12500;i++){
      const x=rand()*size,y=rand()*size;
      ctx.fillStyle=rand()>.52?'#e7d9a70d':'#020b090e';
      ctx.fillRect(x,y,.4+rand()*1.2,.4+rand()*2.4);
    }
  }else if(wood){
    for(let i=0;i<300;i++){
      const x=rand()*size,y=rand()*size;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x-9,y+40,x+8,y+90,x+(rand()-.5)*14,y+190);
      ctx.strokeStyle=i%3===0?'#ffe5b111':'#0d070b18';
      ctx.lineWidth=.6+rand()*1.2;ctx.stroke();
    }
  }else if(stone){
    for(let i=0;i<(id.includes('marble')?18:140);i++){
      const x=rand()*size,y=rand()*size;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+30,y-25,x-60,y-110,x+75,y-165);
      ctx.strokeStyle=id.includes('marble')?'#606a6c36':'#b7c6c326';
      ctx.lineWidth=(id.includes('marble')?1.7:.6)+rand()*1.4;ctx.stroke();
    }
  }else if(glass){
    const shine=ctx.createLinearGradient(0,0,size,size);
    shine.addColorStop(0,'#ffffff12');shine.addColorStop(.34,'#ffffff03');
    shine.addColorStop(.43,'#c4f7ff20');shine.addColorStop(.54,'#ffffff00');
    shine.addColorStop(1,'#0000003a');
    ctx.fillStyle=shine;ctx.fillRect(0,0,size,size);
  }else{
    for(let i=0;i<2600;i++){
      const x=rand()*size,y=rand()*size;
      ctx.beginPath();ctx.arc(x,y,.2+rand()*.95,0,Math.PI*2);
      ctx.fillStyle='#090a0b18';ctx.fill();
    }
  }
  const detailed=detailProcedural(canvas,id,texturePixelSize(quality));
  const texture=configureSampling(Texture.from(detailed));
  detailedCache.set(key,texture);
  return texture;
}
function wanderNoise(value:number,rand:()=>number):number{
  return Math.max(-1,Math.min(1,value+(rand()-.5)*.12));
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
