export type DragPoint={id:string;x:number;y:number};
export type DragTrack={from:DragPoint[];to:DragPoint[];start:number;duration:number};
/** First motion has no buffering; subsequent packets blend from the
 * presently painted pose over a short capped interval. Never extrapolate
 * beyond an authenticated relay target or add one full network interval. */
export function remoteDragTrack(to:DragPoint[],previous:DragTrack|undefined,now:number,interval:number):DragTrack{
 if(!previous)return {from:to,to,start:now,duration:0};
 const prior=new Map(sampleRemoteDrag(previous,now).map(p=>[p.id,p]));
 return {from:to.map(p=>prior.get(p.id)??p),to,start:now,duration:Math.max(16,Math.min(52,interval*.6))};
}
export function sampleRemoteDrag(track:DragTrack,now:number):DragPoint[]{
 const t=track.duration?Math.max(0,Math.min(1,(now-track.start)/track.duration)):1;
 if(t>=1)return track.to;
 return track.to.map((p,i)=>({id:p.id,x:track.from[i].x+(p.x-track.from[i].x)*t,y:track.from[i].y+(p.y-track.from[i].y)*t}));
}

/** Restore every object previously moved by this preview, even when the
 * carrier graph changed before stop arrived. Only latest authoritative
 * object coordinates may replace a transient peer preview. */
export function restoreRemoteDragPoints(objects:readonly DragPoint[],derived:readonly DragPoint[],track?:DragTrack):DragPoint[]{
 const ids=new Set([...derived,...(track?.to??[])].map(p=>p.id));
 return objects.filter(p=>ids.has(p.id)).map(({id,x,y})=>({id,x,y}));
}
