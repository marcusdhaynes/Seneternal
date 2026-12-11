export type DockPoint={x:number;y:number};
export type DockRect=DockPoint&{width:number;height:number};
export type DockAnchor={side:'top'|'bottom'|'left'|'right';align:0|.5|1};
export const DEFAULT_RECEIPT_ANCHOR:DockAnchor={side:'bottom',align:0};
export function clampDock(p:DockPoint,width:number,height:number,rootWidth:number,rootHeight:number):DockPoint{
 return {x:Math.max(0,Math.min(Math.max(0,rootWidth-width),p.x)),y:Math.max(0,Math.min(Math.max(0,rootHeight-height),p.y))};
}
export function dockPosition(target:DockRect,width:number,height:number,anchor:DockAnchor,gap=4):DockPoint{
 const {side,align}=anchor;
 return side==='top'||side==='bottom'?{x:target.x+(target.width-width)*align,y:side==='top'?target.y-height-gap:target.y+target.height+gap}:{x:side==='left'?target.x-width-gap:target.x+target.width+gap,y:target.y+(target.height-height)*align};
}
export function nearestDock(p:DockPoint,target:DockRect,width:number,height:number,rootWidth:number,rootHeight:number,threshold=28){
 let best:{anchor:DockAnchor;point:DockPoint;distance:number}|null=null;
 for(const side of ['top','bottom','left','right'] as const)for(const align of [0,.5,1] as const){
  const anchor={side,align},point=dockPosition(target,width,height,anchor);
  if(point.x<0||point.y<0||point.x+width>rootWidth||point.y+height>rootHeight)continue;
  const distance=Math.hypot(p.x-point.x,p.y-point.y);
  if(distance<=threshold&&(!best||distance<best.distance))best={anchor,point,distance};
 }
 return best;
}
