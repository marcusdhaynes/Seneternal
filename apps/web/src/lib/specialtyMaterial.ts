/** Native, deterministic satin materials, generated once per selected
 * quality. No atlas enlargement, additional maps or live shader. */
export type SpecialtyFamily='leather'|'metal'|'glass';
const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
const clamp=(n:number)=>Math.max(0,Math.min(255,Math.round(n)));
export function specialtyMaterialPixels(size:number,base:readonly [number,number,number],family:SpecialtyFamily,seed=51):Uint8ClampedArray{
  if(![64,128,256,512,1024,2048].includes(size))throw Error('Unsupported material resolution');
  const p=new Uint8ClampedArray(size*size*4);
  const cells=48,scale=cells/size;
  const cx=new Float32Array(cells*cells),cy=new Float32Array(cells*cells);
  for(let y=0;y<cells;y++)for(let x=0;x<cells;x++){
    cx[y*cells+x]=.18+hash(x,y,seed)*.64;
    cy[y*cells+x]=.18+hash(x,y,seed+71)*.64;
  }
  const bands=new Float32Array(size),shine=new Float32Array(size);
  for(let y=0;y<size;y++){
    bands[y]=(hash(0,y,seed+13)-.5)*13+Math.sin(y*2*Math.PI*19/size)*2.5;
    shine[y]=Math.sin(y*2*Math.PI/size)*2.1;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let v=0;
    if(family==='leather'){
      const gx=x*scale,gy=y*scale,ix=Math.floor(gx),iy=Math.floor(gy);
      let first=10,second=10;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const cell=((iy+j+cells)%cells)*cells+(ix+i+cells)%cells;
        const dx=gx-(ix+i+cx[cell]),dy=gy-(iy+j+cy[cell]);
        const d=dx*dx+dy*dy;
        if(d<first){second=first;first=d;}else if(d<second)second=d;
      }
      const ridge=Math.min(1,(second-first)*5);
      v=-10*(1-ridge)+5*(1-Math.min(1,first))+(hash(x,y,seed+37)-.5)*7;
    }else if(family==='metal'){
      const fine=(hash(x,y,seed+33)-.5)*4;
      v=bands[y]+fine+shine[y];
    }else{
      v=shine[y]+shine[x]*.5+(hash(x,y,seed)-.5)*2;
    }
    const i=(y*size+x)*4;
    p[i]=clamp(base[0]+v);p[i+1]=clamp(base[1]+v*.92);p[i+2]=clamp(base[2]+v*.83);p[i+3]=255;
  }
  return p;
}
export function specialtyMaterialCanvas(size:number,base:readonly [number,number,number],family:SpecialtyFamily,seed=51):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Material canvas unavailable');
  const data=ctx.createImageData(size,size);
  data.data.set(specialtyMaterialPixels(size,base,family,seed));ctx.putImageData(data,0,0);return canvas;
}
