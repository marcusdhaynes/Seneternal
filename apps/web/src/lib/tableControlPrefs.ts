export type RadialCorner='none'|'top-left'|'top-right'|'bottom-left'|'bottom-right';
export type TableControlPrefs={centering:number;hoverZoom:boolean;corner:RadialCorner;size:number;lockSize:boolean;controlMode:'radial'|'card';controlTransparency:number;secondaryZoomTransparency?:number;cameraZoomSpeed?:number;throwDistance?:number;stopThrowsAtWall?:boolean;startupCamera?:'3d'|'overhead'};
export const DEFAULT_TABLE_CONTROL_PREFS:TableControlPrefs={centering:75,hoverZoom:false,corner:'none',size:100,lockSize:false,controlMode:'card',controlTransparency:70,secondaryZoomTransparency:75,cameraZoomSpeed:25,throwDistance:100,stopThrowsAtWall:true,startupCamera:'3d'};
export function normalizeTableControlPrefs(value:unknown):TableControlPrefs{
 const p=value&&typeof value==='object'?value as Partial<TableControlPrefs>:{};
 const number=(v:unknown,fallback:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):fallback;
 return {centering:number(p.centering,75,0,100),hoverZoom:p.hoverZoom===true,corner:['top-left','top-right','bottom-left','bottom-right'].includes(p.corner??'')?p.corner!:'none',size:number(p.size,100,60,160),lockSize:p.lockSize===true,controlMode:p.controlMode==='radial'&&p.startupCamera==='overhead'?'radial':'card',controlTransparency:number(p.controlTransparency,70,0,95),secondaryZoomTransparency:number(p.secondaryZoomTransparency,75,0,100),cameraZoomSpeed:number(p.cameraZoomSpeed,25,5,100),throwDistance:number(p.throwDistance,100,25,200),stopThrowsAtWall:p.stopThrowsAtWall!==false,startupCamera:p.startupCamera==='overhead'?'overhead':'3d'};
}
export function cornerAnchor(corner:RadialCorner,width:number,height:number){
 return {x:corner.endsWith('right')?width:0,y:corner.startsWith('bottom')?height:0};
}
export function playerSeatName(seat:number,name?:string){
 const clean=name?.trim();return clean&&clean.toLowerCase()!=='player'?clean:'Player '+String(seat+1).padStart(2,'0');
}
