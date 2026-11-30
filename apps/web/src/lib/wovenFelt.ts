/** Seamless wool nap synthesized offline in one bounded pixel pass.
 * The macro lighting belongs to the table, never to a repeating tile.
 * All periodic fields are sampled on a torus so adjacent tiles join.
 */
export const FELT_TILE_SIZES={balanced:512,high:1024,ultra:2048} as const;
export type FeltQuality=keyof typeof FELT_TILE_SIZES;
const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
function field(size:number,cellsX:number,cellsY:number,seed:number){
  const result=new Float32Array(size*size);
  const grid=new Float32Array(cellsX*cellsY);
  for(let y=0;y<cellsY;y++)for(let x=0;x<cellsX;x++)grid[y*cellsX+x]=hash(x,y,seed)-.5;
  const xs=new Int32Array(size),xt=new Float32Array(size);
  for(let x=0;x<size;x++){
    const p=x*cellsX/size,i=Math.floor(p),t=p-i;
    xs[x]=i;xt[x]=t*t*(3-2*t);
  }
  for(let y=0;y<size;y++){
    const p=y*cellsY/size,i=Math.floor(p),t=p-i,b=t*t*(3-2*t);
    const arow=i*cellsX,brow=((i+1)%cellsY)*cellsX;
    for(let x=0;x<size;x++){
      const a=xs[x],c=(a+1)%cellsX,u=xt[x];
      const v0=grid[arow+a]+(grid[arow+c]-grid[arow+a])*u;
      const v1=grid[brow+a]+(grid[brow+c]-grid[brow+a])*u;
      result[y*size+x]=v0+(v1-v0)*b;
    }
  }
  return result;
}
const byte=(v:number)=>Math.max(0,Math.min(255,Math.round(v)));
/** Export the pure pixel generator for deterministic regression tests. */
export function wovenFeltPixels(size:number,base:readonly [number,number,number],seed=713):
  Uint8ClampedArray{
  if(![64,128,256,512,1024,2048].includes(size))throw Error('Unsupported felt resolution');
  // Distinct visible-scale tufts and fine directional nap. Large smooth
  // clouds are deliberately subdued so the fabric never resembles blur.
  const cloud=field(size,19,23,seed);
  const nap=field(size,Math.min(96,size/2),Math.min(40,size/2),seed+31);
  const cross=field(size,Math.min(48,size/2),Math.min(112,size/2),seed+79);
  const pixels=new Uint8ClampedArray(size*size*4);
  // Keep the yarn scale in world units, not pixels or quality level.
  const fibres=Math.min(128,size/2);
  const wx=new Float32Array(size),wy=new Float32Array(size);
  for(let i=0;i<size;i++){
    wx[i]=Math.sin(i*2*Math.PI*fibres/size);
    wy[i]=Math.sin(i*2*Math.PI*(fibres-3)/size);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=y*size+x,i=p*4;
    const fine=hash(x,y,seed+119)-.5;
    // Local directional contrast reads as raised and recessed fibres.
    // Wrapped neighbour differences create a crisp highlight/shadow pair.
    const prev=y*size+(x+size-1)%size;
    const above=((y+size-1)%size)*size+x;
    const relief=(nap[p]-nap[prev])*12+(cross[p]-cross[above])*10;
    const yarn=(wx[x]*wy[y])*(3.4+nap[p]*2);
    const v=cloud[p]*7+nap[p]*18+cross[p]*15+yarn+fine*11+relief;
    pixels[i]=byte(base[0]+v*.79);
    pixels[i+1]=byte(base[1]+v);
    pixels[i+2]=byte(base[2]+v*.86);
    pixels[i+3]=255;
  }
  return pixels;
}
export function wovenFeltCanvas(size:number,base:readonly [number,number,number],seed=713):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Felt canvas unavailable');
  const data=ctx.createImageData(size,size);
  data.data.set(wovenFeltPixels(size,base,seed));ctx.putImageData(data,0,0);
  return canvas;
}

/** Bake distinct curved wool staples into the already-generated albedo.
 * Three batched paths, with wrapped edges; zero runtime lighting cost.
 * The random pattern is stable at every quality and across board rebuilds.
 */
export function addWoolNap(canvas:HTMLCanvasElement,seed=713):void{
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const size=canvas.width,scale=size/512;
  const count=14500;
  for(let layer=0;layer<3;layer++){
    let state=(seed+layer*911)>>>0;
    const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    ctx.beginPath();
    for(let i=0;i<count;i++){
      const x=random()*size,y=random()*size;
      const direction=(random()-.5)*Math.PI*.95+(i%5===0?Math.PI*.5:0);
      const length=(2.1+random()*5.4)*scale;
      const dx=Math.cos(direction)*length,dy=Math.sin(direction)*length;
      const bend=(random()-.5)*length*.65;
      const margin=length+2*scale;
      const ox=x<margin?[0,size]:x>size-margin?[0,-size]:[0];
      const oy=y<margin?[0,size]:y>size-margin?[0,-size]:[0];
      for(const a of ox)for(const b of oy){
        ctx.moveTo(x+a,y+b);
        ctx.quadraticCurveTo(x+a+dx*.5-bend,y+b+dy*.5+bend,x+a+dx,y+b+dy);
      }
    }
    ctx.lineCap='round';
    ctx.lineWidth=[.68,.8,.4][layer]*scale;
    ctx.strokeStyle=['rgba(2,13,8,.24)','rgba(183,208,168,.20)','rgba(226,228,190,.12)'][layer];
    ctx.stroke();
  }
}
