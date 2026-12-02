import {useLayoutEffect,type RefObject} from 'react';
const SURFACES=".tcgb-library,.tcgb-deck,.tcgb-deckbody,.tcgb-results,.tcgb-owned-gallery,.tcgb-header,.tcgb-searchrow,.tcgb-resultbar,.tcgb-inspect-toolbar,.tcgb-quick-facets,.tcgb-pagination,.tcgb-footnote,.tcgb-deckhead,.tcgb-sections,.tcgb-tabs,.tcgb-actions,.tcgb-view-menu,.tcgb-filter-panel,.tcgb-preview,.tcgb-settings-pane,.tcgb-facet-group,.tcgb-settings-content section,.tcgb-import-preview,.tcgb-bars,.tcgb-card-notes,.tcgb-settings-heading,.tcgb-filter-panel>header,.tcgb-preview>header,.tcgb-filter-panel>footer,button:not(.tcgb-card-hit):not(.tcgb-deck-handle):not(.tcgb-facet.icon-only):not(.tcgb-card-quantity button):not(.tcgb-card-detail-link):not(.tcgb-theme-option),:is(input:not([type=checkbox]):not([type=range]),select,textarea),.tcgb-inspect-pill,.tcgb-icon,.tcgb-deck-rail";
// Register the lightfield to the builder's own coordinate system, not the
// viewport. This keeps adjacent surfaces continuous on every viewport and
// across scroll, split resizing, menus and mobile browser implementations.
export function useIlluminaryField(root:RefObject<HTMLElement|null>,enabled:boolean){
 useLayoutEffect(()=>{
  const host=root.current;if(!enabled||!host)return;
  let pending=0;let surfaces:Element[]=[];
  const observed=new Set<Element>();
  const measure=()=>{
   pending=0;const r=host.getBoundingClientRect();
   if(!r.width||!r.height)return;
   host.style.setProperty('--illum-field-w',r.width+'px');
   host.style.setProperty('--illum-field-h',r.height+'px');
   host.style.setProperty('--illum-field-x','0px');host.style.setProperty('--illum-field-y','0px');
   for(const surface of surfaces){
    if(!(surface instanceof HTMLElement)||!surface.isConnected)continue;
    const b=surface.getBoundingClientRect();
    if(!b.width||!b.height)continue;
    surface.style.setProperty('--illum-field-x',(r.left-b.left)+'px');
    surface.style.setProperty('--illum-field-y',(r.top-b.top)+'px');
   }
  };
  const schedule=()=>{if(!pending)pending=requestAnimationFrame(measure);};
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
  resize?.observe(host);
  const collect=()=>{
   surfaces=Array.from(host.querySelectorAll(SURFACES));
   const current=new Set(surfaces);
   for(const old of observed)if(!current.has(old)){resize?.unobserve(old);observed.delete(old);}
   for(const surface of surfaces)if(!observed.has(surface)){resize?.observe(surface);observed.add(surface);}
   schedule();
  };
  collect();measure();
  const mutations=new MutationObserver(collect);mutations.observe(host,{childList:true,subtree:true});
  host.addEventListener('scroll',schedule,true);window.addEventListener('resize',schedule);
  return()=>{
   mutations.disconnect();resize?.disconnect();if(pending)cancelAnimationFrame(pending);
   host.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);
   for(const node of [host,...surfaces])if(node instanceof HTMLElement)for(const key of ['--illum-field-w','--illum-field-h','--illum-field-x','--illum-field-y'])node.style.removeProperty(key);
  };
 },[root,enabled]);
}
