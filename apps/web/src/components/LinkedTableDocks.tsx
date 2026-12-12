import {useLayoutEffect,useRef} from 'react';
import {accountStorage as storage} from '../lib/accountStorage';
import {dockPosition,type DockRect,type DockPoint} from '../lib/floatingDock';

type Id='gold'|'receipt'|'map';
type Side='top'|'bottom'|'left'|'right';
type Link={a:Id;b:Id;side:Side;along:number;gap:number};
type Layout={positions:Partial<Record<Id,DockPoint>>;links:Link[]};
const ids:Id[]=['gold','receipt','map'];
const selectors:Record<Id,string>={gold:'.seneternal-unified-dock',receipt:'.seneternal-floating-receipt',map:'.seneternal-table-minimap'};
const handles:Record<Id,string>={gold:'.seneternal-chat-grip',receipt:'.seneternal-receipt-grip',map:'.seneternal-minimap-grip'};
const storageKey='seneternal.linked-table-docks.v1';
const opposite:Record<Side,Side>={top:'bottom',bottom:'top',left:'right',right:'left'};
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const pairKey=(a:Id,b:Id)=>[a,b].sort().join(':');
function load():Layout{
 try{
  const value=JSON.parse(storage.getItem(storageKey)||'null');
  const positions:Layout['positions']={};
  for(const id of ids){const p=value?.positions?.[id];if(finite(p?.x)&&finite(p?.y))positions[id]={x:p.x,y:p.y};}
  const links:Link[]=Array.isArray(value?.links)?value.links.filter((l:Link)=>l&&ids.includes(l.a)&&ids.includes(l.b)&&l.a!==l.b&&Object.prototype.hasOwnProperty.call(opposite,l.side)&&finite(l.along)&&finite(l.gap)&&l.gap>=0&&l.gap<=8):[];
  return {positions,links};
 }catch{return {positions:{},links:[]};}
}
function save(layout:Layout){try{storage.setItem(storageKey,JSON.stringify(layout));}catch{}}
function linkedPosition(a:DockRect,b:DockRect,link:Link):DockPoint{
 const {side,along,gap}=link;
 return side==='top'||side==='bottom'
  ?{x:a.x+a.width*along,y:side==='top'?a.y-b.height-gap:a.y+a.height+gap}
  :{x:side==='left'?a.x-b.width-gap:a.x+a.width+gap,y:a.y+a.height*along};
}
function contact(a:Id,b:Id,r:DockRect,s:DockRect){
 const overlapX=Math.min(r.x+r.width,s.x+s.width)-Math.max(r.x,s.x);
 const overlapY=Math.min(r.y+r.height,s.y+s.height)-Math.max(r.y,s.y);
 const choices:{side:Side;gap:number;overlap:number}[]=[
  {side:'right',gap:s.x-r.x-r.width,overlap:overlapY},{side:'left',gap:r.x-s.x-s.width,overlap:overlapY},
  {side:'bottom',gap:s.y-r.y-r.height,overlap:overlapX},{side:'top',gap:r.y-s.y-s.height,overlap:overlapX}];
 const hit=choices.filter(c=>c.overlap>=12&&c.gap>=-1&&c.gap<=8).sort((x,y)=>Math.abs(x.gap)-Math.abs(y.gap))[0];
 if(!hit)return null;
 const vertical=hit.side==='top'||hit.side==='bottom';
 const along=vertical?(s.x-r.x)/Math.max(1,r.width):(s.y-r.y)/Math.max(1,r.height);
 const x=vertical?(Math.max(r.x,s.x)+Math.min(r.x+r.width,s.x+s.width))/2:hit.side==='right'?(r.x+r.width+s.x)/2:(s.x+s.width+r.x)/2;
 const y=vertical?(hit.side==='bottom'?(r.y+r.height+s.y)/2:(s.y+s.height+r.y)/2):(Math.max(r.y,s.y)+Math.min(r.y+r.height,s.y+s.height))/2;
 return {link:{a,b,side:hit.side,along,gap:Math.max(0,hit.gap)} satisfies Link,x,y};
}
const icon=(locked:boolean)=>locked
 ?'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg>'
 :'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 7.7-1.5"/></svg>';

export default function LinkedTableDocks({root}:{root:HTMLElement}){
 const layer=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const overlay=layer.current;if(!overlay)return;
  let layout=load(),frame=0,disposed=false,dragging=false;
  const nodes=new Map<Id,HTMLElement>(),buttons=new Map<string,HTMLButtonElement>();
  const rects=new Map<Id,DockRect>();
  const observed=new ResizeObserver(()=>schedule());
  observed.observe(root);
  const write=(node:HTMLElement,property:string,value:string)=>{
   if(node.style.getPropertyValue(property)!==value)node.style.setProperty(property,value);
  };
  // All panels must move on the same layout sample. In reduced-motion
  // mode the global transition-duration rule activates the default "all"
  // transition on otherwise unanimated panels (notably the minimap).
  // Explicitly exclude geometric properties, even under that rule.
  const instant=(node:HTMLElement)=>{
   for(const [property,value] of [['transition-property','none'],['transition-duration','0s'],['transition-delay','0s']] as const){
    if(node.style.getPropertyValue(property)!==value||node.style.getPropertyPriority(property)!=='important')node.style.setProperty(property,value,'important');
   }
  };
  const put=(id:Id,p:DockPoint)=>{
   const n=nodes.get(id),r=rects.get(id);if(!n||!r)return;
   r.x=p.x;r.y=p.y;layout.positions[id]={x:p.x,y:p.y};
   instant(n);write(n,'left',p.x+'px');write(n,'top',p.y+'px');write(n,'right','auto');write(n,'bottom','auto');
  };
  const group=(start:Id)=>{
   const seen=new Set<Id>([start]);let changed=true;
   while(changed){changed=false;for(const l of layout.links){if(!rects.has(l.a)||!rects.has(l.b))continue;if(seen.has(l.a)&&!seen.has(l.b)){seen.add(l.b);changed=true;}if(seen.has(l.b)&&!seen.has(l.a)){seen.add(l.a);changed=true;}}}
   return [...seen];
  };
  const bounds=(members:Id[],positions:Map<Id,DockPoint>)=>{
   const a=members.map(id=>({...rects.get(id)!,...positions.get(id)!}));
   return {left:Math.min(...a.map(r=>r.x)),top:Math.min(...a.map(r=>r.y)),right:Math.max(...a.map(r=>r.x+r.width)),bottom:Math.max(...a.map(r=>r.y+r.height))};
  };
  const clampDelta=(members:Id[],positions:Map<Id,DockPoint>,dx:number,dy:number)=>{
   const b=bounds(members,positions);
   return {x:Math.max(-b.left,Math.min(Math.max(-b.left,root.clientWidth-b.right),dx)),y:Math.max(-b.top,Math.min(Math.max(-b.top,root.clientHeight-b.bottom),dy))};
  };
  const applyDelta=(members:Id[],positions:Map<Id,DockPoint>,d:DockPoint)=>{
   for(const id of members){const p=positions.get(id)!;put(id,{x:p.x+d.x,y:p.y+d.y});}
  };
  const refreshLocks=()=>{
   const active=new Set<string>();
   for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
    const a=ids[i],b=ids[j],r=rects.get(a),s=rects.get(b);if(!r||!s)continue;
    const k=pairKey(a,b),locked=layout.links.some(l=>pairKey(l.a,l.b)===k);
    const hit=contact(a,b,r,s);if(!hit)continue;active.add(k);
    let button=buttons.get(k);
    if(!button){
     button=document.createElement('button');button.type='button';button.className='seneternal-dock-junction-lock';
     Object.assign(button.style,{position:'absolute',width:'20px',height:'20px',padding:'0',border:'1px solid #b49762',borderRadius:'50%',background:'#302318',color:'#f0dcb4',display:'grid',placeItems:'center',boxShadow:'0 1px 4px #000a',transform:'translate(-50%,-50%)',pointerEvents:'auto',cursor:'pointer'});
     button.addEventListener('pointerdown',e=>e.stopPropagation());
     button.addEventListener('click',e=>{
      e.stopPropagation();const r=rects.get(a),s=rects.get(b);if(!r||!s)return;
      const index=layout.links.findIndex(l=>pairKey(l.a,l.b)===k);
      if(index>=0)layout.links.splice(index,1);
      else{const c=contact(a,b,r,s);if(!c)return;layout.links.push(c.link);}
      save(layout);refreshLocks();
     });
     overlay.appendChild(button);buttons.set(k,button);
    }
    if(button.getAttribute('aria-pressed')!==String(locked)){button.setAttribute('aria-pressed',String(locked));button.innerHTML=icon(locked);button.style.background=locked?'#6b4a30':'#302318';button.title=(locked?'Unlock':'Lock')+' adjoining panels';button.setAttribute('aria-label',button.title+' '+a+' and '+b);}
    const segment=parseFloat(getComputedStyle(root).getPropertyValue('--seneternal-gold-control-size'))||34;
    const diameter=20*segment/34;
    write(button,'width',diameter+'px');write(button,'height',diameter+'px');
    const glyph=button.querySelector('svg');if(glyph){glyph.style.width=12*segment/34+'px';glyph.style.height=12*segment/34+'px';}
    instant(button);write(button,'left',hit.x+'px');write(button,'top',hit.y+'px');
   }
   for(const [k,b] of buttons)if(!active.has(k)){b.remove();buttons.delete(k);}
  };
  const measure=()=>{
   const b=root.getBoundingClientRect();
   for(const id of ids){
    const n=root.querySelector<HTMLElement>(selectors[id]),old=nodes.get(id);
    if(old!==n){if(old)observed.unobserve(old);nodes.delete(id);rects.delete(id);if(n){nodes.set(id,n);observed.observe(n);styleObserver.observe(n,{attributes:true,attributeFilter:['style','class','data-scoreboard']});}}
   }
   for(const n of nodes.values())instant(n);
   const gold=nodes.get('gold'),width=gold?Math.min(root.clientWidth-18,gold.getBoundingClientRect().width):Math.min(root.clientWidth-18,250);
   const receiptNode=nodes.get('receipt'),mapNode=nodes.get('map');
   if(mapNode){const segment=parseFloat(getComputedStyle(root).getPropertyValue('--seneternal-gold-control-size'))||34;write(mapNode,'--map-segment',segment+'px');}
   if(receiptNode&&width>0)write(receiptNode,'width',width+'px');
   const gBox=gold?.getBoundingClientRect(),rBox=receiptNode?.getBoundingClientRect();
   const strip=mapNode?.dataset.scoreboard==='true';
   const sideBySide=!!(gBox&&rBox&&Math.abs(gBox.top-rBox.top)<=8&&Math.max(gBox.left,rBox.left)-Math.min(gBox.right,rBox.right)>=-1&&Math.max(gBox.left,rBox.left)-Math.min(gBox.right,rBox.right)<=8);
   const span=gBox&&rBox&&sideBySide?Math.max(gBox.right,rBox.right)-Math.min(gBox.left,rBox.left):width+(rBox?.width??width)+4;
   if(mapNode&&width>0){write(mapNode,'width',Math.min(root.clientWidth-18,strip?span:width)+'px');write(mapNode,'height',strip?(gBox?.height??rBox?.height??42)+'px':'auto');}
   for(const [id,n] of nodes){
    const r=n.getBoundingClientRect();if(r.width<=0||r.height<=0){rects.delete(id);continue;}
    const pos=layout.positions[id];
    rects.set(id,{x:pos?.x??r.left-b.left,y:pos?.y??r.top-b.top,width:r.width,height:r.height});
   }
   const g=rects.get('gold'),m=rects.get('map'),receipt=rects.get('receipt');
   // When a strip is docked below (or above) two adjoining controls, its
   // leading edge is the pair's leading edge, irrespective of which one
   // holds the lock. Preserve this normalized offset through future resizes.
   if(strip&&sideBySide&&g&&receipt&&m){
    const left=Math.min(g.x,receipt.x);
    const top=Math.min(g.y,receipt.y),bottom=Math.max(g.y+g.height,receipt.y+receipt.height);
    const verticalLinks=layout.links.filter(l=>(l.a==='map'||l.b==='map')&&(l.side==='top'||l.side==='bottom'));
    const near=Math.abs(m.y-bottom)<=8||Math.abs(m.y+m.height-top)<=8;
    if(verticalLinks.length||near){
     m.x=left;layout.positions.map={x:left,y:m.y};
     for(const l of verticalLinks){const other=rects.get(l.a==='map'?l.b:l.a);if(!other)continue;l.along=l.a==='map'?(other.x-left)/Math.max(1,m.width):(left-other.x)/Math.max(1,other.width);}
    }
   }
   if(g&&receipt&&!layout.positions.receipt){
    const p=dockPosition(g,receipt.width,receipt.height,{side:'bottom',align:0});
    if(p.x>=0&&p.y>=0&&p.x+receipt.width<=root.clientWidth&&p.y+receipt.height<=root.clientHeight){receipt.x=p.x;receipt.y=p.y;}
   }
   if(g&&m&&!layout.positions.map){
    const candidates=[dockPosition(g,m.width,m.height,{side:'top',align:0}),dockPosition(g,m.width,m.height,{side:'right',align:1}),dockPosition(g,m.width,m.height,{side:'left',align:1}),dockPosition(g,m.width,m.height,{side:'bottom',align:0})];
    const fit=candidates.find(p=>p.x>=0&&p.y>=0&&p.x+m.width<=root.clientWidth&&p.y+m.height<=root.clientHeight);
    if(fit){m.x=fit.x;m.y=fit.y;}
   }
  };
  const fit=()=>{
   frame=0;if(disposed||dragging)return;measure();
   const done=new Set<Id>();
   for(const id of ids){
    if(done.has(id)||!rects.has(id))continue;
    const members=group(id),positions=new Map<Id,DockPoint>();
    const first=rects.get(id)!;positions.set(id,{x:first.x,y:first.y});
    // Traverse the stored junctions in both directions. Normalized seam
    // offsets preserve alignment when the shared control size changes.
    let progress=true;
    while(progress){progress=false;for(const l of layout.links){
     const a=rects.get(l.a),b=rects.get(l.b);if(!a||!b)continue;
     const pa=positions.get(l.a),pb=positions.get(l.b);
     if(pa&&!pb){positions.set(l.b,linkedPosition({...a,...pa},b,l));progress=true;}
     else if(pb&&!pa){
      const vertical=l.side==='top'||l.side==='bottom';
      const ax=vertical?pb.x-a.width*l.along:l.side==='right'?pb.x-a.width-l.gap:pb.x+b.width+l.gap;
      const ay=vertical?(l.side==='bottom'?pb.y-a.height-l.gap:pb.y+b.height+l.gap):pb.y-a.height*l.along;
      positions.set(l.a,{x:ax,y:ay});progress=true;
     }
    }}
    for(const m of members){if(!positions.has(m)){const r=rects.get(m)!;positions.set(m,{x:r.x,y:r.y});}done.add(m);}
    applyDelta(members,positions,clampDelta(members,positions,0,0));
   }
   refreshLocks();
  };
  function schedule(){if(!disposed&&!frame)frame=requestAnimationFrame(fit);}
  const mutation=new MutationObserver(schedule);
  mutation.observe(root,{childList:true});
  // React can reapply a panel's inline defaults during a view transition.
  // Observe only dock elements, not the busy tabletop subtree.
  const styleObserver=new MutationObserver(schedule);
  for(const id of ids){const n=root.querySelector<HTMLElement>(selectors[id]);if(n)styleObserver.observe(n,{attributes:true,attributeFilter:['style','class','data-scoreboard']});}
  // Take ownership only after existing docks have had their initial layout.
  root.dataset.linkedTableDocks='true';
  const moveGroup=(members:Id[],base:Map<Id,DockPoint>,dx:number,dy:number)=>{
   let delta=clampDelta(members,base,dx,dy),best=25;
   for(const id of members){
    const r=rects.get(id)!,p=base.get(id)!;
    for(const [other,target] of rects){
     if(members.includes(other))continue;
     for(const side of ['top','bottom','left','right'] as const)for(const align of [0,.5,1] as const){
      const candidate=dockPosition(target,r.width,r.height,{side,align});
      const d={x:candidate.x-p.x,y:candidate.y-p.y};
      const distance=Math.hypot(d.x-dx,d.y-dy);
      if(distance>best)continue;
      const clamped=clampDelta(members,base,d.x,d.y);
      if(Math.abs(clamped.x-d.x)>.5||Math.abs(clamped.y-d.y)>.5)continue;
      // A snap must not put any member on top of a different panel.
      if(members.some(m=>{const v=rects.get(m)!,q=base.get(m)!;return [...rects].some(([o,t])=>!members.includes(o)&&Math.min(q.x+d.x+v.width,t.x+t.width)-Math.max(q.x+d.x,t.x)>2&&Math.min(q.y+d.y+v.height,t.y+t.height)-Math.max(q.y+d.y,t.y)>2);}))continue;
      best=distance;delta=d;
     }
    }
   }
   applyDelta(members,base,delta);refreshLocks();
  };
  let stopDrag:(()=>void)|null=null,lastMapTap=0;
  const down=(e:PointerEvent)=>{
   if(e.button!==0||!(e.target instanceof Element))return;
   const id=ids.find(i=>e.target instanceof Element&&e.target.closest(handles[i]));if(!id||!rects.has(id))return;
   e.preventDefault();e.stopImmediatePropagation();
   stopDrag?.();fit();const members=group(id),base=new Map(members.map(m=>{const r=rects.get(m)!;return [m,{x:r.x,y:r.y}] as const;}));
   const startX=e.clientX,startY=e.clientY,pointer=e.pointerId;
   const handle=(e.target as Element).closest<HTMLElement>(handles[id])!;
   let moved=false,held=false;dragging=true;
   const toggleMap=()=>root.dispatchEvent(new CustomEvent('seneternal-toggle-scoreboard'));
   const holdTimer=id==='map'?window.setTimeout(()=>{if(!moved){held=true;lastMapTap=0;toggleMap();}},500):0;
   try{handle.setPointerCapture(pointer);}catch{}
   root.dataset.linkedDockDragging=id;
   const update=(v:PointerEvent)=>{
    const dx=v.clientX-startX,dy=v.clientY-startY;
    if(!moved&&Math.hypot(dx,dy)<4)return;
    // A busy renderer can delay pointer delivery past the hold timer.
    // Movement always wins: undo any provisional hold toggle and continue
    // the original drag from its captured origin.
    if(held){held=false;toggleMap();}
    if(holdTimer)window.clearTimeout(holdTimer);
    if(!moved)root.dispatchEvent(new CustomEvent('seneternal-linked-dock-resize',{bubbles:true,detail:'close'}));
    moved=true;moveGroup(members,base,dx,dy);
   };
   const move=(v:PointerEvent)=>{if(v.pointerId!==pointer)return;v.preventDefault();v.stopImmediatePropagation();update(v);};
   const stop=()=>{
    if(holdTimer)window.clearTimeout(holdTimer);
    window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);
    try{if(handle.hasPointerCapture(pointer))handle.releasePointerCapture(pointer);}catch{}
    dragging=false;stopDrag=null;delete root.dataset.linkedDockDragging;schedule();
   };
   const up=(v:PointerEvent)=>{
    if(v.pointerId!==pointer)return;
    v.preventDefault();v.stopImmediatePropagation();
    // The final coordinates are authoritative even when a slow browser
    // coalesces move events or drops the last one under renderer load.
    if(v.type==='pointerup')update(v);
    stop();
    if(moved){lastMapTap=0;save(layout);schedule();}
    else if(id==='map'&&!held&&v.type==='pointerup'){const now=v.timeStamp;if(lastMapTap&&now-lastMapTap<=420){lastMapTap=0;toggleMap();}else lastMapTap=now;}
    else if(id==='gold'&&v.type==='pointerup')root.dispatchEvent(new CustomEvent('seneternal-linked-dock-resize',{bubbles:true,detail:'toggle'}));
   };
   stopDrag=stop;window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
  };
  const key=(e:KeyboardEvent)=>{
   if(!(e.target instanceof Element)||!['Enter',' '].includes(e.key))return;
   const id=(['receipt','map'] as const).find(i=>e.target instanceof Element&&e.target.closest(handles[i]));if(!id)return;
   fit();const g=rects.get('gold'),r=rects.get(id);if(!g||!r)return;
   e.preventDefault();e.stopImmediatePropagation();
   const members=group(id),base=new Map(members.map(m=>{const q=rects.get(m)!;return [m,{x:q.x,y:q.y}] as const;}));
   const p=dockPosition(g,r.width,r.height,{side:id==='receipt'?'bottom':'top',align:0});
   if(!members.includes('gold'))applyDelta(members,base,clampDelta(members,base,p.x-r.x,p.y-r.y));
   save(layout);refreshLocks();
  };
  root.addEventListener('pointerdown',down,true);root.addEventListener('keydown',key,true);
  fit();schedule();
  return()=>{disposed=true;stopDrag?.();if(frame)cancelAnimationFrame(frame);observed.disconnect();mutation.disconnect();styleObserver.disconnect();root.removeEventListener('pointerdown',down,true);root.removeEventListener('keydown',key,true);delete root.dataset.linkedTableDocks;for(const b of buttons.values())b.remove();};
 },[root]);
 return <div ref={layer} className="seneternal-dock-lock-layer" style={{position:'absolute',inset:0,zIndex:225,pointerEvents:'none'}}/>;
}
