import {Texture} from 'pixi.js';
import {pixelBounds,centerOffset} from '../lib/medallionCenter';
export type EngravedSymbol='plus'|'minus'|'draw'|'settings'|'left'|'right'|'sword'|'shield';
type Ref='eye'|'castle';
const N=272;
// Triple the emitted-light contribution, not the wood or brass albedo.
export const ENGRAVING_LIGHT_PASSES=3;
// The visible wooden inlay is centered slightly above the cast shadow.
const FACE_X=N*.5,FACE_Y=N*.47;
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
   // Rounded eight-lobe outline and ring, traced from the supplied gear.
   const gear=new Path2D('M44 2 Q50 1 56 2 Q59 2 60 7 L62 14 L68 16 L75 12 Q78 10 81 13 L88 20 Q91 23 88 27 L84 33 L87 39 L96 42 Q98 43 98 47 L98 53 Q98 57 94 59 L87 61 L84 67 L88 74 Q91 78 88 81 L81 88 Q78 91 74 88 L67 84 L61 87 L59 95 Q58 98 54 98 L46 98 Q42 98 41 94 L39 87 L33 84 L26 88 Q22 91 19 88 L12 81 Q9 78 12 74 L16 67 L13 61 L5 59 Q2 58 2 54 L2 46 Q2 42 6 41 L13 39 L16 33 L12 26 Q9 22 12 19 L19 12 Q22 9 26 12 L33 16 L39 13 L41 5 Q42 2 44 2Z M72 50 A22 22 0 1 1 28 50 A22 22 0 1 1 72 50Z');
   p.addPath(gear,new DOMMatrix([.20,0,0,.20,-10,-10]));
 }else if(kind==='sword'){
   // Original diagonal blade, curved crossguard, segmented grip and
   // round open-notch pommel; contour traced in reference coordinates.
   const sword=new Path2D('M98 2 L85 6 Q82 7 80 9 L37 52 L35 52 L31 56 L24 49 Q18 45 14 51 Q10 57 16 60 Q19 62 23 60 L27 65 L11 82 Q4 81 1 88 Q-1 94 5 97 Q11 101 17 95 Q19 92 18 89 L34 73 L40 78 Q37 83 42 86 Q48 90 52 84 Q55 80 50 76 L44 70 L48 65 L48 62 L67 43 M71 39 L93 18 Q95 15 98 2 M37 52 L48 52 L48 62 M48 52 L60 40 M31 56 L36 61 M39 65 L44 70 M27 65 L34 73 M21 71 L28 79 M16 77 L22 84 M11 82 L14 86 L10 90');
   p.addPath(sword,new DOMMatrix([.205,0,0,.205,-10.25,-10.25]));
 }else{
   // Shield reference: curved shoulders, pointed base, inset border,
   // center seam and the original perimeter rivet positions.
   const shield=new Path2D('M50 3 C40 11 26 15 12 15.5 Q10.8 16 11.6 29 C12 57 27 85 50 96.8 C73 85 88 57 88.4 16.5 Q88.4 15.5 87 15.5 C72 15 60 11 50 3Z M50 13 C41 19 29 22 20 22.5 C19 52 29 77 50 87.2 C71 77 81 52 80 22.5 C71 22 59 19 50 13Z M50 13 L50 87.2');
   for(const [x,y] of [[49.6,91.7],[58.5,87.5],[41.1,87.5],[66.6,79.7],[33.1,79.7],[72.8,70.7],[26.8,70.8],[77.4,61.2],[22.2,61.1],[81,49.9],[18.6,49.9],[83.1,39.1],[16.4,39.1],[84.4,28.3],[15.2,28.3],[84.1,19.1],[15.6,19.1],[73.8,17.6],[25.8,17.6],[63.8,14.8],[35.8,14.8],[54.7,10.7],[44.9,10.7]]){
     shield.moveTo(x+1.35,y);shield.arc(x,y,1.35,0,Math.PI*2);
   }
   p.addPath(shield,new DOMMatrix([.215,0,0,.215,-10.75,-10.75]));
 }
 return p;
}
/** One identical brass shell sampled from the approved Eye artwork.
 * Reference buttons keep their original pixels; hover strengthens only
 * the illuminated engraving. Other symbols use the same metal and wood. */
export class EngravedMedallions{
 private base?:HTMLCanvasElement;
 private hover=new Map<Ref,Texture>();
 private normal=new Map<Ref,Texture>();
 private cache=new Map<string,Texture>();
 private imageCache=new Map<string,string>();
 async loadReference(kind:Ref,url:string){
   const img=new Image();img.src=url;await img.decode();
   const raw=canvas();raw.ctx.drawImage(img,0,0,N,N);
   const source=raw.ctx.getImageData(0,0,N,N).data;
   const weights=new Float32Array(N*N),cores=new Uint8Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const j=y*N+x,i=j*4,r=source[i],g=source[i+1],b=source[i+2];
     if(Math.hypot(x-FACE_X,y-FACE_Y)>N*.365||source[i+3]<200)continue;
     // Amber core and surrounding warm bloom, excluding the brass rim.
     const warm=Math.max(0,Math.min(1,(r-165)/65))*Math.max(0,Math.min(1,(g-73)/72))*Math.max(0,Math.min(1,(r-b-26)/75));
     weights[j]=warm;
     if(r>225&&g>145&&warm>.45)cores[j]=255;
   }
   const bounds=pixelBounds(cores,N,N,128);
   if(!bounds){this.normal.set(kind,texture(raw.c));this.hover.set(kind,texture(raw.c));return;}
   const offset=centerOffset(bounds,FACE_X,FACE_Y);
   const dx=Math.round(offset.x),dy=Math.round(offset.y);
   // Remove the old groove with horizontally adjacent wood pixels before
   // reapplying the original illuminated pixels at the measured center.
   const clean=canvas();clean.ctx.drawImage(raw.c,0,0);
   const backing=clean.ctx.getImageData(0,0,N,N),d=backing.data;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const j=y*N+x,i=j*4,w=weights[j];if(w<.025)continue;
     let l=x-1,r=x+1;
     while(l>=0&&weights[y*N+l]>.025)l--;
     while(r<N&&weights[y*N+r]>.025)r++;
     if(l<0||r>=N)continue;
     const t=(x-l)/(r-l),a=(y*N+l)*4,b=(y*N+r)*4;
     const amount=Math.min(1,w*2.7);
     for(let c=0;c<3;c++)d[i+c]=Math.round(source[i+c]*(1-amount)+(source[a+c]*(1-t)+source[b+c]*t)*amount);
   }
   clean.ctx.putImageData(backing,0,0);
   for(const hovered of [false,true]){
     const out=canvas();out.ctx.drawImage(clean.c,0,0);
     const frame=out.ctx.getImageData(0,0,N,N),dst=frame.data;
     for(let y=0;y<N;y++)for(let x=0;x<N;x++){
       const j=y*N+x,i=j*4,w=weights[j],tx=x+dx,ty=y+dy;
       if(w<.025||tx<0||tx>=N||ty<0||ty>=N)continue;
       const target=(ty*N+tx)*4,alpha=Math.min(1,w*2.7);
       for(let c=0;c<3;c++){
         const lit=Math.min(255,source[i+c]+(hovered?[105,165,205]:[80,125,155])[c]*w);
         dst[target+c]=Math.round(dst[target+c]*(1-alpha)+lit*alpha);
       }
     }
     out.ctx.putImageData(frame,0,0);
     // Build the illumination from the actual centered engraving mask,
     // not the button image. Screen blending leaves the brass untouched.
     const glow=canvas();
     const emission=glow.ctx.createImageData(N,N);
     for(let y=0;y<N;y++)for(let x=0;x<N;x++){
       const tx=x+dx,ty=y+dy,w=weights[y*N+x];
       if(w<.035||tx<0||tx>=N||ty<0||ty>=N)continue;
       const i=(ty*N+tx)*4;
       emission.data[i]=255;emission.data[i+1]=hovered?190:145;
       emission.data[i+2]=hovered?75:35;
       emission.data[i+3]=Math.round(255*Math.min(1,w*(hovered?1.8:1.45)));
     }
     glow.ctx.putImageData(emission,0,0);
     out.ctx.save();
     out.ctx.beginPath();out.ctx.arc(FACE_X,FACE_Y,N*.365,0,Math.PI*2);out.ctx.clip();
     out.ctx.globalCompositeOperation='screen';
     for(let pass=0;pass<ENGRAVING_LIGHT_PASSES;pass++){
       out.ctx.globalAlpha=hovered?.95:.72;
       out.ctx.filter=hovered?'blur(9px)':'blur(6px)';
       out.ctx.drawImage(glow.c,0,0);
       out.ctx.filter='none';
       out.ctx.globalAlpha=hovered?.85:.60;
       out.ctx.drawImage(glow.c,0,0);
     }
     out.ctx.restore();
     (hovered?this.hover:this.normal).set(kind,texture(out.c));
   }
   if(kind!=='eye')return;
   // Reuse the original metal rim and contact shadow pixel-for-pixel.
   // Replace the old eye engraving inside the wooden face with clean
   // wood grain sampled from its unengraved upper section.
   const out=canvas();out.ctx.drawImage(raw.c,0,0);
   const cx=FACE_X,cy=FACE_Y,rad=N*.37;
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
   this.cache.clear();this.imageCache.clear();
 }
 referenceNormal(kind:Ref){return this.normal.get(kind);}
 referenceHover(kind:Ref){return this.hover.get(kind);}
 imageUrl(kind:EngravedSymbol,active:boolean,hover:boolean):string{
   const key=kind+':'+active+':'+hover,prior=this.imageCache.get(key);if(prior)return prior;
   const source=this.texture(kind,active,hover).source.resource;
   if(!(source instanceof HTMLCanvasElement))throw Error('Expected generated medallion canvas');
   const url=source.toDataURL('image/png');this.imageCache.set(key,url);return url;
 }
 texture(kind:EngravedSymbol,active:boolean,hover:boolean){
   const key=kind+':'+active+':'+hover,prior=this.cache.get(key);if(prior)return prior;
   const {c,ctx}=canvas();
   if(this.base)ctx.drawImage(this.base,0,0);
   else{
     const metal=ctx.createLinearGradient(0,0,N,N);metal.addColorStop(0,'#f8d9a0');metal.addColorStop(.5,'#977044');metal.addColorStop(1,'#372719');
     ctx.beginPath();ctx.arc(N/2,N/2,N*.46,0,Math.PI*2);ctx.fillStyle=metal;ctx.fill();
     ctx.beginPath();ctx.arc(N/2,N*.47,N*.37,0,Math.PI*2);ctx.fillStyle='#67412b';ctx.fill();
   }
   const path=symbolPath(kind);
   // Measure the actual stroke silhouette, including asymmetrical arrows,
   // sword pommel, shield tip and rivets; center it on the wooden inlay.
   const probe=canvas();probe.ctx.translate(N/2,N/2);probe.ctx.scale(N/34,N/34);
   probe.ctx.lineJoin='round';probe.ctx.lineCap='round';probe.ctx.lineWidth=1;
   probe.ctx.strokeStyle='#fff';probe.ctx.stroke(path);
   const rgba=probe.ctx.getImageData(0,0,N,N).data;
   const alpha=new Uint8Array(N*N);
   for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
   const bounds=pixelBounds(alpha,N,N,128);
   const shift=bounds?centerOffset(bounds,N/2,N/2):{x:0,y:0};
   ctx.save();
   // Limit the emitted light to the wooden inlay, not the brass casing.
   ctx.beginPath();ctx.arc(FACE_X,FACE_Y,N*.365,0,Math.PI*2);ctx.clip();
   ctx.translate(FACE_X+shift.x,FACE_Y+shift.y);ctx.scale(N/34,N/34);
   ctx.lineJoin='round';ctx.lineCap='round';
   ctx.strokeStyle='#241006';ctx.lineWidth=2.15;ctx.stroke(path);
   if((kind==='sword'||kind==='shield')&&!active){
     // Inactive classifications must remain engraved, not illuminated.
     ctx.shadowBlur=0;ctx.strokeStyle=hover?'#a78b58':'#685139';ctx.lineWidth=1.45;ctx.stroke(path);
     ctx.strokeStyle=hover?'#d6bd85':'#9a7950';ctx.lineWidth=.72;ctx.stroke(path);
     ctx.restore();const t=texture(c);this.cache.set(key,t);return t;
   }
   if(kind==='settings'&&!hover){
     // Same gold/amber inlay as the Eye, without any emitted halo.
     ctx.shadowBlur=0;ctx.strokeStyle='#a54f0b';ctx.lineWidth=1.85;ctx.stroke(path);
     ctx.strokeStyle='#ff9d16';ctx.lineWidth=1.42;ctx.stroke(path);
     ctx.strokeStyle='#ffe2a0';ctx.lineWidth=.92;ctx.stroke(path);
     ctx.restore();const t=texture(c);this.cache.set(key,t);return t;
   }
   // Hot amber halo, saturated luminous edge and a nearly white core.
   // Two glow passes make even the small fixed-size controls legible.
   ctx.globalCompositeOperation='screen';
   for(let pass=0;pass<ENGRAVING_LIGHT_PASSES;pass++){
     ctx.shadowColor=hover?'#ffb52b':'#ff8b06';ctx.shadowBlur=hover?30:23;
     ctx.strokeStyle=hover?'#ffb83e':active?'#ffae29':'#ff9d16';
     ctx.lineWidth=hover?2.15:1.85;ctx.stroke(path);
     ctx.shadowBlur=hover?15:12;
     ctx.strokeStyle=hover?'#ffe69a':'#ffd273';
     ctx.lineWidth=hover?1.65:1.42;ctx.stroke(path);
   }
   ctx.globalCompositeOperation='source-over';
   ctx.shadowBlur=0;ctx.strokeStyle=hover?'#ffffff':active?'#fffde9':'#fff9dc';
   ctx.lineWidth=hover?1.26:1.08;ctx.stroke(path);
   ctx.restore();
   const t=texture(c);this.cache.set(key,t);return t;
 }
}
