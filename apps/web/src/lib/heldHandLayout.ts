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
  const step=Math.min(1,cardWidth*.36/Math.max(1,railWidth-cardWidth));
  for(const id of ids){
    if(result.has(id))continue;
    const xs=[...result.values()].sort((a,b)=>a-b);
    let x=.5;
    if(xs.length){
      // Extend the right edge of the existing hand with a readable
      // overlap, then the left edge. Preserve manually separated groups.
      const free=(n:number)=>n>=0&&n<=1&&xs.every(other=>Math.abs(n-other)>=step-1e-8);
      const right=xs[xs.length-1]+step,left=xs[0]-step;
      if(free(right))x=right;
      else if(free(left))x=left;
      else {
        const available=xs.flatMap(n=>[n+step,n-step]).filter(free)
          .sort((a,b)=>Math.abs(a-.5)-Math.abs(b-.5)||b-a);
        if(available.length)x=available[0];
        else{
          const gaps=[0,...xs,1];
          let largest=-1;
          for(let i=1;i<gaps.length;i++){const gap=gaps[i]-gaps[i-1];if(gap>largest){largest=gap;x=(gaps[i]+gaps[i-1])/2;}}
        }
      }
    }
    result.set(id,x);
  }
  return result;
}
/** Soft magnetic insertion: snap only the arriving card, never its neighbors.
 * Candidate slots follow physical left-to-right order and retain open gaps. */
export function snapHandAnchor(target:number,neighbors:ReadonlyMap<string,number>,railWidth:number,cardWidth:number):number{
  const span=Math.max(1,railWidth-cardWidth),pitch=cardWidth*.36/span;
  const tolerance=cardWidth*.24/span,groupGap=cardWidth*.85/span;
  const xs=[...neighbors.values()].filter(Number.isFinite).sort((a,b)=>a-b);
  if(!xs.length)return target;
  const slots:number[]=[];
  for(let i=0;i<xs.length;i++){
    const x=xs[i],prev=xs[i-1],next=xs[i+1];
    if(prev===undefined||x-prev>=groupGap)slots.push(x-pitch);
    if(next===undefined||next-x>=groupGap)slots.push(x+pitch);
    else if(next>x)slots.push((x+next)/2);
  }
  const nearOccupied=xs.some(x=>Math.abs(x-target)<=cardWidth*.12/span);
  let best=target,dist=(nearOccupied?cardWidth*.48/span:tolerance)+1e-9;
  for(const x of slots){
    if(x<0||x>1)continue;
    const d=Math.abs(x-target);
    if(d<dist){best=x;dist=d;}
  }
  return best;
}
/** Independent circular fans. Every distinct bottom anchor lies on a shallow
 * circle and its card points radially outward, so top centers follow a
 * concentric smooth arc. Small groups have restrained angles; large groups
 * gain curvature gradually. Coincident anchors use virtual ranks for angles
 * only, retaining their saved horizontal positions. */
export function layoutHeldHand(anchors:ReadonlyMap<string,number>,railWidth:number,cardWidth:number):{id:string;x:number;angle:number;lift:number}[]{
  const sorted=[...anchors].map(([id,x])=>({id,x,angle:0,lift:0})).sort((a,b)=>a.x-b.x||a.id.localeCompare(b.id));
  const span=Math.max(1,railWidth-cardWidth),threshold=cardWidth*.85;
  for(let first=0;first<sorted.length;){
    let last=first;
    while(last+1<sorted.length&&(sorted[last+1].x-sorted[last].x)*span<threshold)last++;
    const count=last-first+1;
    if(count>1){
      const center=(sorted[first].x+sorted[last].x)/2;
      const realHalf=(sorted[last].x-sorted[first].x)*span/2;
      const half=Math.max(realHalf,cardWidth*.08*(count-1));
      const average=(2*realHalf)/(count-1);
      const proximity=Math.max(0,1-average/threshold);
      const edgeAngle=Math.min(16,3.8+2.15*(count-2))*Math.sqrt(proximity)*Math.PI/180;
      if(edgeAngle>1e-6){
        const radius=half/Math.sin(edgeAngle);
        const edgeHeight=Math.sqrt(Math.max(0,radius*radius-half*half));
        for(let i=first;i<=last;i++){
          const rank=(i-first)/(count-1)*2-1;
          const dx=realHalf>=half-1e-8?(sorted[i].x-center)*span:rank*half;
          sorted[i].angle=Math.asin(Math.max(-1,Math.min(1,dx/radius)))*180/Math.PI;
          sorted[i].lift=Math.max(0,Math.sqrt(Math.max(0,radius*radius-dx*dx))-edgeHeight);
        }
      }
    }
    first=last+1;
  }
  return sorted;
}
