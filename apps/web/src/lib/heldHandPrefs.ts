export type HeldHandPrefs={idleDepth:number;hoverSize:number;microHand:boolean;microSize:number;idleMs:number};
export const DEFAULT_HELD_HAND_PREFS:HeldHandPrefs={idleDepth:23,hoverSize:200,microHand:false,microSize:25,idleMs:2000};
export function normalizeHeldHandPrefs(value:unknown):HeldHandPrefs{
 const p=value&&typeof value==='object'?value as Partial<HeldHandPrefs>:{};
 const n=(v:unknown,d:number,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(lo,Math.min(hi,v))):d;
 return {idleDepth:n(p.idleDepth,23,0,75),hoverSize:n(p.hoverSize,200,100,300),microHand:p.microHand===true,microSize:n(p.microSize,25,15,45),idleMs:n(p.idleMs,2000,500,15000)};
}
export function microHandGeometry(count:number,cardWidth:number,scale:number){
 const width=cardWidth*scale,step=Math.min(width*.44,100/Math.max(1,count-1));
 return {width:Math.max(44,width+step*Math.max(0,count-1)+16),step,cardWidth:width};
}
