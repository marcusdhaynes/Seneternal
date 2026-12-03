export type RadialPlacement={x:number;y:number;docked:boolean;collapsed:boolean};
export type TableRadialAction='view-me'|'view-single'|'view-multiple'|'game-play'|'game-pause'|'game-exit'|'users-mute'|'users-manage'|'users-chat';
export function snapRadial(x:number,y:number,width:number,height:number,collapsed=false):RadialPlacement{
 const bottom=height/2,capture=width*.09;
 if(Math.abs(y-bottom)<=capture&&Math.abs(x)<=width/2+capture){
  const clamped=Math.max(-width/2,Math.min(width/2,x));
  return {x:Math.abs(clamped)<width*.17?0:clamped,y:bottom,docked:true,collapsed};
 }
 return {x,y,docked:false,collapsed};
}
export function validRadialPlacement(value:unknown,width:number,height:number):RadialPlacement{
 const raw=value as Partial<RadialPlacement>|null;
 if(!raw||!Number.isFinite(raw.x)||!Number.isFinite(raw.y))return {x:0,y:height/2,docked:true,collapsed:false};
 return snapRadial(Math.max(-4000,Math.min(4000,raw.x!)),Math.max(-4000,Math.min(4000,raw.y!)),width,height,raw.collapsed===true);
}
