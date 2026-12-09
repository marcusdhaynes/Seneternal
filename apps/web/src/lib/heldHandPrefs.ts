export type HeldHandPrefs={idleDepth:number;hoverSize:number;microHand:boolean;animateFlight?:boolean;microSize:number;idleMs:number};
export const DEFAULT_HELD_HAND_PREFS:HeldHandPrefs={idleDepth:23,hoverSize:200,microHand:false,animateFlight:true,microSize:25,idleMs:2000};
export function normalizeHeldHandPrefs(value:unknown):HeldHandPrefs{
 const p=value&&typeof value==='object'?value as Partial<HeldHandPrefs>:{};
 const n=(v:unknown,d:number,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(lo,Math.min(hi,v))):d;
 return {idleDepth:n(p.idleDepth,23,0,100),hoverSize:n(p.hoverSize,200,100,300),microHand:p.microHand===true,animateFlight:p.animateFlight!==false,microSize:n(p.microSize,25,0,100),idleMs:Math.round(n(p.idleMs,2000,0,10000)/500)*500};
}
export function microHandGeometry(count:number,cardWidth:number,scale:number,railWidth=Infinity){
 const width=cardWidth*Math.max(0,Math.min(1,scale));
 const margin=8+12*scale;
 const available=Math.max(0,Math.min(100,railWidth-width-2*margin));
 const step=Math.min(width*.24,available/Math.max(1,count-1));
 return {width:Math.max(44,width+step*Math.max(0,count-1)+2*margin),step,cardWidth:width,margin};
}
