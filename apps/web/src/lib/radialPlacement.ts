export type RadialPlacement={x:number;y:number;docked:boolean;collapsed:boolean};
export type TableRadialAction='view-me'|'view-single'|'view-multiple'|'game-play'|'game-pause'|'game-exit'|'users-mute'|'users-manage'|'users-chat';
export const PLAYMAT_BOTTOM_BINDING=8;
export const playmatRadialDockLine=(height:number)=>height/2+PLAYMAT_BOTTOM_BINDING;
export function snapRadial(x:number,y:number,width:number,height:number,collapsed=false,bottom=height/2):RadialPlacement{
 const capture=width*.09;
 if(Math.abs(y-bottom)<=capture&&Math.abs(x)<=width/2+capture){
  const clamped=Math.max(-width/2,Math.min(width/2,x));
  return {x:Math.abs(clamped)<width*.17?0:clamped,y:bottom,docked:true,collapsed};
 }
 return {x,y,docked:false,collapsed};
}
export function validRadialPlacement(value:unknown,width:number,height:number,bottom=height/2):RadialPlacement{
 const raw=value as Partial<RadialPlacement>|null;
 if(!raw||!Number.isFinite(raw.x)||!Number.isFinite(raw.y))return {x:0,y:bottom,docked:true,collapsed:false};
 return snapRadial(Math.max(-4000,Math.min(4000,raw.x!)),Math.max(-4000,Math.min(4000,raw.y!)),width,height,raw.collapsed===true,bottom);
}

export type RadialViewportFit={x:number;y:number;scale:number};
/** Screen-space support of a circle or the lower semicircle + central hub.
 * Basis vectors already include the owning seat and camera transforms.
 * The saved tabletop anchor stays untouched by this temporary correction. */
export function fitRadialViewport(
 center:{x:number;y:number},basisX:{x:number;y:number},basisY:{x:number;y:number},
 radius:number,width:number,height:number,docked:boolean,collapsed:boolean,margin=8,hubFraction=.32
):RadialViewportFit{
 const support=(a:number,b:number)=>{
  const r=Math.hypot(a,b)*radius;
  if(collapsed)return r*hubFraction;
  if(!docked||b>=0)return r;
  return Math.max(Math.abs(a)*radius,r*hubFraction);
 };
 const left=support(-basisX.x,-basisY.x),right=support(basisX.x,basisY.x);
 const top=support(-basisX.y,-basisY.y),bottom=support(basisX.y,basisY.y);
 const pad=Math.max(0,Math.min(margin,width/4,height/4));
 const scale=Math.max(.001,Math.min(1,(width-2*pad)/Math.max(.001,left+right),(height-2*pad)/Math.max(.001,top+bottom)));
 const clamp=(v:number,a:number,b:number)=>Math.min(Math.max(v,a),Math.max(a,b));
 return {x:clamp(center.x,pad+left*scale,width-pad-right*scale),y:clamp(center.y,pad+top*scale,height-pad-bottom*scale),scale};
}
