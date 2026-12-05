/** Normalized, player-private hand anchors. Layout never relocates existing anchors. */
export function heldCardWidth(viewportWidth:number,viewportHeight:number):number{
  return viewportHeight<=570?86:Math.min(116,Math.max(82,viewportWidth*.105));
}
export function handAnchorAt(pixel:number,railWidth:number,cardWidth:number):number{
  const span=railWidth-cardWidth;
  return span<=0?.5:Math.max(0,Math.min(1,(pixel-cardWidth/2)/span));
}
/** New cards occupy available space, without moving any previously placed card. */
export function fillHandAnchors(ids:readonly string[],saved:ReadonlyMap<string,number>,railWidth:number,cardWidth:number):Map<string,number>{
  const result=new Map<string,number>();
  for(const id of ids){
    const x=saved.get(id);
    if(x!==undefined&&Number.isFinite(x))result.set(id,Math.max(0,Math.min(1,x)));
  }
  const step=Math.min(1,cardWidth*.72/Math.max(1,railWidth-cardWidth));
  for(const id of ids){
    if(result.has(id))continue;
    const xs=[...result.values()].sort((a,b)=>a-b);
    let x=0;
    if(xs.length){
      const available=[0,...xs.map(n=>n+step)].find(n=>n<=1&&xs.every(other=>Math.abs(n-other)>=step-1e-8));
      if(available!==undefined)x=available;
      else {
        const gaps=[0,...xs,1];
        let largest=-1;
        for(let i=1;i<gaps.length;i++){const gap=gaps[i]-gaps[i-1];if(gap>largest){largest=gap;x=(gaps[i]+gaps[i-1])/2;}}
      }
    }
    result.set(id,x);
  }
  return result;
}
/** Only nearby cards fan, and each independent group has its own center of rotation.
 * The strength fades continuously to zero as neighboring cards separate. */
export function layoutHeldHand(anchors:ReadonlyMap<string,number>,railWidth:number,cardWidth:number):{id:string;x:number;angle:number;lift:number}[]{
  const sorted=[...anchors].map(([id,x])=>({id,x,angle:0,lift:0})).sort((a,b)=>a.x-b.x||a.id.localeCompare(b.id));
  const span=Math.max(1,railWidth-cardWidth),threshold=cardWidth*.85;
  for(let first=0;first<sorted.length;){
    let last=first;
    while(last+1<sorted.length&&(sorted[last+1].x-sorted[last].x)*span<threshold)last++;
    if(last>first){
      const mid=(first+last)/2;
      for(let i=first;i<=last;i++){
        const left=i>first?(sorted[i].x-sorted[i-1].x)*span:threshold;
        const right=i<last?(sorted[i+1].x-sorted[i].x)*span:threshold;
        const strength=Math.max(0,1-Math.min(left,right)/threshold);
        const t=(i-mid)/Math.max(.5,(last-first)/2);
        sorted[i].angle=t*30*Math.sqrt(strength);
        sorted[i].lift=cardWidth*.19*(1-t*t)*Math.sqrt(strength);
      }
    }
    first=last+1;
  }
  return sorted;
}
