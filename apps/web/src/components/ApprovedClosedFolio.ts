/** Approved Seneternal hardcover: front-on, continuous rounded silhouette.
 * Native vector and textile artwork at 3x resolution, cached by Book3D.
 * No exterior photo, inset image, second board or off-axis projection.
 */
export const APPROVED_FOLIO_WIDTH=768;
export const APPROVED_FOLIO_HEIGHT=1024;
const W=APPROVED_FOLIO_WIDTH,H=APPROVED_FOLIO_HEIGHT;
export function paintApprovedFolio(leather:HTMLCanvasElement):HTMLCanvasElement{
 const canvas=document.createElement('canvas');
 // Preserve the existing tabletop sprite's 1800:2376 canvas aspect.
 canvas.width=1800;canvas.height=2376;
 const g=canvas.getContext('2d');if(!g)throw Error('Folio canvas unavailable');
 const scale=2.24;
 g.translate((canvas.width-W*scale)/2,(canvas.height-H*scale)/2);g.scale(scale,scale);
 const X=22,Y=12,BW=724,BH=992,R=27;
 const left=X+56,right=X+BW-24,top=Y+28,bottom=Y+BH-28,cx=(left+right)/2;
 const rnd=(x:number,y:number,w:number,h:number,r:number)=>{g.beginPath();g.roundRect(x,y,w,h,r);};
 const line=(color:string|CanvasGradient,w:number,draw:()=>void)=>{
   g.beginPath();draw();g.strokeStyle=color;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke();
 };
 const gold=(x:number,y:number,x2:number,y2:number)=>{
   const a=g.createLinearGradient(x,y,x2,y2);
   a.addColorStop(0,'#fff0b4');a.addColorStop(.18,'#d6a34b');a.addColorStop(.37,'#8e5821');
   a.addColorStop(.53,'#f8d17a');a.addColorStop(.73,'#bf8733');a.addColorStop(.89,'#f4ca70');a.addColorStop(1,'#80501e');return a;
 };
 // All visible material, including the spine and corners, is clipped to
 // ONE closed silhouette. A subtle contact shadow is the only exterior.
 g.save();g.shadowColor='rgba(0,8,6,.65)';g.shadowBlur=8;g.shadowOffsetX=2;g.shadowOffsetY=5;
 rnd(X,Y,BW,BH,R);g.fillStyle='#082620';g.fill();g.restore();
 g.save();rnd(X,Y,BW,BH,R);g.clip();
 g.fillStyle='#0b3934';g.fillRect(X,Y,BW,BH);
 const grain=g.createPattern(leather,'repeat');
 if(grain){g.globalAlpha=.63;g.fillStyle=grain;g.fillRect(X,Y,BW,BH);g.globalAlpha=1;}
 // Leafy tooling follows the approved botanical pattern. Repeated
 // flowing stems and paired tapered leaves are native leather decoration,
 // not overlays with an independent rectangular boundary.
 const leaf=(x:number,y:number,angle:number,len:number,wide:number,opacity:number)=>{
   g.save();g.translate(x,y);g.rotate(angle);
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-wide*.72,-len*.25,-wide*.63,-len*.65,0,-len);
   g.bezierCurveTo(wide*.25,-len*.76,wide*.72,-len*.30,0,0);
   g.fillStyle='rgba(113,153,107,'+opacity+')';g.fill();
   line('rgba(139,172,126,.14)',.65,()=>{g.moveTo(0,0);g.quadraticCurveTo(-wide*.1,-len*.55,0,-len);});
   g.restore();
 };
 g.save();rnd(left+7,top+10,right-left-14,bottom-top-20,10);g.clip();
 const vine=(x:number,y:number,rot:number,flip:number,size:number)=>{
   g.save();g.translate(x,y);g.rotate(rot);g.scale(flip*size,size);
   line('rgba(103,145,104,.34)',2.5,()=>{g.moveTo(-15,130);g.bezierCurveTo(130,52,20,-26,75,-109);g.bezierCurveTo(101,-148,160,-151,175,-198);});
   const branches=[[11,112,.85,66,19],[34,90,-.82,88,24],[56,65,1.13,78,21],[64,36,-.6,73,22],[55,8,1.13,67,18],[49,-28,-.9,78,21],[57,-65,.70,64,17],[76,-105,-.95,77,20],[103,-132,1.17,67,17],[142,-151,-.5,55,15]];
   for(const [a,b,c,d,e] of branches){leaf(a,b,c,d,e,.22);leaf(a,b,c*.66,d*.7,e*.65,.12);}
   g.restore();
 };
 for(let row=0;row<4;row++)for(let col=0;col<3;col++){
   vine(left+40+col*230,top+155+row*260,((row+col)%3-1)*.54,(row+col)%2?-1:1,.96);
 }
 // Readable central leather, retaining the vine pattern around the type.
 const veil=g.createRadialGradient(cx,490,110,cx,490,475);
 veil.addColorStop(0,'rgba(4,36,31,.37)');veil.addColorStop(.65,'rgba(4,36,31,.18)');veil.addColorStop(1,'rgba(4,36,31,0)');
 g.fillStyle=veil;g.fillRect(X,Y,BW,BH);g.restore();
 // Continuous spine shading within the same board (no protruding cylinder).
 const spine=g.createLinearGradient(X,0,X+65,0);
 spine.addColorStop(0,'#061e1c');spine.addColorStop(.15,'#245952');spine.addColorStop(.35,'#163f39');
 spine.addColorStop(.67,'#082b27');spine.addColorStop(.86,'#06201d');spine.addColorStop(1,'rgba(4,28,25,0)');
 g.fillStyle=spine;g.fillRect(X,Y,65,BH);
 line('rgba(185,214,183,.24)',1.3,()=>{g.moveTo(X+17,Y+12);g.lineTo(X+17,Y+BH-13);});
 // Edge bevel is shading inside the book rather than a second offset cover.
 rnd(X+3,Y+3,BW-6,BH-6,R-3);g.strokeStyle='#071d19';g.lineWidth=7;g.stroke();
 rnd(X+6,Y+5,BW-12,BH-10,R-5);g.strokeStyle='rgba(99,155,131,.45)';g.lineWidth=1.8;g.stroke();
 const shade=g.createLinearGradient(0,Y,0,Y+BH);
 shade.addColorStop(0,'rgba(193,221,188,.12)');shade.addColorStop(.07,'rgba(0,0,0,0)');
 shade.addColorStop(.94,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,10,8,.65)');
 g.fillStyle=shade;g.fillRect(X,Y,BW,BH);
 // Gold rules and their embossed lips match the four corner guards.
 for(const inset of [0,14]){
   const a=left+inset,b=top+inset,w=right-left-2*inset,h=bottom-top-2*inset;
   rnd(a,b+2,w,h,14);g.strokeStyle='#071b16';g.lineWidth=6;g.stroke();
   rnd(a,b,w,h,14);g.strokeStyle='#b57d2b';g.lineWidth=4.1;g.stroke();
   rnd(a,b-1,w,h,14);g.strokeStyle='#f9da8b';g.lineWidth=1.45;g.stroke();
 }
 const diamond=(x:number,y:number,r:number)=>{
   g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+1,y-2,x+r,y);g.quadraticCurveTo(x+1,y+2,x,y+r);
   g.quadraticCurveTo(x-1,y+2,x-r,y);g.quadraticCurveTo(x-1,y-2,x,y-r);g.fillStyle=gold(x-r,y-r,x+r,y+r);g.fill();
 };
 // Gold typography is live rasterized at native output resolution.
 const lettering=(text:string,x:number,y:number,size:number,spacing:number,maxWidth:number)=>{
   g.save();g.font=size+'px Georgia, Times New Roman, serif';g.textBaseline='alphabetic';
   const widths=Array.from(text).map(c=>g.measureText(c).width);
   const natural=widths.reduce((a,b)=>a+b,0)+spacing*(widths.length-1);
   const stretch=Math.min(1,maxWidth/natural);
   g.translate(x,y);g.scale(stretch,1);let xx=-natural/2;
   g.shadowColor='#021711';g.shadowBlur=1.7;g.shadowOffsetY=2;
   const ink=gold(0,-size,0,4);
   for(const [i,ch] of Array.from(text).entries()){
     g.fillStyle=ink;g.fillText(ch,xx,0);g.shadowColor='transparent';
     g.strokeStyle='rgba(255,230,166,.55)';g.lineWidth=.45;g.strokeText(ch,xx,-.4);
     g.shadowColor='#021711';xx+=widths[i]+spacing;
   }
   g.restore();
 };
 const curl=(x:number,y:number,flip:number,factor:number)=>{
   g.save();g.translate(x,y);g.scale(flip*factor,factor);
   const draw=()=>{g.moveTo(0,0);g.bezierCurveTo(22,-13,27,-38,55,-35);g.bezierCurveTo(78,-32,61,-12,46,-22);
     g.moveTo(4,-4);g.bezierCurveTo(24,-41,52,-48,75,-38);g.moveTo(26,-25);g.quadraticCurveTo(18,-52,31,-61);};
   line('#543615',4,draw);line('#e9b858',2,draw);line('#ffe7a0',.65,draw);g.restore();
 };
 curl(cx-2,207,-1,1);curl(cx+2,207,1,1);diamond(cx,209,10);diamond(cx,154,22);
 line('#d6aa5a',1.6,()=>{g.moveTo(cx-185,208);g.lineTo(cx-35,210);g.moveTo(cx+35,210);g.lineTo(cx+185,208);});
 lettering('SENETERNAL',cx,307,81,0,548);
 lettering('THE TABLETOP',cx,360,26,5.7,420);
 line('#c99440',1.8,()=>{g.moveTo(cx-225,351);g.lineTo(cx-179,351);g.moveTo(cx+179,351);g.lineTo(cx+225,351);});
 const cy=548,rad=119;
 for(const [r,w] of [[rad,4.5],[rad-10,2.3],[rad-24,1.2]]){
   line('#5b3716',w+2,()=>g.arc(cx,cy+1,r,0,Math.PI*2));
   line('#ddb05b',w,()=>g.arc(cx,cy,r,0,Math.PI*2));
   line('#fff0af',.8,()=>g.arc(cx,cy-.7,r,0,Math.PI*2));
 }
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16;line('#bc8b3d',1.2,()=>{g.moveTo(cx+Math.cos(a)*(rad-22),cy+Math.sin(a)*(rad-22));g.lineTo(cx+Math.cos(a)*(rad-10),cy+Math.sin(a)*(rad-10));});
 }
 // Eight-point faceted compass, each point made from two foil faces.
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,tip=i%2===0?113:70,base=i%2===0?13:10;
   g.save();g.translate(cx,cy);g.rotate(a);
   g.beginPath();g.moveTo(0,0);g.lineTo(-base,-17);g.lineTo(0,-tip);g.closePath();g.fillStyle='#f7d281';g.fill();
   g.beginPath();g.moveTo(0,0);g.lineTo(base,-17);g.lineTo(0,-tip);g.closePath();g.fillStyle='#aa7127';g.fill();
   line('#fbe7aa',.8,()=>{g.moveTo(0,-tip);g.lineTo(0,0);});g.restore();
 }
 diamond(cx,cy,13);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;diamond(cx+Math.cos(a)*(rad+4),cy+Math.sin(a)*(rad+4),12);}
 curl(cx-125,cy+65,-1,1.08);curl(cx+125,cy+65,1,1.08);
 curl(cx-110,cy+104,-1,.76);curl(cx+110,cy+104,1,.76);
 lettering('THE TABLETOP',cx,786,26,5,390);lettering('COMPANION',cx,820,26,5.4,390);
 line('#e4b660',1.7,()=>{g.moveTo(cx-118,854);g.lineTo(cx-20,854);g.moveTo(cx+20,854);g.lineTo(cx+118,854);});diamond(cx,854,13);
 // Four identical mirrored fittings, attached to the exact border
 // endpoints. No corner can extend past the single shared silhouette.
 for(const sx of [-1,1])for(const sy of [-1,1]){
   g.save();g.translate(sx===1?right:left,sy===1?bottom:top);g.scale(-sx,-sy);
   const plate=()=>{g.beginPath();g.moveTo(-4,97);g.lineTo(-4,17);g.quadraticCurveTo(-4,-4,17,-4);
     g.lineTo(97,-4);g.bezierCurveTo(93,22,62,26,40,44);g.bezierCurveTo(24,59,25,88,-4,97);g.closePath();};
   g.shadowColor='rgba(0,13,9,.76)';g.shadowBlur=2.6;g.shadowOffsetY=2;
   plate();g.fillStyle=gold(0,0,86,92);g.fill();g.shadowColor='transparent';
   g.strokeStyle='#85511c';g.lineWidth=2.3;g.stroke();
   line('#ffe3a0',1.6,()=>{g.moveTo(1,89);g.lineTo(1,18);g.quadraticCurveTo(1,1,18,1);g.lineTo(89,1);});
   line('#81521e',3.2,()=>{g.moveTo(8,77);g.bezierCurveTo(20,42,44,22,77,8);});
   line('#f2cb76',1.7,()=>{g.moveTo(9,76);g.bezierCurveTo(21,42,45,23,77,9);});
   const rivet=g.createRadialGradient(23,20,1,27,26,12);rivet.addColorStop(0,'#fff0b2');rivet.addColorStop(.34,'#e4b255');rivet.addColorStop(.74,'#a36b23');rivet.addColorStop(1,'#6a441b');
   g.beginPath();g.arc(26,26,12,0,Math.PI*2);g.fillStyle=rivet;g.fill();g.strokeStyle='#93632a';g.lineWidth=.8;g.stroke();
   g.restore();
 }
 g.restore();return canvas;
}
