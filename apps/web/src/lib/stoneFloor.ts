/** Seamless satin stone tiles. A single baked color map contains tile
 * joints, edge bevels and low-contrast mineral structure. No normal map,
 * live shadows or external artwork are required. */
export const STONE_TILE_SIZES={balanced:512,high:1024,ultra:2048} as const;
const TAU=Math.PI*2;
const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
const clamp=(n:number)=>Math.max(0,Math.min(255,Math.round(n)));
export function stoneFloorPixels(size:number,base:readonly [number,number,number],
  marble=false):Uint8ClampedArray{
  if(![64,128,256,512,1024,2048].includes(size))throw Error('Unsupported stone resolution');
  const pixels=new Uint8ClampedArray(size*size*4);
  const wave=new Float32Array(size),warp=new Float32Array(size);
  for(let i=0;i<size;i++){
    const a=i/size*TAU;
    wave[i]=Math.sin(a)+.35*Math.sin(a*3+1.1);
    warp[i]=Math.cos(a*2+.6)+.3*Math.sin(a*5);
  }
  const samples=4096,mask=samples-1;
  const sine=new Float32Array(samples);
  for(let i=0;i<samples;i++)sine[i]=Math.sin(i*TAU/samples);
  const sin=(a:number)=>sine[Math.round(a*samples/TAU)&mask];
  const tiles=2,period=size/tiles;
  const grout=Math.max(1,size/512),bevel=Math.max(1,size/256);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const tx=Math.floor(x/period),ty=Math.floor(y/period);
    const lx=x%period,ly=y%period;
    const edge=Math.min(lx,ly,period-1-lx,period-1-ly);
    const tileShift=(hash(tx,ty,83)-.5)*(marble?10:14);
    const grain=(hash(x,y,29)-.5)*(marble?5:10);
    const cloud=wave[x]*warp[y]*3+wave[y]*warp[x]*2;
    const v=sin(TAU*(x+2*y)/size+warp[x]*.72+wave[y]*.6);
    const vein=marble?-Math.max(0,1-Math.abs(v)*10)*21:Math.abs(v)*2.5;
    let shade=tileShift+grain+cloud+vein;
    if(edge<grout)shade=marble?-40:-24;
    else if(edge<grout+bevel){
      const bright=lx<grout+bevel||ly<grout+bevel;
      shade+=(bright?10:-13)*(1-(edge-grout)/bevel);
    }
    const i=(y*size+x)*4;
    pixels[i]=clamp(base[0]+shade);
    pixels[i+1]=clamp(base[1]+shade*.95);
    pixels[i+2]=clamp(base[2]+shade*.9);
    pixels[i+3]=255;
  }
  return pixels;
}
export function stoneFloorCanvas(size:number,base:readonly [number,number,number],marble=false):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Stone canvas unavailable');
  const data=ctx.createImageData(size,size);
  data.data.set(stoneFloorPixels(size,base,marble));ctx.putImageData(data,0,0);
  return canvas;
}
