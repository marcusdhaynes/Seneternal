import {accountStorage as localStorage} from './accountStorage.ts';
/** Approved artwork is bundled locally and decoded once per cover revision.
 * The optional device-local override accepts the original high-resolution
 * front-panel crop, without uploading personal images to a server. */
const BUNDLED_COVER=new URL('../assets/book/cover-reference.webp',import.meta.url).href;
const KEY='seneternal.book.cover.artwork.v1';
let revision=0,custom:string|null=null;
try{const saved=localStorage.getItem(KEY);if(saved?.startsWith('data:image/'))custom=saved;}catch{/* storage may be unavailable */}
export const bookCoverRevision=()=>revision;
export const hasCustomBookCover=()=>Boolean(custom);
export const bookCoverArtworkUrl=()=>custom??BUNDLED_COVER;
export function loadCoverImage(url:string):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Could not decode cover artwork.'));image.src=url;});
}
export async function installBookCoverArtwork(file:File):Promise<boolean>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Choose a PNG, JPEG or WebP under 12 MB.');
 const objectUrl=URL.createObjectURL(file);
 try{
   const image=await loadCoverImage(objectUrl);
   const aspect=image.naturalWidth/image.naturalHeight;
   if(aspect<.55||aspect>.95)throw Error('Choose a portrait front-cover image.');
   const ratio=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.round(image.naturalWidth*ratio);canvas.height=Math.round(image.naturalHeight*ratio);
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Cover canvas unavailable.');
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   custom=canvas.toDataURL('image/webp',.96);revision++;
   try{localStorage.setItem(KEY,custom);return true;}catch{return false;}
 }finally{URL.revokeObjectURL(objectUrl);}
}
export function resetBookCoverArtwork(){
 custom=null;revision++;
 try{localStorage.removeItem(KEY);}catch{/* storage may be unavailable */}
}
