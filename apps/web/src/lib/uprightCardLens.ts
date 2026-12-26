export type Lens={zoom:number;x:number;y:number};
export const INITIAL_LENS:Lens={zoom:1,x:0,y:0};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function moveLens(lens:Lens,dx:number,dy:number):Lens {
 return {...lens,x:clamp(lens.x+dx,1-lens.zoom,0),y:clamp(lens.y+dy,1-lens.zoom,0)};
}
export function zoomLens(lens:Lens,target:number,ax:number,ay:number):Lens {
 const zoom=clamp(target,1,6),ratio=zoom/lens.zoom;
 return moveLens({zoom,x:ax-(ax-lens.x)*ratio,y:ay-(ay-lens.y)*ratio},0,0);
}
