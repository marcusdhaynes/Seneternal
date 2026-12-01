/** Short, monotonic ease with no overshoot or frame-rate dependency. */
export const BOOK_SCALE_DURATION_MS=145;
export function bookScaleFrame(from:number,to:number,elapsedMs:number){
 const t=Math.max(0,Math.min(1,elapsedMs/BOOK_SCALE_DURATION_MS));
 if(t===0)return from;
 if(t===1)return to;
 const ease=t*t*(3-2*t);
 return from+(to-from)*ease;
}
