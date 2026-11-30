/** Real Three.js hardcover rendered into a cached transparent tabletop sprite.
 * This keeps one Pixi gesture target and avoids running a second perpetual
 * animation loop for an object that is normally stationary.
 */
import * as THREE from 'three';
import {installTabletopReflections} from '../lib/Dice3DLighting';
import type {TomeDesign} from './Pseudo3DBook';
import {bookCoverArtworkUrl,bookCoverRevision,loadCoverImage} from '../lib/bookCoverArtwork';

const themes:Record<TomeDesign,{leather:string;dark:string;foil:string;paper:string;strap?:boolean;glyph:string}>={
  tiny:{leather:'#753039',dark:'#341d26',foil:'#dfba76',paper:'#ead8b7',glyph:'✦'},
  dragon:{leather:'#153e3b',dark:'#081b19',foil:'#d6ad68',paper:'#b9955d',glyph:'✧'},
  journal:{leather:'#713044',dark:'#2c1625',foil:'#e5bbaa',paper:'#e7d7bf',glyph:'❖'},
  arcane:{leather:'#573a28',dark:'#25180f',foil:'#f3cd83',paper:'#eee0bb',glyph:'✴'},
  strapped:{leather:'#65402d',dark:'#2d1d17',foil:'#cda873',paper:'#ebdfc6',strap:true,glyph:'◆'}
};
const cache=new Map<TomeDesign,{revision:number;promise:Promise<HTMLCanvasElement>}>();
export function getBookCanvas(design:TomeDesign):Promise<HTMLCanvasElement>{
  const revision=design==='dragon'?bookCoverRevision():0;
  const cached=cache.get(design);
  if(cached?.revision===revision)return cached.promise;
  const promise=(async()=>{
    const reference=design==='dragon'?await loadCoverImage(bookCoverArtworkUrl()).catch(()=>null):null;
    try{return renderBook(design,reference);}
    catch(error){if(reference)return referenceCoverFallback(reference);throw error;}
  })();
  const entry={revision,promise};cache.set(design,entry);
  promise.catch(()=>{if(cache.get(design)===entry)cache.delete(design);});
  return promise;
}
/** Match the actual artwork even on devices without a spare WebGL context.
 * The physical interaction target is still owned by Pseudo3DBook. */
function referenceCoverFallback(reference:HTMLImageElement):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=2376;
  const g=canvas.getContext('2d');if(!g)throw Error('Cover canvas unavailable');
  g.scale(1.8,1.8);
  g.shadowColor='#06100d99';g.shadowBlur=24;g.shadowOffsetY=12;
  g.fillStyle='#102a28';g.beginPath();g.roundRect(82,68,836,1184,24);g.fill();
  g.shadowColor='transparent';
  g.fillStyle='#6f502c';g.fillRect(139,1198,754,33);
  for(let i=0;i<28;i++){g.fillStyle=i%3===0?'#d7b37b':'#967040';g.fillRect(140,1200+i,750,.65);}
  const spine=g.createLinearGradient(82,0,156,0);
  spine.addColorStop(0,'#091b1a');spine.addColorStop(.4,'#305955');spine.addColorStop(.75,'#183e3b');spine.addColorStop(1,'#071b19');
  g.fillStyle=spine;g.beginPath();g.roundRect(82,68,80,1170,25);g.fill();
  for(const y of [158,269,485,793,1012,1163]){
    const band=g.createLinearGradient(0,y-9,0,y+9);
    band.addColorStop(0,'#66431b');band.addColorStop(.3,'#e9c88b');band.addColorStop(.6,'#b58444');band.addColorStop(1,'#5e3c1d');
    g.fillStyle=band;g.fillRect(85,y-9,74,18);
  }
  g.save();g.beginPath();g.roundRect(147,68,771,1168,24);g.clip();
  g.drawImage(reference,147,68,771,1168);g.restore();
  return canvas;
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
function decoratedCover(style:typeof themes[TomeDesign]):THREE.CanvasTexture{
  const canvas=document.createElement('canvas');
  // Paint at 2x and downsample on the actual 3D model, rather than
  // stretching tiny raster letters across the full miniature cover.
  canvas.width=2304;canvas.height=3072;
  const g=canvas.getContext('2d');
  if(!g)throw Error('Canvas drawing is unavailable');
  g.scale(3,3);
  const gold=style.foil;
  g.clearRect(0,0,768,1024);
  // Real embossed relief: the dark offset silhouette persists when the
  // 768px foil texture is downsampled onto its miniature tabletop cover.
  g.shadowColor='rgba(4,6,5,.96)';
  g.shadowBlur=19;
  g.shadowOffsetX=7;
  g.shadowOffsetY=10;
  // Framed blind embossing: double gilt rules, rounded corner ornaments,
  // spine-side hinge and fine binding filigree.
  g.strokeStyle=gold;g.lineJoin='round';
  g.globalAlpha=1;g.lineWidth=10;g.strokeRect(67,66,634,891);
  g.globalAlpha=.84;g.lineWidth=4;g.strokeRect(85,84,598,855);
  g.globalAlpha=.91;g.lineWidth=3;
  for(const sy of [1,-1])for(const sx of [1,-1]){
    g.save();g.translate(sx===1?110:658,sy===1?122:900);g.scale(sx,sy);
    g.beginPath();g.moveTo(0,72);g.bezierCurveTo(0,14,16,0,72,0);g.stroke();
    g.beginPath();g.moveTo(11,53);g.quadraticCurveTo(19,19,53,11);g.stroke();
    g.beginPath();g.arc(14,14,5,0,Math.PI*2);g.fillStyle=gold;g.fill();
    g.restore();
  }
  g.globalAlpha=1;g.fillStyle=gold;g.textAlign='center';
  // Every letter and ornamental stroke shares the same deep inset shadow,
  // not just SENETERNAL; retain the colored foil above the relief.
  // The former 132px unbounded word was clipped on both sides.
  // Measure every design's real Georgia glyph widths, including fallback
  // fonts, and reserve the entire inner inlaid rectangle for the title.
  let titleSize=112;
  do{
    g.font='bold '+titleSize+'px Georgia, Times New Roman, serif';
    if(g.measureText('SENETERNAL').width<=570)break;
    titleSize-=2;
  }while(titleSize>50);
  g.shadowBlur=3;g.shadowOffsetX=1;g.shadowOffsetY=2;
  g.fillText('SENETERNAL',384,300,570);
  g.globalAlpha=.96;g.font='bold 37px Georgia, serif';
  g.fillText('THE TABLETOP',384,357,530);
  g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
  g.lineWidth=3;g.beginPath();g.moveTo(221,388);g.lineTo(547,388);g.stroke();
  g.globalAlpha=1;
  g.beginPath();g.arc(384,572,147,0,Math.PI*2);g.stroke();
  g.beginPath();g.arc(384,572,131,0,Math.PI*2);g.stroke();
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,p1=122,p2=i%3===0?171:157;
    g.beginPath();g.moveTo(384+Math.cos(a)*p1,572+Math.sin(a)*p1);
    g.lineTo(384+Math.cos(a)*p2,572+Math.sin(a)*p2);g.stroke();
  }
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 173px Georgia, serif';g.fillText(style.glyph,384,578);
  g.globalAlpha=.90;g.font='italic 33px Georgia, serif';
  g.fillText('THE TABLETOP COMPANION',384,835);
  g.globalAlpha=1;
  const t=new THREE.CanvasTexture(canvas);
  t.colorSpace=THREE.SRGBColorSpace;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.magFilter=THREE.LinearFilter;t.anisotropy=16;return t;
}
function renderBook(design:TomeDesign,reference:HTMLImageElement|null=null):HTMLCanvasElement{
  const style=themes[design];
  const scene=new THREE.Scene();
  installTabletopReflections(scene);
  const width=1800,height=2376;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setSize(width,height,false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.5;
  renderer.setClearColor(0x000000,0);
  // Nearly straight overhead: cover edges remain parallel to the cards.
  // The shallow pitch still reveals real pages, boards and spine thickness.
  const camera=new THREE.OrthographicCamera(-1.18,1.18,1.56,-1.56,.1,50);
  camera.position.set(0,-.78,10.8);camera.lookAt(0,0,.16);
  scene.add(new THREE.HemisphereLight(0xfaf0d8,0x172c32,2.15));
  const key=new THREE.DirectionalLight(0xffe3b9,3.6);
  key.position.set(-3,-4,8);scene.add(key);
  const rim=new THREE.DirectionalLight(0xa2d3e0,2.1);
  rim.position.set(4,3,6);scene.add(rim);
  // Native leather grain height map, deterministic and rendered only when
  // the cached book illustration is created. Foil and paper remain separate.
  const grainCanvas=document.createElement('canvas');
  grainCanvas.width=512;grainCanvas.height=512;
  const grain=grainCanvas.getContext('2d');
  if(grain){
    grain.fillStyle='#808080';grain.fillRect(0,0,512,512);
    let seed=91937;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<13000;i++){
      const x=random()*512,y=random()*512,r=.7+random()*1.8;
      grain.fillStyle=i%2?'#a0a0a0':'#555555';
      grain.globalAlpha=.25+random()*.45;
      grain.beginPath();grain.ellipse(x,y,r,r*.56,random()*Math.PI,0,Math.PI*2);grain.fill();
    }
    grain.globalAlpha=1;
  }
  const leatherGrain=new THREE.CanvasTexture(grainCanvas);
  leatherGrain.wrapS=leatherGrain.wrapT=THREE.RepeatWrapping;
  leatherGrain.repeat.set(2,2);
  const leather=new THREE.MeshPhysicalMaterial({
    color:style.leather,roughness:.75,metalness:.04,
    bumpMap:leatherGrain,bumpScale:.012,
    clearcoat:.16,clearcoatRoughness:.55
  });
  const deep=new THREE.MeshStandardMaterial({color:style.dark,roughness:.9});
  const gold=new THREE.MeshStandardMaterial({color:style.foil,metalness:.78,roughness:.27});
  const goldMuted=new THREE.MeshStandardMaterial({color:style.foil,metalness:.52,roughness:.49});
  const paper=new THREE.MeshStandardMaterial({color:style.paper,roughness:.97});
  const leaf=new THREE.MeshStandardMaterial({color:0xb8a48a,roughness:.98});
  const mesh=(geometry:THREE.BufferGeometry,material:THREE.Material|THREE.Material[],
    x:number,y:number,z:number):THREE.Mesh=>{
    const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);
    scene.add(item);return item;
  };
  const page=mesh(new THREE.BoxGeometry(1.70,2.41,.183),paper,.060,0,.154);
  // Layered fore-edge bands provide actual dimensional page texture.
  const leafCount=reference?44:24;
  for(let i=0;i<leafCount;i++){
    const z=.073+i*.156/leafCount;
    mesh(new THREE.BoxGeometry(.006,2.36,.002),i%3===0?leaf:paper,.916,0,z);
    mesh(new THREE.BoxGeometry(1.66,.006,.002),i%4===0?leaf:paper,.06,-1.211,z);
  }
  const coverShape=roundedCover(1.91,2.67,.075);
  const board=()=>new THREE.ExtrudeGeometry(coverShape,{
    depth:.057,bevelEnabled:true,bevelThickness:.014,bevelSize:.013,
    bevelSegments:3,steps:1,curveSegments:7
  });
  mesh(board(),[leather,deep],0,0,.025);
  mesh(board(),[leather,deep],0,0,.252);
  // Subtle leather hinge and curved sewn spine with five raised bands.
  mesh(new THREE.CylinderGeometry(.125,.13,2.53,32),leather,-.89,0,.18);
  if(!reference)mesh(new THREE.BoxGeometry(.024,2.50,.014),goldMuted,-.728,0,.330);
  for(const y of reference?[-1.16,-.91,-.49,.24,.86,1.12]:[-1.15,-.96,.96,1.15]){
    mesh(new THREE.CylinderGeometry(.132,.132,reference?.048:.036,32),goldMuted,-.89,y,.18);
    if(reference){
      mesh(new THREE.CylinderGeometry(.134,.134,.009,32),gold,-.89,y-.021,.18);
      mesh(new THREE.CylinderGeometry(.134,.134,.009,32),gold,-.89,y+.021,.18);
    }
  }
  // Filigree is embossed on the actual horizontal top-cover plane.
  // The approved cover is an actual image texture, not a recreation of
  // its lettering or decoration. Use unlit sRGB to preserve its baked
  // engraving, patina and highlights; the solid edges still receive 3D light.
  let foiling:THREE.Texture;
  if(reference){
    foiling=new THREE.Texture(reference);foiling.needsUpdate=true;
    foiling.colorSpace=THREE.SRGBColorSpace;
    foiling.minFilter=THREE.LinearMipmapLinearFilter;foiling.magFilter=THREE.LinearFilter;
    foiling.generateMipmaps=true;foiling.anisotropy=16;
    const face=new THREE.MeshBasicMaterial({map:foiling,toneMapped:false,side:THREE.DoubleSide});
    // Preserve the approved image's aspect ratio within the existing board.
    const faceWidth=1.83,faceHeight=faceWidth*reference.naturalHeight/reference.naturalWidth;
    mesh(new THREE.PlaneGeometry(faceWidth,Math.min(2.64,faceHeight)),face,.045,0,.340);
  }else{
    foiling=decoratedCover(style);
    const foilMat=new THREE.MeshBasicMaterial({map:foiling,transparent:true,
      depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    mesh(new THREE.PlaneGeometry(1.76,2.49),foilMat,.016,0,.340);
  }
  // Gilded board edges and head/tail bands are independent solid geometry.
  for(const y of [-1.321,1.321]){
    mesh(new THREE.BoxGeometry(1.64,.025,.014),goldMuted,.085,y,.310);
  }
  // Reference corner guards are already in the approved artwork. Never
  // obscure the engraved brass with the old plain square fittings.
  if(!reference)for(const y of [-1.20,1.20]){
    for(const x of [-.77,.76]){
      mesh(new THREE.BoxGeometry(.125,.098,.021),gold,x,y,.352);
    }
  }
  if(style.strap){
    const belt=new THREE.MeshStandardMaterial({color:0x33261d,roughness:.88});
    for(const y of [-.67,.67]){
      mesh(new THREE.BoxGeometry(1.85,.105,.036),belt,.02,y,.367);
      mesh(new THREE.BoxGeometry(.19,.14,.043),gold,.63,y,.405);
      mesh(new THREE.BoxGeometry(.12,.085,.046),deep,.63,y,.428);
    }
  }
  // Contact shadow is transparent and stops the object looking pasted on.
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=128;shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d');
  if(ctx){
    const grad=ctx.createRadialGradient(64,64,12,64,64,62);
    grad.addColorStop(0,'rgba(0,0,0,.43)');
    grad.addColorStop(.6,'rgba(0,0,0,.23)');
    grad.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  }
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,
    depthWrite:false,side:THREE.DoubleSide});
  mesh(new THREE.PlaneGeometry(2.33,3.05),shadowMat,.13,.06,-.036);
  renderer.render(scene,camera);
  const out=document.createElement('canvas');
  out.width=width;out.height=height;
  const outctx=out.getContext('2d');
  if(!outctx){renderer.dispose();throw Error('2D canvas unavailable');}
  outctx.drawImage(renderer.domElement,0,0);
  scene.traverse(object=>{
    if(object instanceof THREE.Mesh){
      object.geometry.dispose();
      const mats=Array.isArray(object.material)?object.material:[object.material];
      for(const mat of mats)mat.dispose();
    }
  });
  foiling.dispose();shadowTexture.dispose();leatherGrain.dispose();
  renderer.dispose();renderer.forceContextLoss();
  void page;return out;
}
