import {Texture} from 'pixi.js';
import {drawerPalette} from './RealisticSideDrawer';

/** Photometrically shaded, turned hardwood and metal tabletop hardware.
 * Shared by Pixi controls, the radial hub and HTML stack counters.
 * Five finishes × two states, baked once; no per-frame filters. */
const SIZE=272, WORLD=34, CX=17, CY=16.7;
type Entry={texture?:Texture;canvas:HTMLCanvasElement;url?:string};
type Stop=[number,string];
const cache=new Map<string,Entry>();
function material(finish:string,active:boolean):Entry{
 const key=finish+':'+Number(active);
 const old=cache.get(key);if(old)return old;
 const c=document.createElement('canvas');c.width=c.height=SIZE;
 const ctx=c.getContext('2d');if(!ctx)throw Error('Physical control canvas unavailable');
 ctx.scale(SIZE/WORLD,SIZE/WORLD);
 const p=drawerPalette(finish);
 const tau=Math.PI*2;
 let seed=193;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const disk=(x:number,y:number,r:number,fill:string|CanvasGradient)=>{
   ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();
 };
 const linear=(x0:number,y0:number,x1:number,y1:number,stops:Stop[])=>{
   const g=ctx.createLinearGradient(x0,y0,x1,y1);
   for(const [at,color] of stops)g.addColorStop(at,color);return g;
 };
 const radial=(x:number,y:number,r:number,stops:Stop[])=>{
   const g=ctx.createRadialGradient(x,y,0,CX,CY,r);
   for(const [at,color] of stops)g.addColorStop(at,color);return g;
 };
 const arc=(r:number,start:number,end:number,color:string,width:number,y=CY)=>{
   ctx.beginPath();ctx.arc(CX,y,r,start,end);
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 };
 // Soft cast shadow and dense contact occlusion are baked inside the
 // unchanged circular footprint, so they never intrude on nearby cards.
 const shadow=ctx.createRadialGradient(17.5,19,10,17.5,18,15.8);
 shadow.addColorStop(0,'#080706c9');shadow.addColorStop(.76,'#080706a6');
 shadow.addColorStop(1,'#08070600');
 disk(17.5,18,15.8,shadow);
 // Recessed mounting socket, lower turned sidewall and patinated rim.
 disk(CX,17.8,15.1,'#0b0c0b');
 disk(CX,17.2,14.85,linear(5,3,27,33,[[0,p.hardwareDark],[.27,p.hardware],[.48,p.hardwareDark],[.83,'#241b14'],[1,p.hardwareDark]]));
 disk(CX,CY,14.65,linear(4,2,30,31,[[0,p.hardwareDark],[.16,p.hardware],[.27,'#f8e5bb'],[.39,p.hardware],[.57,p.hardwareDark],[.75,p.hardware],[.91,p.hardwareDark],[1,'#18140f']]));
 // Fine concentric lathe tool marks, not decorative gold outlines.
 for(let i=0;i<23;i++){
   const r=12.2+i*.102;
   arc(r,0,tau,i%3===0?'#fff0cb19':'#100b0929',.045+rand()*.035);
 }
 arc(14.48,Math.PI*1.08,Math.PI*1.84,'#fff3d3a8',.32);
 arc(14.45,.12,Math.PI*.89,'#120e0dcc',.45);
 // Separate narrow seam makes the central cap read as a moving part.
 disk(CX,CY,12.14,'#1a1511');
 disk(CX,CY+.13,11.72,p.hardwareDark);
 const capY=CY+(active?.46:-.35);
 // Active buttons sit lower in the socket and reveal a restrained
 // green enamel inlay. Inactive caps are real stained drawer hardwood.
 const top=active
   ?radial(12,9,14,[[0,'#698c70'],[.45,'#345b44'],[.79,'#203c30'],[1,'#10241c']])
   :radial(11,8,15,[[0,p.highlight],[.30,p.base],[.75,p.deep],[1,'#17110e']]);
 disk(CX,capY,11.45,top);
 ctx.save();ctx.beginPath();ctx.arc(CX,capY,11.36,0,tau);ctx.clip();
 if(!active){
   // Continuous curved timber fibers and an off-centre growth knot.
   for(let i=0;i<170;i++){
     const y=3+i*.17,phase=rand()*6.28,amplitude=.16+rand()*.62;
     ctx.beginPath();
     for(let x=3;x<=31;x+=.65){
       const v=y+Math.sin(x*.24+phase)*amplitude+
         .42*Math.sin((x+y)*.29)+.37*Math.sin(x*.55+y*.16);
       if(x===3)ctx.moveTo(x,v);else ctx.lineTo(x,v);
     }
     ctx.strokeStyle=i%5===0?'#ffe9be27':p.grain+'62';
     ctx.lineWidth=.055+rand()*.105;ctx.stroke();
   }
   for(let i=0;i<9;i++){
     ctx.beginPath();ctx.ellipse(9.3,11.5,1.1+i*.55,.35+i*.19,-.22,0,tau);
     ctx.strokeStyle=p.grain+'42';ctx.lineWidth=.10;ctx.stroke();
   }
 }else{
   // Satin enamel micro-scratches run in one direction.
   for(let i=0;i<100;i++){
     const x=5+rand()*24,y=5+rand()*24;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*4,y-.35);
     ctx.strokeStyle=i%4===0?'#e9e8d21e':'#081a1027';
     ctx.lineWidth=.05;ctx.stroke();
   }
 }
 for(let i=0;i<1300;i++){
   const x=rand()*34,y=rand()*34;
   ctx.fillStyle=i%3?'#00000016':'#fff4d51a';
   ctx.fillRect(x,y,.045+rand()*.13,.045+rand()*.09);
 }
 // Restrained, diffuse clear-coat highlight: no plastic-like white glare.
 const lacquer=linear(8,5,25,27,[[0,'#ffecc427'],[.32,'#fff1d00a'],[.48,'#00000000'],[1,'#06080755']]);
 disk(CX,capY,11.4,lacquer);
 ctx.restore();
 arc(11.35,Math.PI*1.04,Math.PI*1.88,active?'#c1d7b16b':'#fff0c878',.27,capY);
 arc(11.4,.08,Math.PI*.92,'#080a09b0',.38,capY);
 // Narrow authentic reflected edge between cap and stationary metal seat.
 arc(11.92,.24,Math.PI*.77,p.hardware+'70',.20);
 const result:Entry={canvas:c};cache.set(key,result);return result;
}
export function physicalControlTexture(finish:string,active=false):Texture{
 const entry=material(finish,active);
 if(!entry.texture||entry.texture.destroyed){
   entry.texture=Texture.from(entry.canvas);
   entry.texture.source.autoGenerateMipmaps=true;
   entry.texture.source.maxAnisotropy=8;
 }
 return entry.texture;
}
export function physicalControlImage(finish:string,active=false):string{
 const entry=material(finish,active);return entry.url??(entry.url=entry.canvas.toDataURL());
}
