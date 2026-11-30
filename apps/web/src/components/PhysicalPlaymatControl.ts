import {Texture} from 'pixi.js';
import {drawerPalette} from './RealisticSideDrawer';

/** Shared, baked hardwood and turned-metal hardware, with physical shading.
 * Five drawer finishes × two states, one 192px texture per variant.
 * Used by native controls and HTML stack badges. No per-frame filters. */
const cache=new Map<string,{texture?:Texture;canvas:HTMLCanvasElement;url?:string}>();
function material(finish:string,active:boolean){
 const key=finish+':'+Number(active);
 const old=cache.get(key);if(old)return old;
 const c=document.createElement('canvas');c.width=c.height=192;
 const ctx=c.getContext('2d');if(!ctx)throw Error('Physical control canvas unavailable');
 ctx.scale(192/34,192/34);
 const p=drawerPalette(finish);
 const circle=(x:number,y:number,r:number,fill:string|CanvasGradient)=>{
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 };
 const radial=(x:number,y:number,inner:number,r:number,stops:[number,string][])=>{
   const g=ctx.createRadialGradient(x,y,inner,17,17,r);for(const [at,color] of stops)g.addColorStop(at,color);return g;
 };
 // A low rubber gasket with a tight grounded contact shadow.
 circle(17,18.1,15.9,'rgba(4,8,6,.66)');
 circle(17,17.4,15.6,p.deep);
 const metal=ctx.createLinearGradient(4,2,29,33);
 for(const [a,b] of [[0,p.hardwareDark],[.12,'#fff0c9'],[.31,p.hardware],[.49,p.hardwareDark],[.66,p.hardware],[.84,'#e4ca99'],[1,p.hardwareDark]] as [number,string][])metal.addColorStop(a,b);
 circle(17,16.8,15.25,metal);
 circle(17,16.8,13.1,p.hardwareDark);
 // Domed walnut/ebony/maple cap. Selected hardware uses satin green enamel.
 const top=active?radial(12,9,1,14,[[0,'#7c987e'],[.5,'#42664d'],[1,'#192f25']]):
 radial(11,8,0,14,[[0,p.highlight],[.53,p.base],[1,p.deep]]);
 circle(17,16.8,12.55,top);
 ctx.save();ctx.beginPath();ctx.arc(17,16.8,12.4,0,Math.PI*2);ctx.clip();
 let seed=193;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Curved growth-ring grain on the cap; faint directional brushed
 // microtexture on active enamel instead of a synthetic flat green fill.
 for(let i=0;i<135;i++){
   const y=3+i*.215,phase=rand()*6.28,amplitude=.25+rand()*.65;
   ctx.beginPath();ctx.moveTo(3,y);
   for(let x=3;x<=31;x+=1.1)ctx.lineTo(x,y+Math.sin(x*.32+phase)*amplitude);
   ctx.strokeStyle=active?(i%3===0?'rgba(239,237,207,.075)':'rgba(5,19,12,.10)'):(i%3===0?'rgba(255,228,174,.12)':p.grain+'32');
   ctx.lineWidth=.05+rand()*.12;ctx.stroke();
 }
 // Fine pores and restrained finish variation; keep glyph backgrounds clear.
 for(let i=0;i<750;i++){const x=rand()*34,y=rand()*34;ctx.fillStyle=i%2?'rgba(255,244,214,.07)':'rgba(0,0,0,.10)';ctx.fillRect(x,y,.06+rand()*.16,.05+rand()*.09);}
 ctx.restore();
 ctx.beginPath();ctx.arc(17,16.8,12.65,Math.PI*1.03,Math.PI*1.84);ctx.strokeStyle='#fff0c477';ctx.lineWidth=.38;ctx.stroke();
 ctx.beginPath();ctx.arc(17,16.8,12.65,.1,Math.PI*.9);ctx.strokeStyle='#0b100caa';ctx.lineWidth=.55;ctx.stroke();
 const result={canvas:c};cache.set(key,result);return result as {texture?:Texture;canvas:HTMLCanvasElement;url?:string};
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
