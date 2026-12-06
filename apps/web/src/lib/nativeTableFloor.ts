import {getTableFloor,enableNativeFloor,unprojectTableHeight,type TableProjection,type FloorSource,type CameraPoint} from './tableCameraProjection';
const urls=new WeakMap<object,string>();
function sourceUrl(source:FloorSource):string{
 const prior=urls.get(source);if(prior)return prior;
 let url:string;
 if(source instanceof HTMLImageElement)url=source.currentSrc||source.src;
 else if(source instanceof HTMLCanvasElement)url=source.toDataURL();
 else{const c=document.createElement('canvas');c.width=source.width;c.height=source.height;
  const ctx=c.getContext('2d');if(!ctx)throw Error('Floor texture canvas unavailable');
  ctx.drawImage(source,0,0);url=c.toDataURL();}
 urls.set(source,url);return url;
}
/** A separate physical room plane, using the original Pixi repeating
 * material and lighting. Never enlarge a captured viewport rectangle. */
export function createNativeTableFloor(host:HTMLElement,before:HTMLElement){
 const floor=document.createElement('div');floor.className='seneternal-native-floor';
 floor.style.cssText='position:absolute;left:0;top:0;z-index:0;pointer-events:none;transform-origin:0 0;transition:none!important;animation:none!important;display:none;background-repeat:repeat;';
 const light=document.createElement('img');light.draggable=false;light.alt='';
 light.style.cssText='position:absolute;pointer-events:none;max-width:none;max-height:none;display:none;transition:none!important;animation:none!important;';
 // The canonical overhead light map has opaque edges; in an oblique
 // room view feather those edges instead of painting a floating rectangle.
 light.style.maskImage='radial-gradient(ellipse at center,#000 0%,#000 48%,transparent 72%)';
 light.style.webkitMaskImage=light.style.maskImage;
 const shadow=document.createElement('img');shadow.draggable=false;shadow.alt='';
 shadow.style.cssText='position:absolute;pointer-events:none;max-width:none;max-height:none;display:none;transition:none!important;animation:none!important;';
 floor.append(light,shadow);host.insertBefore(floor,before);
 let key='';
 const sync=(projection:TableProjection)=>{
  try{
   const snap=getTableFloor(host);
   if(!snap||snap.tileWidth<.01||snap.tileHeight<.01)throw Error('Canonical floor unavailable');
   const {origin,right,down,tileWidth,tileHeight,depth}=snap;
   const det=right.x*down.y-right.y*down.x;
   if(Math.abs(det)<.00001)throw Error('Singular floor transform');
   const local=(p:CameraPoint)=>{const x=p.x-origin.x,y=p.y-origin.y;
    return {x:(x*down.y-y*down.x)/det,y:(right.x*y-right.y*x)/det};};
   const {width,height}=projection.pose;
   const corners=[[0,0],[width,0],[width,height],[0,height]].map(([x,y])=>local(unprojectTableHeight(projection,x,y,-depth)));
   if(corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('Invalid floor extent');
   const left=(Math.floor(Math.min(...corners.map(p=>p.x))/tileWidth)-1)*tileWidth;
   const top=(Math.floor(Math.min(...corners.map(p=>p.y))/tileHeight)-1)*tileHeight;
   const endX=(Math.ceil(Math.max(...corners.map(p=>p.x))/tileWidth)+1)*tileWidth;
   const endY=(Math.ceil(Math.max(...corners.map(p=>p.y))/tileHeight)+1)*tileHeight;
   const w=endX-left,h=endY-top;
   if(w<=0||h<=0||w>24000||h>24000)throw Error('Unsafe floor extent');
   const x=origin.x+right.x*left+down.x*top,y=origin.y+right.y*left+down.y*top;
   const matrix=new DOMMatrix(projection.css).multiply(new DOMMatrix([
    right.x,right.y,0,0,down.x,down.y,0,0,0,0,1,0,x,y,-depth,1]));
   const url=sourceUrl(snap.texture),lightUrl=snap.light?sourceUrl(snap.light.texture):'',shadowUrl=snap.shadow?sourceUrl(snap.shadow.texture):'';
   const next=[matrix.toString(),w,h,tileWidth,tileHeight,url,lightUrl,snap.light?.origin.x,snap.light?.origin.y,snap.light?.width,snap.light?.height,shadowUrl,snap.shadow?.origin.x,snap.shadow?.origin.y,snap.shadow?.width,snap.shadow?.height].join('|');
   if(next!==key){
    key=next;floor.style.width=w+'px';floor.style.height=h+'px';
    floor.style.backgroundImage='url('+JSON.stringify(url)+')';
    floor.style.backgroundSize=tileWidth+'px '+tileHeight+'px';
    floor.style.setProperty('transform',matrix.toString(),'important');
    if(snap.light){
     const at=local(snap.light.origin);light.src=lightUrl;light.style.left=(at.x-left)+'px';light.style.top=(at.y-top)+'px';
     light.style.width=snap.light.width+'px';light.style.height=snap.light.height+'px';light.style.display='block';
    }else light.style.display='none';
    if(snap.shadow){
     const at=local(snap.shadow.origin);shadow.src=shadowUrl;shadow.style.left=(at.x-left+depth*.10)+'px';shadow.style.top=(at.y-top+depth*.13)+'px';shadow.style.width=snap.shadow.width+'px';shadow.style.height=snap.shadow.height+'px';shadow.style.display='block';
    }else shadow.style.display='none';
   }
   floor.style.display='block';enableNativeFloor(host,true);host.dataset.nativeFloor='true';
  }catch{
   floor.style.display='none';enableNativeFloor(host,false);delete host.dataset.nativeFloor;
  }
 };
 return {sync,destroy:()=>{enableNativeFloor(host,false);delete host.dataset.nativeFloor;floor.remove();}};
}
