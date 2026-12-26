import {CARD_SURFACE,CARD_THICKNESS} from './nativeCardDepth.ts';

export type NativeSupportObject={id:string;carrierId?:string;scale?:number;kind?:string;zone?:string;x?:number;y?:number;angle?:number;radius?:number};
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
 // Tabletop overlaps can exist without a carrier link (e.g. an existing card
 // moved under a coin or the edge of a smaller card). Find real footprint
 // intersections, not only coincident centers; filter all private/non-table zones.
 const tabular=(o:NativeSupportObject)=>o.zone==='TABLE'&&Number.isFinite(o.x)&&Number.isFinite(o.y);
 const card=(o:NativeSupportObject)=>o.kind==='card'||o.kind==='deck';
 const radius=(o:NativeSupportObject)=>card(o)?Math.hypot(31,44)*(o.scale??1):(o.radius??26)*(o.scale??1);
 const axes=(o:NativeSupportObject)=>{const a=o.angle??0;return [[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]];};
 const intersects=(a:NativeSupportObject,b:NativeSupportObject)=>{
  const dx=a.x!-b.x!,dy=a.y!-b.y!;
  if(Math.hypot(dx,dy)>radius(a)+radius(b))return false;
  const ba=axes(b),bs=b.scale??1;
  if(!card(a)){
   const x=dx*ba[0][0]+dy*ba[0][1],y=dx*ba[1][0]+dy*ba[1][1];
   return Math.hypot(Math.max(0,Math.abs(x)-31*bs),Math.max(0,Math.abs(y)-44*bs))<radius(a);
  }
  const aa=axes(a),as=a.scale??1;
  const extent=(axis:number[],basis:number[][],scale:number)=>scale*(31*Math.abs(axis[0]*basis[0][0]+axis[1]*basis[0][1])+44*Math.abs(axis[0]*basis[1][0]+axis[1]*basis[1][1]));
  return [...aa,...ba].every(axis=>Math.abs(dx*axis[0]+dy*axis[1])<extent(axis,aa,as)+extent(axis,ba,bs));
 };
 const grid=new Map<string,Set<string>>(),cells=(o:NativeSupportObject)=>{
  const r=radius(o),out:string[]=[];
  for(let x=Math.floor((o.x!-r)/128);x<=Math.floor((o.x!+r)/128);x++)for(let y=Math.floor((o.y!-r)/128);y<=Math.floor((o.y!+r)/128);y++)out.push(x+':'+y);
  return out;
 };
 for(const [key,members] of groups){const o=members[0];if(!card(o)||!tabular(o))continue;for(const cell of cells(o)){const bucket=grid.get(cell)??new Set<string>();bucket.add(key);grid.set(cell,bucket);}}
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
   if(card(object)&&card(members[0])&&scale<(object.scale??1))continue;
   floor=Math.max(floor,base(carrier)+Math.min(42,members.length*CARD_THICKNESS)*scale+.035*scale);
  }
  const object=groups.get(key)?.[0];
  if(object&&tabular(object)&&(card(object)||object.kind==='die'||object.kind==='token'||object.kind==='marker')){
   const candidates=new Set(cells(object).flatMap(cell=>[...(grid.get(cell)??[])]));
   for(const carrier of candidates){if(carrier===key||visiting.has(carrier))continue;
    const members=groups.get(carrier)!,support=members[0],scale=support.scale??1;
    if(card(object)&&scale<=(object.scale??1)+1e-6||!intersects(object,support))continue;
    floor=Math.max(floor,base(carrier)+Math.min(42,members.length*CARD_THICKNESS)*scale+.035*scale);
   }
  }
  visiting.delete(key);cached.set(key,floor);return floor;
 };
 return (object:NativeSupportObject)=>base(keys.get(object.id)??'piece:'+object.id)/Math.max(.001,object.scale??1);
}
