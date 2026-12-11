// Cache ONLY procedural mat snapshots: no remote/custom image or game
// state is persisted. The exact same lossless pixels are reused on warm
// starts. Storage is opportunistic; blocked storage never delays rendering.
const version='seneternal-native-mat-v1';
const cacheUrl=()=>new URL('/__seneternal_native_mat_snapshot__',location.origin).href;
const memory=new Map<string,HTMLCanvasElement>();
let savedKey='',pendingKey='';
function remember(key:string,canvas:HTMLCanvasElement){
 memory.delete(key);memory.set(key,canvas);
 while(memory.size>14){const oldest=memory.keys().next().value;if(oldest===undefined)break;memory.delete(oldest);}
}
export function readNativeMat(key:string){return memory.get(key);}
if(typeof caches!=='undefined'&&typeof document!=='undefined'){
 void caches.open(version).then(async cache=>{
  const response=await cache.match(cacheUrl());if(!response)return;
  const key=decodeURIComponent(response.headers.get('X-Mat-Key')||'');
  if(!key||memory.has(key))return;
  const bitmap=await createImageBitmap(await response.blob());
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  canvas.getContext('2d')?.drawImage(bitmap,0,0);bitmap.close();
  if(!memory.has(key))remember(key,canvas);savedKey=key;
 }).catch(()=>{});
}
export function rememberNativeMat(key:string,canvas:HTMLCanvasElement,persist:boolean){
 remember(key,canvas);
 if(!persist||typeof caches==='undefined'||key===savedKey||key===pendingKey||key.length>12000)return;
 pendingKey=key;
 const save=()=>{canvas.toBlob(blob=>{
  if(!blob||pendingKey!==key)return;
  void caches.open(version).then(cache=>cache.put(cacheUrl(),new Response(blob,{headers:{'Content-Type':'image/png','X-Mat-Key':encodeURIComponent(key)}}))).then(()=>{savedKey=key;}).catch(()=>{}).finally(()=>{if(pendingKey===key)pendingKey='';});
 },'image/png');};
 if(typeof requestIdleCallback==='function')requestIdleCallback(save,{timeout:5000});else setTimeout(save,1000);
}
