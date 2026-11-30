/** Largest uniform scale which fits the whole desktop folio in the
 * usable viewport. Small screens retain the existing responsive layout. */
export const SETTINGS_FOLIO_WIDTH=1420;
export const SETTINGS_FOLIO_HEIGHT=800;
export function settingsBookScale(availableWidth:number,availableHeight:number,viewportWidth:number):number{
  if(!Number.isFinite(availableWidth)||!Number.isFinite(availableHeight)||
    availableWidth<=0||availableHeight<=0||viewportWidth<=700)return 1;
  return Math.min(availableWidth/SETTINGS_FOLIO_WIDTH,availableHeight/SETTINGS_FOLIO_HEIGHT);
}
