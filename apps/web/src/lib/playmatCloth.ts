/** Actual interlaced warp/weft relief, baked into a shared 512px albedo.
 * Neutral yarn can be tinted for every printed pocket with no extra maps.
 * Periodic thread coordinates keep the tile continuous. */
export const PLAYMAT_WEAVE_SIZE=512;
const TAU=Math.PI*2;
const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
export function playmatWeavePixels(size=PLAYMAT_WEAVE_SIZE):Uint8ClampedArray{
  if(![128,256,512].includes(size))throw Error('Unsupported playmat weave size');
  const pixels=new Uint8ClampedArray(size*size*4);
  const threads=32,period=size/threads;
  const profile=new Float32Array(period);
  for(let i=0;i<period;i++)profile[i]=Math.sin(Math.PI*(i+.5)/period);
  const yarn=new Float32Array(threads*threads);
  for(let y=0;y<threads;y++)for(let x=0;x<threads;x++)yarn[y*threads+x]=(hash(x,y,23)-.5)*8;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const ix=Math.floor(x/period),iy=Math.floor(y/period);
    const u=x%period,v=y%period;
    const horizontal=((ix+iy)&1)===0;
    const top=horizontal?profile[v]:profile[u],bottom=horizontal?profile[u]:profile[v];
    const ridge=top*top*(3-2*top);
    const light=(horizontal?profile[(v+1)%period]-profile[(v+period-1)%period]:
      profile[(u+1)%period]-profile[(u+period-1)%period])*12;
    const staple=(hash(x,y,71)-.5)*9;
    const fine=(hash(horizontal?Math.floor(x/2):x,horizontal?y:Math.floor(y/2),91)-.5)*6;
    const shade=204+ridge*38+bottom*4+light+yarn[iy*threads+ix]+staple+fine;
    const i=(y*size+x)*4;
    pixels[i]=shade;pixels[i+1]=shade;pixels[i+2]=shade;pixels[i+3]=255;
  }
  return pixels;
}
export function playmatWeaveCanvas():HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=PLAYMAT_WEAVE_SIZE;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Playmat canvas unavailable');
  const data=ctx.createImageData(PLAYMAT_WEAVE_SIZE,PLAYMAT_WEAVE_SIZE);
  data.data.set(playmatWeavePixels());ctx.putImageData(data,0,0);return canvas;
}
/** The real seam and binding are rasterized once per known pocket shape.
 * Transparent center leaves custom artwork, printed cloth and labels intact.
 */
export function playmatEdgeCanvas(w:number,h:number,r:number,binding:boolean):HTMLCanvasElement{
  const scale=binding?Math.min(3.5,2048/Math.max(w,h)):Math.min(2,768/Math.max(w,h));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.ceil(w*scale));canvas.height=Math.max(1,Math.ceil(h*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Playmat edge unavailable');
  ctx.scale(scale,scale);
  const path=(inset:number)=>{
    ctx.beginPath();ctx.roundRect(inset,inset,w-2*inset,h-2*inset,Math.max(1,r-inset));
  };
  ctx.save();path(0);ctx.clip();
  // Thin rubber binding, gradually darkened at its actual edge.
  for(let i=5;i>=1;i--){
    path(.7);ctx.lineWidth=i*1.25;
    ctx.strokeStyle='rgba(6,10,8,'+(binding?.085:.06)+')';ctx.stroke();
  }
  path(1.65);ctx.lineWidth=.75;ctx.strokeStyle='rgba(205,202,184,.25)';ctx.stroke();
  if(binding){
    // Two interwoven raised cords follow the rounded perimeter, not a
    // dotted line. The 5.4-unit braid is more than four times the former
    // stitch width, with individually lit and shadowed diagonal strands.
    path(3.9);ctx.lineWidth=6.8;ctx.strokeStyle='#080e0b';ctx.stroke();
    path(3.9);ctx.lineWidth=5.7;ctx.strokeStyle='#343e35';ctx.stroke();
    const inset=3.9,rr=Math.max(1,r-inset);
    const left=inset,right=w-inset,top=inset,bottom=h-inset;
    const horizontal=right-left-2*rr,vertical=bottom-top-2*rr,arc=rr*Math.PI/2;
    const perimeter=2*(horizontal+vertical)+4*arc;
    // Integer repeats make the braid meet seamlessly at the starting point.
    const repeats=Math.max(1,Math.round(perimeter/7.8)),pitch=perimeter/repeats;
    const segments=[
      {len:horizontal,point:(t:number)=>[left+rr+t,top,0]},
      {len:arc,point:(t:number)=>{const a=-Math.PI/2+t/rr;return [right-rr+rr*Math.cos(a),top+rr+rr*Math.sin(a),a+Math.PI/2];}},
      {len:vertical,point:(t:number)=>[right,top+rr+t,Math.PI/2]},
      {len:arc,point:(t:number)=>{const a=t/rr;return [right-rr+rr*Math.cos(a),bottom-rr+rr*Math.sin(a),a+Math.PI/2];}},
      {len:horizontal,point:(t:number)=>[right-rr-t,bottom,Math.PI]},
      {len:arc,point:(t:number)=>{const a=Math.PI/2+t/rr;return [left+rr+rr*Math.cos(a),bottom-rr+rr*Math.sin(a),a+Math.PI/2];}},
      {len:vertical,point:(t:number)=>[left,bottom-rr-t,-Math.PI/2]},
      {len:arc,point:(t:number)=>{const a=Math.PI+t/rr;return [left+rr+rr*Math.cos(a),top+rr+rr*Math.sin(a),a+Math.PI/2];}}
    ];
    const at=(distance:number)=>{
      let d=((distance%perimeter)+perimeter)%perimeter;
      for(const segment of segments){if(d<=segment.len)return segment.point(d);d-=segment.len;}
      return segments[0].point(0);
    };
    const strand=(start:number,end:number,phase:number)=>{
      ctx.beginPath();
      const samples=Math.max(4,Math.ceil((end-start)/.35));
      for(let i=0;i<=samples;i++){
        const d=start+(end-start)*i/samples;
        const [x,y,angle]=at(d);
        const wave=Math.sin(d/pitch*TAU+phase)*1.28;
        const px=x-Math.sin(angle)*wave,py=y+Math.cos(angle)*wave;
        if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
    };
    ctx.lineCap='round';ctx.lineJoin='round';
    const paintStrand=(start:number,end:number,phase:number,bright:boolean)=>{
      strand(start,end,phase);ctx.lineWidth=2.95;ctx.strokeStyle='#101710';ctx.stroke();
      ctx.lineWidth=2.35;ctx.strokeStyle=bright?'#aba58d':'#777f70';ctx.stroke();
      ctx.lineWidth=1.25;ctx.strokeStyle=bright?'#e7ddbd':'#c4c5ae';ctx.stroke();
      ctx.lineWidth=.38;ctx.strokeStyle='#fff1ce';ctx.stroke();
    };
    // Paint each underlying half-cycle first, then the alternating top
    // strand. The small junction shadows create actual braid relief.
    for(let i=0;i<repeats*2;i++){
      const start=i*pitch/2,end=start+pitch/2;
      const phase=i%2?0:Math.PI;
      paintStrand(start,end,phase,false);
      paintStrand(start+.09,end-.09,phase+Math.PI,true);
    }
  }
  ctx.restore();return canvas;
}
export function playmatGlossCanvas():HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=4;canvas.height=128;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Playmat sheen unavailable');
  const g=ctx.createLinearGradient(0,0,0,128);
  g.addColorStop(0,'rgba(255,239,207,.20)');
  g.addColorStop(.32,'rgba(255,239,207,.035)');
  g.addColorStop(.60,'rgba(255,239,207,0)');
  g.addColorStop(1,'rgba(3,8,7,.19)');
  ctx.fillStyle=g;ctx.fillRect(0,0,4,128);return canvas;
}
