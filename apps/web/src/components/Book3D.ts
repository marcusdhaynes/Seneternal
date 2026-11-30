/** A physical hardcover, baked into one cached transparent tabletop sprite.
 * All ornament is native geometry or material relief, never a rectangular
 * photograph floating above the board. */
import * as THREE from 'three';
import {installTabletopReflections} from '../lib/Dice3DLighting';
import {specialtyMaterialPixels} from '../lib/specialtyMaterial';
import {paintApprovedFolio,APPROVED_FOLIO_WIDTH,APPROVED_FOLIO_HEIGHT} from './ApprovedClosedFolio';
import type {TomeDesign} from './Pseudo3DBook';
import {bookCoverArtworkUrl,bookCoverRevision,hasCustomBookCover,loadCoverImage} from '../lib/bookCoverArtwork';

const themes:Record<TomeDesign,{leather:string;dark:string;foil:string;paper:string;strap?:boolean;glyph:string}>={
  tiny:{leather:'#753039',dark:'#341d26',foil:'#dfba76',paper:'#ead8b7',glyph:'✦'},
  dragon:{leather:'#123c3d',dark:'#071c1e',foil:'#c9a05b',paper:'#b9955d',glyph:'✧'},
  journal:{leather:'#713044',dark:'#2c1625',foil:'#e5bbaa',paper:'#e7d7bf',glyph:'❖'},
  arcane:{leather:'#573a28',dark:'#25180f',foil:'#f3cd83',paper:'#eee0bb',glyph:'✴'},
  strapped:{leather:'#65402d',dark:'#2d1d17',foil:'#cda873',paper:'#ebdfc6',strap:true,glyph:'◆'}
};

const cache=new Map<TomeDesign,{revision:number;promise:Promise<HTMLCanvasElement>}>();
export function getBookCanvas(design:TomeDesign):Promise<HTMLCanvasElement>{
 const revision=design==='dragon'?bookCoverRevision():0;
 const cached=cache.get(design);if(cached?.revision===revision)return cached.promise;
 const promise=(async()=>{
   // A user-selected print is optional. The default never decodes the old
   // low-resolution reference photograph.
   const custom=design==='dragon'&&hasCustomBookCover()?await loadCoverImage(bookCoverArtworkUrl()).catch(()=>null):null;
   // The approved top-down design is the entire closed object, not a
   // photograph inset onto a second board. Alternate and custom covers
   // retain their existing physical 3D material renderer.
   if(design==='dragon'&&!custom)return paintApprovedFolio(makeLeather(themes[design]));
   const surfaces=makeCoverSurfaces(themes[design],custom);
   try{return renderBook(design,surfaces);}
   catch{return renderFallback(themes[design],surfaces);}
 })();
 const entry={revision,promise};cache.set(design,entry);
 promise.catch(()=>{if(cache.get(design)===entry)cache.delete(design);});
 return promise;
}
function roundedCover(width:number,height:number,radius:number):THREE.Shape{
  const s=new THREE.Shape(),x=width/2,y=height/2,r=radius;
  s.moveTo(-x+r,-y);
  s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
  s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return s;
}

type Style=typeof themes[TomeDesign];
const W=768,H=1024,BOARD_W=1.91,BOARD_H=2.67;
const BOARD_RADIUS=.075,GUARD_INSET=.008,GUARD_BEVEL=.004;
const SPINE_X=-.91,SPINE_Z=.167,SPINE_RADIUS=.136,SPINE_DEPTH=.156;
const canvas2d=(width:number,height:number)=>{
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Book material canvas unavailable');return {canvas,ctx};
};
const randomGenerator=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function makeLeather(style:Style){
 const {canvas,ctx}=canvas2d(512,512);
 const base=style.leather.match(/[0-9a-f]{2}/gi)!.map(v=>parseInt(v,16)) as [number,number,number];
 const data=ctx.createImageData(512,512);
 data.data.set(specialtyMaterialPixels(512,base,'leather',193));
 ctx.putImageData(data,0,0);
 // Fine scuffs and curved creases, not a stock photo or flat colored fill.
 const rng=randomGenerator(811);
 for(let i=0;i<1900;i++){
   const x=rng()*512,y=rng()*512,l=2+rng()*18,angle=rng()*Math.PI*2;
   ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo(x+Math.cos(angle)*l*.45+2,y+Math.sin(angle)*l*.5-1,x+Math.cos(angle)*l,y+Math.sin(angle)*l);
   ctx.lineWidth=.2+rng()*.65;ctx.strokeStyle=i%4===0?'rgba(198,152,83,.19)':'rgba(0,10,10,.25)';ctx.stroke();
 }
 return canvas;
}
/** Native stamped ornament. The SAME stencil drives albedo, emboss height,
 * and metallic response, including the letterforms and compass. */
function drawFoilStencil(g:CanvasRenderingContext2D,style:Style){
 g.save();g.scale(3,3);g.fillStyle='#fff';g.strokeStyle='#fff';g.lineJoin='round';g.lineCap='round';
 const rect=(x:number,y:number,w:number,h:number,r:number,l:number)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.lineWidth=l;g.stroke();};
 rect(13,13,742,998,24,2.5);rect(28,28,712,968,19,1.2);
 rect(65,67,638,890,9,8);rect(77,79,614,866,5,2.5);rect(91,93,586,838,4,3);
 // Beaded gilding and fine outer saddle stitches.
 for(let x=98;x<=670;x+=6){for(const y of [101,923]){g.beginPath();g.arc(x,y,1.15,0,Math.PI*2);g.fill();}}
 for(let y=108;y<=916;y+=6){for(const x of [99,669]){g.beginPath();g.arc(x,y,1.15,0,Math.PI*2);g.fill();}}
 const stroke=(w:number,draw:()=>void)=>{g.beginPath();g.lineWidth=w;draw();g.stroke();};
 for(const sx of [-1,1])for(const sy of [-1,1]){
   g.save();g.translate(sx===1?119:649,sy===1?132:892);g.scale(sx,sy);
   stroke(2.4,()=>{g.moveTo(0,65);g.bezierCurveTo(0,16,18,0,68,0);});
   stroke(1.6,()=>{g.moveTo(11,51);g.quadraticCurveTo(18,18,52,10);});
   g.beginPath();g.arc(14,14,3.8,0,Math.PI*2);g.fill();g.restore();
 }
 const leaf=(x:number,y:number,angle:number,scale:number)=>{
   g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-14,-8,-16,-32,0,-45);g.bezierCurveTo(16,-32,14,-8,0,0);g.fill();g.restore();
 };
 const flourish=(x:number,y:number,flip=1)=>{
   g.save();g.translate(x,y);g.scale(1,flip);
   for(const side of [-1,1]){
     g.save();g.scale(side,1);
     stroke(2,()=>{g.moveTo(0,0);g.bezierCurveTo(17,-28,44,-34,60,-18);g.bezierCurveTo(76,-1,43,9,42,-9);});
     leaf(14,-8,.7,.48);leaf(32,-19,1.1,.38);leaf(50,-18,1.9,.29);g.restore();
   }
   leaf(0,0,0,.65);g.restore();
 };
 flourish(384,156);flourish(384,907,-1);
 g.textAlign='center';g.textBaseline='alphabetic';
 let size=93;do{g.font='bold '+size+'px Georgia, Times New Roman, serif';if(g.measureText('SENETERNAL').width<=566)break;size-=1;}while(size>48);
 g.fillText('SENETERNAL',384,288,566);
 g.font='bold 37px Georgia, serif';g.fillText('THE TABLETOP',384,344,520);
 g.font='italic 29px Georgia, serif';g.fillText('THE TABLETOP COMPANION',384,832,550);
 const diamond=(x:number,y:number,r:number)=>{g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+2,y-2,x+r,y);g.quadraticCurveTo(x+2,y+2,x,y+r);g.quadraticCurveTo(x-2,y+2,x-r,y);g.quadraticCurveTo(x-2,y-2,x,y-r);g.fill();};
 for(const y of [376,868]){stroke(1.6,()=>{g.moveTo(206,y);g.lineTo(370,y);g.moveTo(398,y);g.lineTo(562,y);});diamond(384,y,9);}
 const cx=384,cy=560;
 for(const [radius,width] of [[135,3],[124,1.7]]){
   stroke(width,()=>g.arc(cx,cy,radius,0,Math.PI*2));
 }
 for(let i=0;i<88;i++){const a=i*Math.PI*2/88;g.beginPath();g.arc(cx+108*Math.cos(a),cy+108*Math.sin(a),1.15,0,Math.PI*2);g.fill();}
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6,r=i%3===0?169:150;
   stroke(2,()=>{g.moveTo(cx+Math.cos(a)*116,cy+Math.sin(a)*116);g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);});
   if(i%3===0)diamond(cx+Math.cos(a)*151,cy+Math.sin(a)*151,6);
 }
 // Curved four-point compass with a recessed diamond-shaped center.
 g.beginPath();g.moveTo(cx,cy-81);g.bezierCurveTo(cx+9,cy-26,cx+26,cy-9,cx+81,cy);
 g.bezierCurveTo(cx+26,cy+9,cx+9,cy+26,cx,cy+81);
 g.bezierCurveTo(cx-9,cy+26,cx-26,cy+9,cx-81,cy);
 g.bezierCurveTo(cx-26,cy-9,cx-9,cy-26,cx,cy-81);
 g.moveTo(cx,cy-27);g.lineTo(cx-27,cy);g.lineTo(cx,cy+27);g.lineTo(cx+27,cy);g.closePath();g.fill('evenodd');
 for(const side of [-1,1])for(const flip of [-1,1]){
   g.save();g.translate(cx+side*183,cy+flip*25);g.scale(side,flip);
   stroke(1.8,()=>{g.moveTo(-4,0);g.bezierCurveTo(30,-38,4,-97,-27,-110);g.bezierCurveTo(-41,-117,-49,-103,-39,-99);});
   leaf(13,-30,.52,.5);leaf(12,-60,-.8,.54);leaf(-5,-86,-.9,.48);g.restore();
 }
 // Small native embossed symbol on alternate designs.
 if(style.glyph!=='✧'){g.font='bold 18px Georgia, serif';g.fillText(style.glyph,384,775);}
 g.restore();
}
function makeCoverSurfaces(style:Style,custom:HTMLImageElement|null){
 const leather=makeLeather(style);
 const canvas=document.createElement('canvas');canvas.width=2304;canvas.height=3072;
 const g=canvas.getContext('2d');if(!g)throw Error('Cover canvas unavailable');
 const mask=canvas2d(canvas.width,canvas.height);drawFoilStencil(mask.ctx,style);
 const pattern=g.createPattern(leather,'repeat');g.fillStyle=pattern??style.leather;g.fillRect(0,0,canvas.width,canvas.height);
 const edge=g.createRadialGradient(1050,1020,180,1152,1536,1850);
 edge.addColorStop(0,'rgba(165,148,100,.055)');edge.addColorStop(.65,'rgba(0,0,0,0)');edge.addColorStop(1,'rgba(0,8,8,.64)');
 g.fillStyle=edge;g.fillRect(0,0,canvas.width,canvas.height);
 // Optional personal print is full-bleed on the physical material, not a
 // second plane or picture with an exposed rectangular border.
 if(custom){
   const ratio=Math.max(canvas.width/custom.naturalWidth,canvas.height/custom.naturalHeight);
   const iw=custom.naturalWidth*ratio,ih=custom.naturalHeight*ratio;
   g.drawImage(custom,(canvas.width-iw)/2,(canvas.height-ih)/2,iw,ih);
 }else{
   const colored=canvas2d(canvas.width,canvas.height);
   const tint=(color:string)=>{colored.ctx.globalCompositeOperation='source-over';colored.ctx.clearRect(0,0,canvas.width,canvas.height);colored.ctx.drawImage(mask.canvas,0,0);colored.ctx.globalCompositeOperation='source-in';colored.ctx.fillStyle=color;colored.ctx.fillRect(0,0,canvas.width,canvas.height);colored.ctx.globalCompositeOperation='source-over';};
   // Relief shadow and burnished lip remain crisp even at small zoom.
   tint('#07130e');g.globalAlpha=.87;g.drawImage(colored.canvas,4,7);g.globalAlpha=1;
   tint('#f4d99a');g.drawImage(colored.canvas,-1,-2);
   colored.ctx.clearRect(0,0,canvas.width,canvas.height);colored.ctx.drawImage(mask.canvas,0,0);
   colored.ctx.globalCompositeOperation='source-in';
   const gold=colored.ctx.createLinearGradient(0,0,canvas.width,canvas.height);
   for(const [at,col] of [[0,'#6e421d'],[.12,'#e8c283'],[.26,'#b88137'],[.39,'#f0d39a'],[.55,'#a06b2e'],[.72,'#e4bc73'],[.87,'#8f5e2b'],[1,'#d7b170']] as [number,string][])gold.addColorStop(at,col);
   colored.ctx.fillStyle=gold;colored.ctx.fillRect(0,0,canvas.width,canvas.height);
   g.drawImage(colored.canvas,0,0);
 }
 const height=canvas2d(canvas.width,canvas.height);
 // Actual material relief map, using the native grain and foil stencil.
 const grain=canvas2d(512,512),pixels=grain.ctx.createImageData(512,512);
 pixels.data.set(specialtyMaterialPixels(512,[122,122,122],'leather',193));grain.ctx.putImageData(pixels,0,0);
 height.ctx.fillStyle=height.ctx.createPattern(grain.canvas,'repeat')??'#777';height.ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!custom)height.ctx.drawImage(mask.canvas,0,0);
 const metal=canvas2d(canvas.width,canvas.height);metal.ctx.fillStyle='#080808';metal.ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!custom)metal.ctx.drawImage(mask.canvas,0,0);
 return {canvas,leather,grain:grain.canvas,height:height.canvas,metal:metal.canvas};
}
type Surfaces=ReturnType<typeof makeCoverSurfaces>;
function texture(canvas:HTMLCanvasElement,srgb=false){
 const t=new THREE.CanvasTexture(canvas);if(srgb)t.colorSpace=THREE.SRGBColorSpace;
 t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;return t;
}
function renderBook(design:TomeDesign,surfaces:Surfaces):HTMLCanvasElement{
 const style=themes[design],scene=new THREE.Scene();installTabletopReflections(scene);
 const width=1800,height=2376;
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setSize(width,height,false);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;renderer.setClearColor(0x000000,0);
 const camera=new THREE.OrthographicCamera(-1.18,1.18,1.56,-1.56,.1,50);
 // Preserve the tabletop footprint, with enough pitch to reveal pages.
 camera.position.set(.16,-1.65,10.8);camera.lookAt(0,0,.16);
 scene.add(new THREE.HemisphereLight(0xffead0,0x132a2c,1.4));
 const key=new THREE.DirectionalLight(0xffddb0,2.4);key.position.set(-3,-4,8);scene.add(key);
 const rim=new THREE.DirectionalLight(0xb9d8de,1.15);rim.position.set(4,3,5);scene.add(rim);
 const maps=[texture(surfaces.canvas,true),texture(surfaces.leather,true),texture(surfaces.grain),texture(surfaces.height),texture(surfaces.metal)];
 const [coverMap,leatherMap,grainMap,bumpMap,metalnessMap]=maps;
 leatherMap.wrapS=leatherMap.wrapT=grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;
 const leather=new THREE.MeshPhysicalMaterial({map:leatherMap,bumpMap:grainMap,bumpScale:.025,roughness:.78,metalness:.035,clearcoat:.10});
 const face=new THREE.MeshPhysicalMaterial({map:coverMap,bumpMap,bumpScale:.022,metalnessMap,metalness:.82,roughness:.56,clearcoat:.12});
 const gold=new THREE.MeshStandardMaterial({color:0xc5984e,metalness:.78,roughness:.31});
 const darkGold=new THREE.MeshStandardMaterial({color:0x805021,metalness:.62,roughness:.48});
 const brightGold=new THREE.MeshStandardMaterial({color:0xe4bd75,metalness:.84,roughness:.29});
 const paper=new THREE.MeshStandardMaterial({color:style.paper,roughness:.92,metalness:.16});
 const leaf=new THREE.MeshStandardMaterial({color:0x886033,roughness:.8,metalness:.28});
 const mesh=(geometry:THREE.BufferGeometry,material:THREE.Material|THREE.Material[],x:number,y:number,z:number)=>{
   const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);scene.add(item);return item;
 };
 mesh(new THREE.BoxGeometry(1.70,2.41,.183),paper,.060,0,.154);
 for(let i=0;i<52;i++){
   const z=.073+i*.156/52;
   mesh(new THREE.BoxGeometry(.007,2.38,.0015),i%4===0?leaf:paper,.916,0,z);
   mesh(new THREE.BoxGeometry(1.67,.007,.0015),i%3===0?leaf:paper,.06,-1.211,z);
 }
 const shape=roundedCover(BOARD_W,BOARD_H,BOARD_RADIUS);
 const board=()=>new THREE.ExtrudeGeometry(shape,{depth:.057,bevelEnabled:true,bevelThickness:.014,bevelSize:.013,bevelSegments:5,steps:1,curveSegments:12});
 mesh(board(),[leather,leather],0,0,.025);mesh(board(),[leather,leather],0,0,.252);
 // Fit UVs exactly to the hardcover silhouette, not an inset rectangle.
 // The surface follows the SAME rounded shape and touches its upper bevel.
 const surface=new THREE.ShapeGeometry(shape,16);
 const pos=surface.getAttribute('position'),uv=surface.getAttribute('uv');
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/BOARD_W+.5,pos.getY(i)/BOARD_H+.5);
 uv.needsUpdate=true;
 mesh(surface,face,0,0,.3232);
 // Curved spine and wrapped bands remain actual dimensional metal hardware.
 // Full-length rounded spine, sharing the cover height and cap radius.
 // The old short cylinder left abrupt square-ended shoulders.
 const spineProfile:THREE.Vector2[]=[];
 const half=BOARD_H/2,cap=BOARD_RADIUS;
 for(let i=0;i<=12;i++){
   const a=i*Math.PI/24;
   spineProfile.push(new THREE.Vector2(SPINE_RADIUS*Math.sin(a),-half+cap*(1-Math.cos(a))));
 }
 spineProfile.push(new THREE.Vector2(SPINE_RADIUS,half-cap));
 for(let i=1;i<=12;i++){
   const a=i*Math.PI/24;
   spineProfile.push(new THREE.Vector2(SPINE_RADIUS*Math.cos(a),half-cap+cap*Math.sin(a)));
 }
 const spine=mesh(new THREE.LatheGeometry(spineProfile,48),leather,SPINE_X,0,SPINE_Z);
 spine.scale.z=SPINE_DEPTH/SPINE_RADIUS;
 const band=(radius:number,thickness:number,y:number,material:THREE.Material)=>{
   const item=mesh(new THREE.CylinderGeometry(radius,radius,thickness,48),material,SPINE_X,y,SPINE_Z);
   item.scale.z=SPINE_DEPTH/SPINE_RADIUS;
 };
 for(const y of [-1.15,-.88,-.43,.30,.88,1.14]){
   band(.141,.053,y,darkGold);
   for(const d of [-.020,.020])band(.145,.010,y+d,brightGold);
   band(.143,.027,y,gold);
 }
 // Sculpted brass corner guards wrap into the board. All four are
 // curved triangular plates, with nested rims, scroll relief and rivets.
 const plate=new THREE.Shape();
 // Derive the outer plate edge from exactly the same quadratic curve
 // as roundedCover, with only a narrow uniform leather reveal.
 const inset=GUARD_INSET,arc=BOARD_RADIUS;
 plate.moveTo(inset,.25);plate.lineTo(inset,arc);plate.quadraticCurveTo(inset,inset,arc,inset);
 plate.lineTo(.25,inset);plate.quadraticCurveTo(.23,.083,.168,.108);
 plate.quadraticCurveTo(.104,.135,.073,.22);plate.quadraticCurveTo(.049,.249,inset,.25);
 const plateGeo=()=>new THREE.ExtrudeGeometry(plate,{depth:.012,bevelEnabled:true,bevelThickness:.005,bevelSize:GUARD_BEVEL,bevelSegments:3,steps:1,curveSegments:14});
 const rivetGeo=()=>new THREE.SphereGeometry(.026,18,10);
 const line=(points:THREE.Vector3[],material:THREE.Material,r=.0035)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,r,6,false),material,0,0,0);
 for(const sx of [-1,1])for(const sy of [-1,1]){
   const x=sx*BOARD_W/2,y=sy*BOARD_H/2;
   const guard=mesh(plateGeo(),gold,x,y,.324);guard.scale.set(-sx,-sy,1);
   const local=(u:number,v:number,z=.351)=>new THREE.Vector3(x-sx*u,y-sy*v,z);
   // Continuous matching lip, instead of a shifted miniature second plate.
   const outerLip:THREE.Vector3[]=[local(.018,.232,.342),local(.018,arc,.342)];
   for(let i=1;i<=12;i++){
     const t=i/12,k=1-t;
     outerLip.push(local(k*k*.018+2*k*t*.018+t*t*arc,k*k*arc+2*k*t*.018+t*t*.018,.342));
   }
   outerLip.push(local(.232,.018,.342));
   // Line segments retain the exact sampled outer corner instead of
   // Catmull-Rom overshooting straight sections.
   const lipCurve=new THREE.CurvePath<THREE.Vector3>();
   for(let i=1;i<outerLip.length;i++)lipCurve.add(new THREE.LineCurve3(outerLip[i-1],outerLip[i]));
   mesh(new THREE.TubeGeometry(lipCurve,40,.0032,6,false),brightGold,0,0,0);
   const rivet=mesh(rivetGeo(),gold,x-sx*.085,y-sy*.085,.35);rivet.scale.set(1,1,.48);
   line([local(.043,.208),local(.06,.151),local(.108,.105),local(.171,.058),local(.214,.043)],darkGold,.004);
   line([local(.048,.204,.355),local(.065,.150,.355),local(.115,.108,.355),local(.173,.062,.355),local(.212,.049,.355)],brightGold,.0022);
   line([local(.074,.152),local(.101,.144),local(.126,.125),local(.118,.106)],darkGold,.003);
   line([local(.151,.075),local(.143,.101),local(.126,.126),local(.105,.119)],darkGold,.003);
 }
 if(style.strap){
   const belt=new THREE.MeshStandardMaterial({color:0x33261d,roughness:.9});
   for(const y of [-.67,.67]){mesh(new THREE.BoxGeometry(1.85,.105,.036),belt,.02,y,.367);mesh(new THREE.BoxGeometry(.19,.14,.043),gold,.63,y,.405);}
 }
 const shadow=canvas2d(128,128),grad=shadow.ctx.createRadialGradient(64,64,14,64,64,62);
 grad.addColorStop(0,'rgba(0,0,0,.52)');grad.addColorStop(.65,'rgba(0,0,0,.26)');grad.addColorStop(1,'rgba(0,0,0,0)');
 shadow.ctx.fillStyle=grad;shadow.ctx.fillRect(0,0,128,128);
 const shadowTexture=texture(shadow.canvas);maps.push(shadowTexture);
 mesh(new THREE.PlaneGeometry(2.33,3.05),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}),.08,.04,-.036);
 try{
   renderer.render(scene,camera);
   const out=canvas2d(width,height);out.ctx.drawImage(renderer.domElement,0,0);return out.canvas;
 }finally{
   scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const mat of Array.isArray(object.material)?object.material:[object.material])mat.dispose();}});
   for(const map of maps)map.dispose();renderer.dispose();renderer.forceContextLoss();
 }
}
/** Matching native cover when WebGL cannot allocate a renderer. Everything
 * is drawn as one rounded physical object, not a pasted photograph. */
function renderFallback(style:Style,surfaces:Surfaces):HTMLCanvasElement{
 const {canvas,ctx:g}=canvas2d(1800,2376);g.scale(1.8,1.8);
 const x=99,y=70,w=815,h=1140,r=30;
 const rounded=(x:number,y:number,w:number,h:number,r:number)=>{g.beginPath();g.roundRect(x,y,w,h,r);};
 g.shadowColor='#05100dcc';g.shadowBlur=22;g.shadowOffsetY=15;
 g.fillStyle=style.dark;rounded(x-22,y+13,w+22,h+36,r);g.fill();g.shadowColor='transparent';
 const pages=g.createLinearGradient(0,y+h-5,0,y+h+28);pages.addColorStop(0,'#62401f');pages.addColorStop(.30,'#d3ae72');pages.addColorStop(.8,'#b48a53');pages.addColorStop(1,'#5d3a1e');
 g.fillStyle=pages;rounded(x+20,y+h-8,w-23,38,9);g.fill();
 for(let i=0;i<34;i++){g.fillStyle=i%3===0?'#78502788':'#efd5a34c';g.fillRect(x+25,y+h-4+i,w-35,.55);}
 g.save();rounded(x,y,w,h,r);g.clip();g.drawImage(surfaces.canvas,x,y,w,h);g.restore();
 g.strokeStyle='#06191a';g.lineWidth=3;rounded(x,y,w,h,r);g.stroke();
 const spine=g.createLinearGradient(x-38,0,x+24,0);spine.addColorStop(0,'#07191b');spine.addColorStop(.4,'#315852');spine.addColorStop(.7,style.leather);spine.addColorStop(1,'#06191b');
 // Match the full cover length and rounded caps in the non-WebGL path.
 g.fillStyle=spine;rounded(x-38,y,63,h,24);g.fill();
 g.save();rounded(x-38,y,63,h,24);g.clip();g.globalAlpha=.34;g.fillStyle=g.createPattern(surfaces.leather,'repeat')??style.leather;g.fillRect(x-38,y,63,h);g.restore();
 for(const v of [.08,.18,.34,.62,.84,.94]){
   const yy=y+h*v,band=g.createLinearGradient(0,yy-9,0,yy+9);
   band.addColorStop(0,'#6e441b');band.addColorStop(.2,'#edc985');band.addColorStop(.53,'#b17b37');band.addColorStop(.82,'#d7b06f');band.addColorStop(1,'#553316');
   g.fillStyle=band;rounded(x-40,yy-9,67,18,4);g.fill();
 }
 for(const sx of [-1,1])for(const sy of [-1,1]){
   g.save();g.translate(sx===1?x+w:x,sy===1?y+h:y);g.scale(-sx,-sy);
   const metal=g.createLinearGradient(4,4,84,90);metal.addColorStop(0,'#815122');metal.addColorStop(.26,'#f9dca0');metal.addColorStop(.58,'#aa7435');metal.addColorStop(1,'#e5bd7c');
   const reveal=3,corner=r;
   g.beginPath();g.moveTo(reveal,92);g.lineTo(reveal,corner);g.quadraticCurveTo(reveal,reveal,corner,reveal);g.lineTo(92,reveal);g.quadraticCurveTo(82,30,54,42);g.quadraticCurveTo(32,50,20,79);g.closePath();g.fillStyle=metal;g.fill();g.strokeStyle='#6e441f';g.lineWidth=2;g.stroke();
   g.strokeStyle='#f3d491';g.lineWidth=1.2;g.beginPath();g.moveTo(12,75);g.quadraticCurveTo(26,30,75,12);g.stroke();
   g.beginPath();g.arc(30,30,9,0,Math.PI*2);g.fillStyle=metal;g.fill();g.strokeStyle='#7c4b20';g.stroke();g.restore();
 }
 return canvas;
}
