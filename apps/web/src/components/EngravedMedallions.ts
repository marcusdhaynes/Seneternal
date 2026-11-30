import {Texture} from 'pixi.js';
export type EngravedSymbol='plus'|'minus'|'draw'|'settings'|'left'|'right'|'sword'|'shield';
type Ref='eye'|'castle';
const N=272;
function canvas(){
 const c=document.createElement('canvas');c.width=c.height=N;
 const ctx=c.getContext('2d');if(!ctx)throw Error('Medallion canvas unavailable');
 return {c,ctx};
}
function texture(c:HTMLCanvasElement){
 const t=Texture.from(c);t.source.autoGenerateMipmaps=true;t.source.maxAnisotropy=8;return t;
}
function symbolPath(kind:EngravedSymbol):Path2D{
 const p=new Path2D();
 if(kind==='plus'||kind==='minus'){
   p.moveTo(-8,0);p.lineTo(8,0);
   if(kind==='plus'){p.moveTo(0,-8);p.lineTo(0,8);}
 }else if(kind==='draw'){
   p.moveTo(0,-9);p.lineTo(0,8);p.moveTo(-6,2);p.lineTo(0,8);p.lineTo(6,2);
 }else if(kind==='left'||kind==='right'){
   const d=kind==='left'?-1:1;
   p.moveTo(-5*d,-8);p.lineTo(5*d,0);p.lineTo(-5*d,8);
 }else if(kind==='settings'){
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16-Math.PI/2,r=i%4===1||i%4===2?10:7.8;
     const x=Math.cos(a)*r,y=Math.sin(a)*r;
     if(i===0)p.moveTo(x,y);else p.lineTo(x,y);
   }
   p.closePath();p.moveTo(3.5,0);p.arc(0,0,3.5,0,Math.PI*2);
 }else if(kind==='sword'){
   p.moveTo(-2,2);p.lineTo(6,-8);p.lineTo(9,-10);p.lineTo(8,-5);p.lineTo(1,4);p.closePath();
   p.moveTo(-6,-1);p.lineTo(3,6);p.moveTo(-2,3);p.lineTo(-7,9);
 }else{
   p.moveTo(0,-10);p.lineTo(8,-6);p.lineTo(7,3);
   p.quadraticCurveTo(4,8,0,10);p.quadraticCurveTo(-4,8,-7,3);
   p.lineTo(-8,-6);p.closePath();p.moveTo(0,-6);p.lineTo(0,7);
 }
 return p;
}
/** One identical brass shell sampled from the approved Eye artwork.
 * Reference buttons keep their original pixels; hover strengthens only
 * the illuminated engraving. Other symbols use the same metal and wood. */
export class EngravedMedallions{
 private base?:HTMLCanvasElement;
 private hover=new Map<Ref,Texture>();
 private cache=new Map<string,Texture>();
 async loadReference(kind:Ref,url:string){
   const img=new Image();img.src=url;await img.decode();
   const {c,ctx}=canvas();ctx.drawImage(img,0,0,N,N);
   const pixels=ctx.getImageData(0,0,N,N),d=pixels.data;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const i=(y*N+x)*4,r=d[i],g=d[i+1],b=d[i+2];
     // Restrict to the inner wooden disk, away from the gold metal rim.
     if(Math.hypot(x-N*.5,y-N*.47)>N*.36||d[i+3]<200)continue;
     const strength=Math.min(1,Math.max(0,(r-155)/80))*Math.min(1,Math.max(0,(g-75)/65))*Math.min(1,Math.max(0,(r-b-28)/90));
     if(strength===0)continue;
     d[i]=Math.min(255,r+42*strength);
     d[i+1]=Math.min(255,g+76*strength);
     d[i+2]=Math.min(255,b+92*strength);
   }
   ctx.putImageData(pixels,0,0);this.hover.set(kind,texture(c));
   if(kind!=='eye')return;
   // Reuse the original metal rim and contact shadow pixel-for-pixel.
   // Replace the old eye engraving inside the wooden face with clean
   // wood grain sampled from its unengraved upper section.
   const raw=canvas();raw.ctx.drawImage(img,0,0,N,N);
   const out=canvas();out.ctx.drawImage(raw.c,0,0);
   const cx=N*.5,cy=N*.47,rad=N*.37;
   out.ctx.save();out.ctx.beginPath();out.ctx.arc(cx,cy,rad,0,Math.PI*2);out.ctx.clip();
   for(let y=Math.floor(cy-rad);y<=Math.ceil(cy+rad);y++){
     const sy=Math.floor(N*.20)+Math.round((N*.10)*(.5+.5*Math.sin((y-cy)*.072)));
     const span=Math.sqrt(Math.max(0,rad*rad-(y-cy)*(y-cy)));
     if(span<1)continue;
     const srcSpan=Math.sqrt(Math.max(1,rad*rad-(sy-cy)*(sy-cy)))*.9;
     out.ctx.drawImage(raw.c,cx-srcSpan,sy,srcSpan*2,1,cx-span,y,span*2,1.1);
   }
   const shade=out.ctx.createRadialGradient(cx-N*.09,cy-N*.14,N*.05,cx,cy,rad);
   shade.addColorStop(0,'#ffb7790d');shade.addColorStop(.7,'#00000006');shade.addColorStop(1,'#10080370');
   out.ctx.fillStyle=shade;out.ctx.fillRect(0,0,N,N);out.ctx.restore();
   this.base=out.c;
   this.cache.clear();
 }
 referenceHover(kind:Ref){return this.hover.get(kind);}
 texture(kind:EngravedSymbol,active:boolean,hover:boolean){
   const key=kind+':'+active+':'+hover,prior=this.cache.get(key);if(prior)return prior;
   const {c,ctx}=canvas();
   if(this.base)ctx.drawImage(this.base,0,0);
   else{
     const metal=ctx.createLinearGradient(0,0,N,N);metal.addColorStop(0,'#f8d9a0');metal.addColorStop(.5,'#977044');metal.addColorStop(1,'#372719');
     ctx.beginPath();ctx.arc(N/2,N/2,N*.46,0,Math.PI*2);ctx.fillStyle=metal;ctx.fill();
     ctx.beginPath();ctx.arc(N/2,N*.47,N*.37,0,Math.PI*2);ctx.fillStyle='#67412b';ctx.fill();
   }
   ctx.translate(N*.5,N*.47);ctx.scale(N/34,N/34);
   ctx.lineJoin='round';ctx.lineCap='round';
   const path=symbolPath(kind);
   // Engraved groove, warm reflected bloom, then the fine luminous core.
   ctx.strokeStyle='#241006';ctx.lineWidth=2.15;ctx.stroke(path);
   ctx.shadowColor=hover?'#ff980b':'#db6a09';ctx.shadowBlur=hover?15:8;
   ctx.strokeStyle=hover?'#ffad32':active?'#ffad41':'#e48929';
   ctx.lineWidth=hover?1.55:1.25;ctx.stroke(path);
   ctx.shadowBlur=0;ctx.strokeStyle=hover?'#fff3c8':active?'#ffe2a0':'#ffd08a';
   ctx.lineWidth=hover?.78:.58;ctx.stroke(path);
   const t=texture(c);this.cache.set(key,t);return t;
 }
}
