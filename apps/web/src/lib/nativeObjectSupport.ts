import {CARD_SURFACE,CARD_THICKNESS} from './nativeCardDepth.ts';

export type NativeSupportObject={id:string;carrierId?:string;scale?:number};
/** All heights are in unscaled table units; the renderer multiplies each
 * local height by its own object scale. Grouped cards are one physical pile,
 * not one pile per linked card. A carried object rests on the whole pile. */
export function nativeObjectSupport(objects:readonly NativeSupportObject[],pileKey:(id:string)=>string|undefined){
 const groups=new Map<string,NativeSupportObject[]>(),keys=new Map<string,string>();
 for(const object of objects){
  const pile=pileKey(object.id),key=pile===undefined?'piece:'+object.id:'pile:'+pile;
  keys.set(object.id,key);
  const members=groups.get(key)??[];members.push(object);groups.set(key,members);
 }
 const cached=new Map<string,number>(),visiting=new Set<string>();
 const base=(key:string):number=>{
  if(cached.has(key))return cached.get(key)!;
  if(visiting.has(key))return CARD_SURFACE;
  visiting.add(key);let floor=CARD_SURFACE;
  for(const object of groups.get(key)??[]){
   const carrier=object.carrierId?keys.get(object.carrierId):undefined;
   if(!carrier||carrier===key||visiting.has(carrier)||!carrier.startsWith('pile:'))continue;
   const members=groups.get(carrier)!;
   const scale=members[0].scale??1;
   floor=Math.max(floor,base(carrier)+Math.min(42,members.length*CARD_THICKNESS)*scale+.035*scale);
  }
  visiting.delete(key);cached.set(key,floor);return floor;
 };
 return (object:NativeSupportObject)=>base(keys.get(object.id)??'piece:'+object.id)/Math.max(.001,object.scale??1);
}
