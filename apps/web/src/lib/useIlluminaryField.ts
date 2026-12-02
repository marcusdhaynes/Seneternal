import {useLayoutEffect,type RefObject} from 'react';
const SURFACES=".tcgb-library,.tcgb-deck,.tcgb-deckbody,.tcgb-results,.tcgb-owned-gallery,.tcgb-header,.tcgb-searchrow,.tcgb-resultbar,.tcgb-inspect-toolbar,.tcgb-pagination,.tcgb-footnote,.tcgb-deckhead,.tcgb-sections,.tcgb-tabs,.tcgb-actions,.tcgb-view-menu,.tcgb-filter-panel,.tcgb-preview,.tcgb-settings-pane,.tcgb-facet-group,.tcgb-settings-content section,.tcgb-import-preview,.tcgb-bars,.tcgb-card-notes,.tcgb-settings-heading,.tcgb-filter-panel>header,.tcgb-preview>header,.tcgb-filter-panel>footer,button:not(.tcgb-card-hit):not(.tcgb-deck-handle):not(.tcgb-facet.icon-only):not(.tcgb-card-quantity button):not(.tcgb-card-detail-link):not(.tcgb-theme-option),:is(input:not([type=checkbox]):not([type=range]),select,textarea),.tcgb-inspect-pill,.tcgb-icon,.tcgb-deck-rail";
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
   // Read all bounds before changing any styles to avoid layout thrashing.
   const boxes=surfaces.flatMap(surface=>{
    if(!(surface instanceof HTMLElement)||!surface.isConnected)return [];
    const b=surface.getBoundingClientRect();return b.width&&b.height?[{surface,b}]:[];
   });
   const set=(node:HTMLElement,key:string,value:string)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value);};
   set(host,'--illum-field-w',r.width+'px');set(host,'--illum-field-h',r.height+'px');
   set(host,'--illum-field-x','0px');set(host,'--illum-field-y','0px');
   for(const {surface,b} of boxes){
    set(surface,'--illum-field-x',(r.left-b.left)+'px');
    set(surface,'--illum-field-y',(r.top-b.top)+'px');
   }
  };
  const schedule=()=>{if(!pending)pending=requestAnimationFrame(measure);};
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
  resize?.observe(host);
  const collect=()=>{
   surfaces=Array.from(host.querySelectorAll(SURFACES)).filter(node=>!node.closest('.tcgb-tag-search'));
   const current=new Set(surfaces);
   for(const old of observed)if(!current.has(old)){resize?.unobserve(old);observed.delete(old);}
   for(const surface of surfaces)if(!observed.has(surface)){resize?.observe(surface);observed.add(surface);}
   schedule();
  };
  collect();if(pending)cancelAnimationFrame(pending);measure();
  const mutations=new MutationObserver(records=>{if(records.some(r=>!(r.target instanceof Element)||!r.target.closest('.tcgb-tag-search')))collect();});mutations.observe(host,{childList:true,subtree:true});
  const onScroll=(event:Event)=>{if(event.target instanceof Element&&event.target.closest('.tcgb-tag-search'))return;schedule();};
  host.addEventListener('scroll',onScroll,true);window.addEventListener('resize',schedule);
  return()=>{
   mutations.disconnect();resize?.disconnect();if(pending)cancelAnimationFrame(pending);
   host.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',schedule);
   for(const node of [host,...surfaces])if(node instanceof HTMLElement)for(const key of ['--illum-field-w','--illum-field-h','--illum-field-x','--illum-field-y'])node.style.removeProperty(key);
  };
 },[root,enabled]);
}
