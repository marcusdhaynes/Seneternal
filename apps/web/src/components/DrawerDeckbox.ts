import {Container,Rectangle,Sprite,Texture} from 'pixi.js';
// A closed leather magnetic-flap case, drawn from directly overhead.
// Baked grain, stitches, rounded lid, recessed seam and shaded lower wall
// match the construction of the reference cases, with no perspective skew.
let texture:Texture|undefined;
function deckboxTexture(){
 if(texture)return texture;
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
 const c=canvas.getContext('2d');if(!c)throw Error('Deckbox canvas unavailable');
 c.scale(2,2);
 const w=384,h=512;
 const rounded=(x:number,y:number,width:number,height:number,r:number)=>{c.beginPath();c.roundRect(x,y,width,height,r);};
 // Shadow is outside the contact silhouette, in the transparent margin.
 c.shadowColor='rgba(0,0,0,.68)';c.shadowBlur=12;c.shadowOffsetY=5;
 rounded(9,9,w-18,h-18,22);c.fillStyle='#17111f';c.fill();
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 const base=c.createLinearGradient(0,0,w,h);base.addColorStop(0,'#51445f');base.addColorStop(.5,'#30243d');base.addColorStop(1,'#17121e');
 rounded(9,9,w-18,h-18,22);c.fillStyle=base;c.fill();c.lineWidth=3;c.strokeStyle='#17101e';c.stroke();
 // A dark base wall shows beneath the slightly raised flap.
 rounded(14,16,w-28,h-45,18);c.fillStyle='#211929';c.fill();
 const leather=c.createLinearGradient(20,15,w-20,h-25);leather.addColorStop(0,'#887296');leather.addColorStop(.32,'#685278');leather.addColorStop(.72,'#493958');leather.addColorStop(1,'#31253d');
 rounded(16,15,w-32,h-54,18);c.fillStyle=leather;c.fill();c.save();c.clip();
 // Fine deterministic crosshatched leather fibres, not a flat vector fill.
 let seed=4121;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<24000;i++){const x=16+rnd()*(w-32),y=15+rnd()*(h-54);c.fillStyle=rnd()<.5?'rgba(255,232,245,.055)':'rgba(12,4,20,.08)';c.fillRect(x,y,1+rnd()*1.5,.55+rnd());}
 c.restore();
 // Magnetic fold-over flap, visible as a genuine lip and side seam.
 c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=7;c.shadowOffsetY=4;
 rounded(21,19,w-42,h*.68,18);const flap=c.createLinearGradient(21,19,w-21,h*.68);flap.addColorStop(0,'#927da1');flap.addColorStop(.5,'#6b547e');flap.addColorStop(1,'#49375d');c.fillStyle=flap;c.fill();c.restore();
 rounded(21,19,w-42,h*.68,18);c.strokeStyle='#392b48';c.lineWidth=2;c.stroke();
 // Debossed grain follows the raised flap; stitching follows the seam.
 c.save();c.clip();for(let i=0;i<18000;i++){const x=21+rnd()*(w-42),y=19+rnd()*h*.68;c.fillStyle=rnd()<.5?'rgba(255,240,250,.045)':'rgba(20,8,28,.075)';c.fillRect(x,y,1.2,.8);}c.restore();
 const stitch=(x:number,y:number,width:number,height:number,r:number)=>{rounded(x,y,width,height,r);c.setLineDash([4,5]);c.lineWidth=1.6;c.strokeStyle='#c3a5c3';c.stroke();c.setLineDash([]);};
 stitch(29,27,w-58,h*.68-16,13);stitch(21,h*.68+30,w-42,h*.32-57,11);
 // Embossed understated four-petal seal, inspired by the decorative
 // leather case construction (not copied character art).
 const cx=w/2,cy=h*.34;
 c.lineWidth=2;c.strokeStyle='#b7a0bb';c.globalAlpha=.8;
 for(const r of [43,49]){c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();}
 for(let i=0;i<4;i++){c.save();c.translate(cx,cy);c.rotate(i*Math.PI/2);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-25,-18,-18,-36,0,-42);c.bezierCurveTo(18,-36,25,-18,0,0);c.stroke();c.restore();}
 c.globalAlpha=1;
 c.beginPath();c.moveTo(28,38);c.lineTo(28,h*.68-8);c.strokeStyle='rgba(240,216,243,.38)';c.lineWidth=2;c.stroke();
 c.beginPath();c.moveTo(32,h-30);c.lineTo(w-32,h-30);c.strokeStyle='#180f21';c.lineWidth=3;c.stroke();
 texture=Texture.from(canvas);texture.source.autoGenerateMipmaps=true;texture.source.magFilter='linear';texture.source.minFilter='linear';return texture;
}
export function makeDrawerDeckbox(width:number,height:number){
 const box=new Container();box.label='seneternal-drawer-deckbox';
 const sprite=new Sprite(deckboxTexture());sprite.anchor.set(.5);sprite.width=width*1.06;sprite.height=height*1.06;sprite.eventMode='none';
 box.addChild(sprite);box.hitArea=new Rectangle(-width/2,-height/2,width,height);box.eventMode='none';return box;
}
