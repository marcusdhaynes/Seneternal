// The procedural drawer texture includes transparent padding for its soft
// shadow. The solid wooden body starts at the decorated face, not at the
// padded texture rectangle. Keep both renderers on this one authored outline.
export const DRAWER_FACE_INSET_X=6;
export const DRAWER_FACE_INSET_Y=6.5;
export const DRAWER_FACE_RADIUS=7;
export type DrawerBounds={x:number;y:number;width:number;height:number};
export function drawerFaceFootprint(bounds:DrawerBounds,scaleX:number,scaleY:number):DrawerBounds{
 const dx=DRAWER_FACE_INSET_X/Math.max(.001,Math.abs(scaleX));
 const dy=DRAWER_FACE_INSET_Y/Math.max(.001,Math.abs(scaleY));
 return {x:bounds.x+dx,y:bounds.y+dy,width:Math.max(0,bounds.width-2*dx),height:Math.max(0,bounds.height-2*dy)};
}
export function drawerFaceCornerRadius(scale:number):number{
 return DRAWER_FACE_RADIUS/Math.max(.001,Math.abs(scale));
}
