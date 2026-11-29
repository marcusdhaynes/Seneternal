/** Seamless longitudinal hardwood grain, independent of the table's light.
 * One deterministic raster, no external images or per-frame work.
 */
export const TIMBER_TILE_SIZES={balanced:512,high:1024,ultra:2048} as const;
const TAU=Math.PI*2;
const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
};
const byte=(v:number)=>Math.max(0,Math.min(255,Math.round(v)));
export function timberPixels(size:number,base:readonly [number,number,number],seed=841):Uint8ClampedArray{
  if(![64,128,256,512,1024,2048].includes(size))throw Error('Unsupported timber resolution');
  const pixels=new Uint8ClampedArray(size*size*4);
  const warp=new Float32Array(size),fineWarp=new Float32Array(size);
  for(let x=0;x<size;x++){
    const u=TAU*x/size;
    warp[x]=.11*Math.sin(u+seed)+.065*Math.sin(2*u+.7)+.024*Math.sin(5*u+seed*.21);
    fineWarp[x]=.17*Math.sin(u*3+seed*.04)+.09*Math.cos(u*7);
  }
  // Periodic lookup tables keep expensive trigonometry out of the pixel
  // loop. Even the 2048px optional mode only builds these 8192 entries.
  const count=8192,mask=count-1,scale=count/TAU;
  const growth=new Float32Array(count),pore=new Float32Array(count),sine=new Float32Array(count);
  for(let i=0;i<count;i++){
    const phase=TAU*i/count;
    const ring=Math.sin(12*phase+.9*Math.sin(3*phase));
    const latewood=Math.pow(Math.max(0,Math.cos(21*phase+.55*Math.sin(4*phase))),7);
    growth[i]=ring*8-latewood*12;
    pore[i]=Math.pow(Math.max(0,Math.sin(phase)),12);
    sine[i]=Math.sin(phase);
  }
  for(let y=0;y<size;y++){
    const v=TAU*y/size;
    for(let x=0;x<size;x++){
      const phase=v+warp[x]+fineWarp[x]*.045;
      const vessels=pore[Math.round((79*phase+fineWarp[x])*scale)&mask];
      const pores=hash(x,y,seed+73);
      const grain=growth[Math.round(phase*scale)&mask]-vessels*5+(pores-.5)*5;
      const variation=sine[Math.round((3*v+warp[x]*3)*scale)&mask]*3.5;
      const i=(y*size+x)*4;
      pixels[i]=byte(base[0]+grain+variation);
      pixels[i+1]=byte(base[1]+grain*.73+variation*.7);
      pixels[i+2]=byte(base[2]+grain*.53+variation*.5);
      pixels[i+3]=255;
    }
  }
  return pixels;
}
export function timberCanvas(size:number,base:readonly [number,number,number],seed=841):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Timber canvas unavailable');
  const data=ctx.createImageData(size,size);
  data.data.set(timberPixels(size,base,seed));ctx.putImageData(data,0,0);
  return canvas;
}
