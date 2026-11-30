/** Uniform width-based zoom preserves all 1120 × 800 desktop folio
 * proportions. Small screens keep the existing responsive layout. */
export const SETTINGS_FOLIO_WIDTH=1120;
export function settingsBookScale(availableWidth:number,viewportWidth:number):number{
  if(!Number.isFinite(availableWidth)||availableWidth<=0||viewportWidth<SETTINGS_FOLIO_WIDTH)return 1;
  return availableWidth/SETTINGS_FOLIO_WIDTH;
}
