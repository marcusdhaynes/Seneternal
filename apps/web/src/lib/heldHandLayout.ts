// A hand position is private presentation state, not a tabletop move.
// Normalized anchors survive resizing; only overlapping local groups fan.
export type HandPoint={x:number;y:number};
export type HandPositions=Record<string,HandPoint>;
export type HandGeometry={width:number;height:number;cardWidth:number;cardHeight:number};
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const valid=(p:unknown):p is HandPoint=>!!p&&typeof p==='object'&&Number.isFinite((p as HandPoint).x)&&Number.isFinite((p as HandPoint).y);
export function handPoint(x:number,y:number,rect:{left:number;top:number;width:number;height:number}):HandPoint{
 return {x:clamp((x-rect.left)/Math.max(1,rect.width)),y:clamp((y-rect.top)/Math.max(1,rect.height))};
}
export function readHandPositions(raw:string|null):HandPositions{
 try{
  const value=JSON.parse(raw||'{}');
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  return Object.fromEntries(Object.entries(value).filter(([,p])=>valid(p)).map(([id,p])=>[id,{x:clamp((p as HandPoint).x),y:clamp((p as HandPoint).y)}]));
 }catch{return {};}
}
export function fillHandPositions(ids:readonly string[],saved:HandPositions,g:HandGeometry):HandPositions{
 const missing=ids.filter(id=>!Object.hasOwn(saved,id)||!valid(saved[id]));
 if(!missing.length)return saved;
 const next={...saved},width=Math.max(1,g.width);
 const active=ids.filter(id=>Object.hasOwn(saved,id)&&valid(saved[id])).map(id=>saved[id]);
 const gap=Math.min(73,Math.max(13,(Math.max(180,width)-110)/Math.max(1,ids.length-1)))/width;
 const edge=Math.min(.25,g.cardWidth/(2*width));
 const set=(id:string,p:HandPoint)=>Object.defineProperty(next,id,{value:p,writable:true,enumerable:true,configurable:true});
 if(!active.length){
  missing.forEach((id,i)=>set(id,{x:clamp(.5+(i-(missing.length-1)/2)*gap,edge,1-edge),y:.78}));
 }else{
  for(const id of missing){
   const rightmost=active.reduce((a,p)=>p.x>a.x?p:a,active[0]);
   const candidates=[{x:clamp(rightmost.x+gap,edge,1-edge),y:rightmost.y},...Array.from({length:21},(_,i)=>({x:edge+(1-2*edge)*i/20,y:.78}))];
   const free=candidates.find(p=>active.every(q=>Math.abs(q.x-p.x)>=gap*.85||Math.abs(q.y-p.y)>.4));
   const p=free??candidates.reduce((best,p)=>Math.min(...active.map(q=>Math.hypot((q.x-p.x)*width,(q.y-p.y)*g.height)))>Math.min(...active.map(q=>Math.hypot((q.x-best.x)*width,(q.y-best.y)*g.height)))?p:best,candidates[0]);
   set(id,p);active.push(p);
  }
 }
 return next;
}
export function placeHandCards(saved:HandPositions,ids:readonly string[],point:HandPoint,g:HandGeometry):HandPositions{
 const next={...saved},gap=Math.min(24,g.cardWidth*.2)/Math.max(1,g.width);
 ids.forEach((id,i)=>Object.defineProperty(next,id,{value:{x:clamp(point.x+(i-(ids.length-1)/2)*gap),y:clamp(point.y)},enumerable:true,configurable:true,writable:true}));
 return next;
}
export function layoutHand(ids:readonly string[],positions:HandPositions,g:HandGeometry){
 const width=Math.max(1,g.width),height=Math.max(1,g.height);
 const cards=ids.map(id=>({id,...positions[id]})).sort((a,b)=>a.x-b.x||a.y-b.y||a.id.localeCompare(b.id));
 const seen=new Set<number>(),result:{id:string;x:number;y:number;angle:number;z:number}[]=[];
 for(let i=0;i<cards.length;i++){
  if(seen.has(i))continue;
  const group=[i];seen.add(i);
  for(let j=0;j<group.length;j++){
   const a=cards[group[j]];
   for(let k=0;k<cards.length;k++){
    if(seen.has(k))continue;
    const b=cards[k];
    if(Math.hypot((a.x-b.x)*width/(g.cardWidth*.86),(a.y-b.y)*height/(g.cardHeight*.52))<=1){seen.add(k);group.push(k);}
   }
  }
  group.sort((a,b)=>a-b);
  const xs=group.map(k=>cards[k].x*width),mid=(group.length-1)/2;
  // Keep the chosen anchors unless overlap would completely hide a card.
  // Spread only the local group around its own mean, never the hand center.
  const minGap=Math.min(18,g.cardWidth*.18,width/Math.max(1,group.length-1));
  const spread=xs.map((x,j)=>j?Math.max(x,xs[j-1]):x);
  for(let j=1;j<spread.length;j++)spread[j]=Math.max(spread[j],spread[j-1]+minGap);
  const shift=(xs.reduce((n,x)=>n+x,0)-spread.reduce((n,x)=>n+x,0))/spread.length;
  const bounded=clamp(shift,-spread[0],width-spread[spread.length-1]);
  group.forEach((k,j)=>result.push({id:cards[k].id,x:(spread[j]+bounded)/width,y:cards[k].y,angle:clamp((j-mid)*4,-12,12),z:10+k}));
 }
 return result.sort((a,b)=>a.z-b.z);
}
