import {Container,Sprite,Texture} from 'pixi.js';
import {DRAWER_FACE_INSET_X,DRAWER_FACE_INSET_Y,DRAWER_FACE_RADIUS} from '../lib/drawerBodyGeometry';

/** Material library: cached, procedural high-resolution textures provide
 * visual depth without creating another 3D scene or physics body. Source
 * geometry, hit testing, and drawer animations stay in the Pixi tabletop. */
export type DrawerFinish='walnut'|'carved'|'maple'|'ebony'|'mahogany';
type Palette={base:string;highlight:string;deep:string;grain:string;
  liner:string;hardware:string;hardwareDark:string};
const PALETTES:Record<DrawerFinish,Palette>={
  walnut:{base:'#67452f',highlight:'#bb8854',deep:'#201710',
    grain:'#28180e',liner:'#132a26',hardware:'#d0ac70',hardwareDark:'#4f3c26'},
  carved:{base:'#99663e',highlight:'#dfaf72',deep:'#322015',
    grain:'#553319',liner:'#342629',hardware:'#e1c183',hardwareDark:'#72502c'},
  maple:{base:'#c8a16e',highlight:'#ffe2aa',deep:'#755337',
    grain:'#79543a',liner:'#32413b',hardware:'#d6bf94',hardwareDark:'#6d6556'},
  ebony:{base:'#343537',highlight:'#777271',deep:'#0d1013',
    grain:'#141819',liner:'#0c1c20',hardware:'#b7ada0',hardwareDark:'#464748'},
  mahogany:{base:'#813e30',highlight:'#c37a58',deep:'#2a1513',
    grain:'#421a13',liner:'#302027',hardware:'#d5a37c',hardwareDark:'#5c3430'}
};
export function drawerPalette(finish:string):Palette{
  return PALETTES[finish as DrawerFinish]??PALETTES.walnut;
}
const textureCache=new Map<string,Texture>();
function rng(seed:number){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function canvasOf(w:number,h:number,render:(ctx:CanvasRenderingContext2D)=>void):HTMLCanvasElement{
  const c=document.createElement('canvas'),pixelScale=Math.min(5,3072/Math.max(w,h));
  c.width=Math.ceil(w*pixelScale);c.height=Math.ceil(h*pixelScale);
  const ctx=c.getContext('2d');
  if(ctx){ctx.setTransform(pixelScale,0,0,pixelScale,0,0);
    ctx.lineJoin='round';ctx.lineCap='round';render(ctx);}
  return c;
}
function path(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
}
function fillRound(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,
  fill:string|CanvasGradient){
  path(ctx,x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
}
function line(ctx:CanvasRenderingContext2D,x0:number,y0:number,x1:number,y1:number,
  color:string,width=1){
  ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function ringFastener(ctx:CanvasRenderingContext2D,x:number,y:number,light:string,dark:string,r=2.5){
  const shade=ctx.createRadialGradient(x-.9,y-1,.2,x+.6,y+.8,r+1.2);
  shade.addColorStop(0,'#ffedc3');shade.addColorStop(.22,light);
  shade.addColorStop(.67,dark);shade.addColorStop(1,'#181714');
  ctx.beginPath();ctx.arc(x,y,r+1,0,Math.PI*2);ctx.fillStyle='#090c0ca5';ctx.fill();
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=shade;ctx.fill();
  line(ctx,x-1,y+.4,x+1,y-.4,'#29201bbc',.7);
}
export function createDrawerBody(
  centerX:number,centerY:number,width:number,height:number,finish:string
):Sprite{
  const key=['drawer-ornate-v2',finish,width.toFixed(2),height.toFixed(2)].join(':');
  let texture=textureCache.get(key);
  const W=width+24,H=height+24;
  if(!texture){
    const rand=rng(71243);
    const canvas=canvasOf(W,H,ctx=>{
      // Shared ornate mahogany face, independent of camera and drawer side.
      const x=DRAWER_FACE_INSET_X,y=DRAWER_FACE_INSET_Y,w=W-2*x,h=H-2*y;
      ctx.shadowColor='#090402bb';ctx.shadowBlur=7;ctx.shadowOffsetY=4;
      fillRound(ctx,x,y,w,h,DRAWER_FACE_RADIUS,'#241006');
      ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      const wood=ctx.createLinearGradient(x,y,x+w,y+h*.3);
      wood.addColorStop(0,'#351509');wood.addColorStop(.32,'#82401e');wood.addColorStop(.58,'#5b2914');wood.addColorStop(1,'#2a1008');
      fillRound(ctx,x+2,y+2,w-4,h-4,6,wood);
      ctx.save();path(ctx,x+3,y+3,w-6,h-6,5);ctx.clip();
      for(let k=0;k<5200;k++){
        const gx=x+rand()*w,gy=y+rand()*h,len=3+rand()*h*.24;
        ctx.beginPath();ctx.moveTo(gx,gy);ctx.bezierCurveTo(gx+3,gy+len*.3,gx-4,gy+len*.7,gx+1,gy+len);
        ctx.strokeStyle=k%3===0?'#e8a05c18':'#1c080627';ctx.lineWidth=.15+rand()*.65;ctx.stroke();
      }
      ctx.restore();
      const gold=ctx.createLinearGradient(x,y,x+w,y+h*.15);
      gold.addColorStop(0,'#4a2109');gold.addColorStop(.19,'#f8d18a');gold.addColorStop(.39,'#a96828');gold.addColorStop(.65,'#f6c66e');gold.addColorStop(1,'#64300d');
      for(const [inset,thickness] of [[2,2.8],[5,1.2],[8,2],[12,.75]]){
        path(ctx,x+inset,y+inset,w-inset*2,h-inset*2,Math.max(2,7-inset*.35));
        ctx.strokeStyle='#210c05';ctx.lineWidth=thickness+1.6;ctx.stroke();
        ctx.strokeStyle=gold;ctx.lineWidth=thickness;ctx.stroke();
      }
      // Symmetric hand-carved acanthus scrolls, engraved stems and leaf relief.
      const corner=(cx:number,cy:number,sx:number,sy:number)=>{
        ctx.save();ctx.translate(cx,cy);ctx.scale(sx,sy);
        const unit=Math.min(w*.33,h*.14);
        ctx.scale(unit/30,unit/30);
        const curve=(d:number)=>{
          ctx.beginPath();ctx.moveTo(0,25);ctx.bezierCurveTo(2,7,9,-2,25,1);
          ctx.bezierCurveTo(36,3,25,15,17,10);ctx.bezierCurveTo(12,6,21,3,23,7);
          ctx.strokeStyle=d===0?'#321506':'#e4ae57';ctx.lineWidth=d===0?3.3:1.35;ctx.stroke();
        };curve(0);curve(1);
        for(let i=0;i<6;i++){
          const px=3+i*3,py=17-i*2.5;
          ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px-5,py-9,px+5,py-7);ctx.quadraticCurveTo(px+7,py-1,px,py);
          ctx.fillStyle=gold;ctx.fill();ctx.strokeStyle='#6a350f';ctx.lineWidth=.45;ctx.stroke();
        }ctx.restore();
      };
      const l=x+14,r=x+w-14,t=y+15,b=y+h-16;
      corner(l,t,1,1);corner(r,t,-1,1);corner(l,b,1,-1);corner(r,b,-1,-1);
      const mx=x+w/2,my=y+h*.43,rad=Math.min(w*.23,h*.09);
      line(ctx,mx,t,mx,b,'#2e1006',1.7);line(ctx,mx,t,mx,b,'#c58d45',.65);
      for(const ratio of [.73,1]){
        ctx.beginPath();ctx.arc(mx,my,rad*ratio,0,Math.PI*2);ctx.strokeStyle='#2c1006';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle=gold;ctx.lineWidth=.9;ctx.stroke();
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4-Math.PI/2,len=rad*(i%2===0?1.48:.92),q=rad*.21;
        const tx=mx+Math.cos(a)*len,ty=my+Math.sin(a)*len;
        const lx=mx+Math.cos(a-Math.PI/2)*q,ly=my+Math.sin(a-Math.PI/2)*q;
        const rx=mx+Math.cos(a+Math.PI/2)*q,ry=my+Math.sin(a+Math.PI/2)*q;
        for(const [px,py,color] of [[lx,ly,'#f6d58a'],[rx,ry,'#9e5d20']] as const){
          ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(tx,ty);ctx.lineTo(px,py);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#502307';ctx.lineWidth=.45;ctx.stroke();
        }
      }
      const jewel=(jy:number,size:number,green:boolean)=>{
        ctx.beginPath();ctx.moveTo(mx,jy-size);ctx.lineTo(mx+size*.72,jy);ctx.lineTo(mx,jy+size);ctx.lineTo(mx-size*.72,jy);ctx.closePath();ctx.fillStyle='#2b1007';ctx.fill();ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.stroke();
        ctx.beginPath();ctx.moveTo(mx,jy-size*.65);ctx.lineTo(mx+size*.43,jy);ctx.lineTo(mx,jy+size*.65);ctx.lineTo(mx-size*.43,jy);ctx.closePath();ctx.fillStyle=green?'#07543d':'#c18b40';ctx.fill();
        line(ctx,mx-size*.38,jy,mx,jy-size*.58,green?'#9be3b1':'#ffe9ab',.8);
      };
      jewel(t+5,Math.min(w*.075,8),true);jewel(b-5,Math.min(w*.075,8),true);
      jewel(y+h*.22,3,false);jewel(y+h*.64,3,false);

    });
    texture=Texture.from(canvas);
    texture.source.autoGenerateMipmaps=true;texture.source.maxAnisotropy=8;
    textureCache.set(key,texture);
  }
  const sprite=new Sprite(texture);
  sprite.x=centerX-W/2;sprite.y=centerY-H/2;
  sprite.width=W;sprite.height=H;
  sprite.eventMode='none';
  return sprite;
}

/** Furniture pull: a sculpted wood tongue with an inset, aged-metal grip.
 * Its origin is the drawer's actual outer wall, not the center of a badge.
 * Cached at up to 5x density with the same material palette and grain as the tray. */
export const DRAWER_PULL_WIDTH=37;
export const DRAWER_PULL_HEIGHT=52;
export const DRAWER_PULL_ROOT=8;
export function createDrawerPull(finish:string,side:-1|1,closed:boolean,oppositionRelief=false):Sprite{
 // Isolate the relief variant in the existing cache. The ordinary view
 // still uses the exact original texture, including its original key.
 const key=['drawer-pull-v2',finish,closed?'out':'in',...(oppositionRelief?['opposition-relief-v1']:[])].join(':');
 let texture=textureCache.get(key);
 if(!texture){
  const p=drawerPalette(finish),random=rng(79241+finish.length*753);
  const W=DRAWER_PULL_WIDTH,H=DRAWER_PULL_HEIGHT;
  const canvas=canvasOf(W,H,ctx=>{
   // Narrow root overlaps the existing outer sidewall. Sculpted shoulders
   // flare gently into a rounded, graspable tongue beyond the drawer.
   const shape=(inset=0)=>{
    ctx.beginPath();ctx.moveTo(1+inset,5+inset);ctx.lineTo(8,5+inset);
    ctx.bezierCurveTo(14,5+inset,14,9+inset,19,9+inset);
    ctx.bezierCurveTo(30-inset,9+inset,33-inset,15+inset,33-inset,23);
    ctx.lineTo(33-inset,29);
    ctx.bezierCurveTo(33-inset,37-inset,30-inset,43-inset,19,43-inset);
    ctx.bezierCurveTo(14,43-inset,14,47-inset,8,47-inset);
    ctx.lineTo(1+inset,47-inset);ctx.closePath();
   };
   ctx.save();ctx.shadowColor='#040706d9';ctx.shadowBlur=3;ctx.shadowOffsetX=1.5;ctx.shadowOffsetY=2.3;
   shape();ctx.fillStyle=p.deep;ctx.fill();ctx.restore();
   if(oppositionRelief){
    // Extrude the approved contour down into the existing shadow area.
    // Only the exposed underside is visible: the original face is painted
    // over it at its unchanged coordinates. No new hit target or artwork.
    ctx.save();
    const underside=ctx.createLinearGradient(3,7,32,50);
    underside.addColorStop(0,p.base);underside.addColorStop(.45,p.grain);
    underside.addColorStop(.8,p.deep);underside.addColorStop(1,p.deep);
    for(let step=10;step>=1;step--){
     ctx.save();ctx.translate(.055*step,.24*step);shape();
     ctx.fillStyle=underside;ctx.fill();ctx.restore();
    }
    ctx.restore();
   }
   const grain=ctx.createLinearGradient(0,4,30,48);
   grain.addColorStop(0,p.deep);grain.addColorStop(.15,p.highlight);grain.addColorStop(.35,p.base);grain.addColorStop(.72,p.base);grain.addColorStop(1,p.deep);
   shape();ctx.fillStyle=grain;ctx.fill();
   ctx.save();shape(1);ctx.clip();
   for(let i=0;i<70;i++){
    const x=random()*W,y=random()*H;
    ctx.beginPath();ctx.moveTo(x-10,y);ctx.bezierCurveTo(x,y+(random()-.5)*2,x+8,y+(random()-.5)*2,x+18,y);
    ctx.strokeStyle=i%6===0?'#fff3d42b':p.grain+'46';ctx.lineWidth=.25+random()*.55;ctx.stroke();
   }
   ctx.restore();
   shape(.9);ctx.strokeStyle=p.deep;ctx.lineWidth=1.25;ctx.stroke();
   shape(2.1);ctx.strokeStyle=p.highlight+'a8';ctx.lineWidth=.72;ctx.stroke();
   if(oppositionRelief){
    // A narrow lighting pass within the approved outer contour produces
    // rounded wooden shoulders and contact occlusion at the mounting root.
    // The metal plate, grain, chevrons and fasteners below remain unchanged.
    ctx.save();shape();ctx.clip();
    const bevel=ctx.createLinearGradient(3,5,32,47);
    bevel.addColorStop(0,p.highlight+'b0');bevel.addColorStop(.26,p.highlight+'42');
    bevel.addColorStop(.52,p.base+'00');bevel.addColorStop(.75,p.deep+'80');
    bevel.addColorStop(1,p.deep+'e0');
    shape(.65);ctx.lineWidth=1.1;ctx.strokeStyle=bevel;ctx.stroke();
    const rootShade=ctx.createLinearGradient(1,0,9,0);
    rootShade.addColorStop(0,p.deep+'96');rootShade.addColorStop(.55,p.deep+'32');rootShade.addColorStop(1,p.deep+'00');
    ctx.fillStyle=rootShade;ctx.fillRect(1,5,8,42);
    ctx.restore();
   }
   // Recessed patinated-brass finger plate, physically embedded in wood.
   const metal=ctx.createLinearGradient(13,14,29,39);
   metal.addColorStop(0,p.hardwareDark);metal.addColorStop(.16,p.hardware);metal.addColorStop(.40,p.hardwareDark);metal.addColorStop(.67,p.hardwareDark);metal.addColorStop(.87,p.hardware);metal.addColorStop(1,p.deep);
   fillRound(ctx,11,13,18,26,8,p.deep);
   fillRound(ctx,12,14,16,24,7,metal);
   path(ctx,13,15,14,22,6);ctx.strokeStyle=p.hardware+'c7';ctx.lineWidth=.65;ctx.stroke();
   const recess=ctx.createLinearGradient(15,18,25,34);
   recess.addColorStop(0,'#101515');recess.addColorStop(.46,p.hardwareDark);recess.addColorStop(1,'#14110e');
   fillRound(ctx,15,18,10,16,5,recess);
   // Two engraved chevrons are subtle, readable and indicate travel.
   const direction=closed?1:-1;
   for(const cx of [18,22]){
    ctx.beginPath();ctx.moveTo(cx-direction*1.7,23.2);ctx.lineTo(cx+direction*1.3,26);ctx.lineTo(cx-direction*1.7,28.8);
    ctx.strokeStyle='#0a0d0d';ctx.lineWidth=2;ctx.stroke();
    ctx.translate(0,-.35);ctx.strokeStyle=p.hardware;ctx.lineWidth=.8;ctx.stroke();ctx.translate(0,.35);
   }
   ringFastener(ctx,7,10,p.hardware,p.hardwareDark,1.6);
   ringFastener(ctx,7,42,p.hardware,p.hardwareDark,1.6);
  });
  texture=Texture.from(canvas);texture.source.autoGenerateMipmaps=true;texture.source.maxAnisotropy=8;textureCache.set(key,texture);
 }
 const sprite=new Sprite(texture);
 sprite.anchor.set(DRAWER_PULL_ROOT/DRAWER_PULL_WIDTH,.5);
 sprite.width=DRAWER_PULL_WIDTH;sprite.height=DRAWER_PULL_HEIGHT;
 sprite.scale.x=Math.abs(sprite.scale.x)*side;sprite.eventMode='none';
 return sprite;
}
