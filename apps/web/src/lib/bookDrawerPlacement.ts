/** Placement of a loose tabletop book inside a sliding drawer.
 * Coordinates are local to the same playmat, NOT screen/CSS pixels.
 * Keep the object anchored to the drawer's OPEN position when persisting.
 */
export interface DrawerWell {
  x:number;y:number;width:number;height:number;
}
export function isBookWithinDrawer(
  x:number,y:number,bookWidth:number,bookHeight:number,
  well:DrawerWell,slideX=0,tolerance=4.5
):boolean{
  if(![x,y,bookWidth,bookHeight,well.x,well.y,well.width,well.height,slideX]
    .every(Number.isFinite)||bookWidth<=0||bookHeight<=0||
    well.width<=0||well.height<=0)return false;
  return Math.abs(x-(well.x+slideX))+bookWidth/2<=well.width/2+tolerance&&
    Math.abs(y-well.y)+bookHeight/2<=well.height/2+tolerance;
}
/** Physical center and inner-wall dimensions from createDrawerBody.
 * Its texture is (trayWidth+24)×(trayHeight+24), and the felt well has
 * 14-pixel side insets, 15-pixel top and 20-pixel bottom insets.
 */
export function drawerInnerWell(
  centerX:number,centerY:number,trayWidth:number,trayHeight:number
):DrawerWell{
  return {x:centerX,y:centerY-2.5,
    width:trayWidth-4,height:trayHeight-11};
}
/** The saved X position is ALWAYS relative to the OPEN drawer pose. */
export function bookOpenPoseX(visibleX:number,drawerShiftX:number):number{
  return visibleX-drawerShiftX;
}

/** Rebuild-safe saved offset: startPosition ALREADY contains previousOffset. */
export function bookSavedOffset(previousOffset:number,destination:number,startPosition:number):number{
  return previousOffset+destination-startPosition;
}

/** Dropping the center of a dragged book inside a drawer is intentional
 * even when some of its footprint still overlaps a wooden sidewall.
 * Test the center, not the entire projected footprint. */
export function isBookCenterWithinDrawer(
  x:number,y:number,well:DrawerWell,slideX=0
):boolean{
  return [x,y,well.x,well.y,well.width,well.height,slideX].every(Number.isFinite)&&
    well.width>0&&well.height>0&&
    Math.abs(x-(well.x+slideX))<=well.width/2+4&&
    Math.abs(y-well.y)<=well.height/2+4;
}

/** Default home for the Seneternal tome on exposed felt, adjacent to the
 * top-right of the player's mat. It must not inherit a drawer mask or
 * disappear when the player closes either drawer. */
export function tableBookHome(
  matWidth:number,matHeight:number,bookWidth:number,bookHeight:number
):{x:number;y:number}{
  return {x:matWidth/2+bookWidth/2+14,
    y:-matHeight/2-bookHeight/2-14};
}

export const BOOK_FREE_SCALES=[1,1.5,2,2.5,3] as const;
export type BookFreeScale=typeof BOOK_FREE_SCALES[number];
export function normalizeBookFreeScale(value:unknown):BookFreeScale{
 return BOOK_FREE_SCALES.includes(Number(value) as BookFreeScale)?Number(value) as BookFreeScale:2;
}
/** Center precisely between the visible bottom dice caption and inner
 * bottom wall, accounting for the actual 1.06x rendered sprite. */
export function rightBookDock(centerX:number,trayTop:number,trayBottom:number,trayWidth:number,labelBottom:number){
 const well=drawerInnerWell(centerX,(trayTop+trayBottom)/2,trayWidth,trayBottom-trayTop);
 const bottom=well.y+well.height/2,top=labelBottom;
 const heightAvailable=Math.max(1,bottom-top);
 const width=Math.min(trayWidth-8,(well.width-4)/1.06,(heightAvailable-4)*.76/1.06);
 return {x:well.x,y:(top+bottom)/2,width:Math.max(1,width),height:Math.max(1,width)/.76,top,bottom,wellWidth:well.width};
}
/** Near the actual lower well, not the dice rack or the other drawer.
 * Coordinates are relative to the open drawer, with a modest magnet margin. */
export function nearRightBookDock(x:number,y:number,dock:ReturnType<typeof rightBookDock>,drawerShift=0){
 return Math.abs(drawerShift)<2&&Math.abs(x-dock.x-drawerShift)<=dock.wellWidth/2+12&&y>=dock.top-5&&y<=dock.bottom+16;
}
