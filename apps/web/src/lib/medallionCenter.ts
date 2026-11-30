export type PixelBounds={left:number;right:number;top:number;bottom:number};
export function pixelBounds(alpha:ArrayLike<number>,width:number,height:number,threshold=128):PixelBounds|null{
 let left=width,right=-1,top=height,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   if(alpha[y*width+x]<threshold)continue;
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return right<0?null:{left,right,top,bottom};
}
export function centerOffset(bounds:PixelBounds,x:number,y:number){
 return {x:x-(bounds.left+bounds.right+1)/2,y:y-(bounds.top+bounds.bottom+1)/2};
}
