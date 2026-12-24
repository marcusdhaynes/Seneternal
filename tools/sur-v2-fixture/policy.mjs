import { createHash, sign, verify } from 'node:crypto';
export const scope = Object.freeze({
 appId:'seneternal', channel:'stable', keyId:'seneternal-sur-2026-1',
 manifestUrl:'https://marcusdhaynes.github.io/Seneternal/sur-v2/stable.json',
 blobBaseUrl:'https://marcusdhaynes.github.io/Seneternal/sur-v2/objects/',
 packageId:'app.seneternal.tabletop', origin:'http://tauri.localhost'
});
export const paths = Object.freeze({'pwa-192.png':192,'pwa-512.png':512});
export const sha=x=>createHash('sha256').update(x).digest('hex');
const canonical=x=>x===null||typeof x==='boolean'||typeof x==='string'||Number.isSafeInteger(x)?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{' + Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':(()=>{throw Error('canonical')})();
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===keys.split(' ').sort().join('|');
const MAX=2*1024*1024;
function validPng(b, size) {
 assert(Buffer.isBuffer(b)&&b.length>=33&&b.length<=MAX&&b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&b.readUInt32BE(8)===13&&b.toString('ascii',12,16)==='IHDR'&&b.readUInt32BE(16)===size&&b.readUInt32BE(20)===size,'PNG dimensions/header');
 // This verifies exact declared raster header and caps bytes; full native decoding remains a mandatory gate.
}
export function makeFixture({key,build,objects}) {
 const files=Object.entries(objects).sort(([a],[b])=>a.localeCompare(b)).map(([path,b])=>{
 assert(Object.hasOwn(paths,path),'raster only');validPng(b,paths[path]);return {path,sha256:sha(b),sizeBytes:b.length};
 });
 const m={schemaVersion:2,appId:scope.appId,channel:scope.channel,keyId:scope.keyId,blobBaseUrl:scope.blobBaseUrl,buildNumber:build,files,totalSizeBytes:files.reduce((n,f)=>n+f.sizeBytes,0)};
 return {...m,signature:sign('sha256',Buffer.from(canonical(m)),key).toString('base64')};
}
export function acceptManifest(m,pin,currentBuild) {
 assert(exact(m,'schemaVersion appId channel keyId blobBaseUrl buildNumber files totalSizeBytes signature'),'manifest shape');
 const {signature,...unsigned}=m;
 assert(typeof signature==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(signature)&&verify('sha256',Buffer.from(canonical(unsigned)),pin,Buffer.from(signature,'base64')),'signature');
 assert(m.schemaVersion===2&&m.appId===scope.appId&&m.channel===scope.channel&&m.keyId===scope.keyId&&m.blobBaseUrl===scope.blobBaseUrl,'scope');
 assert(Number.isSafeInteger(m.buildNumber)&&m.buildNumber>currentBuild,'monotonic');
 assert(Array.isArray(m.files)&&m.files.length===2&&new Set(m.files.map(f=>f.path)).size===2,'complete overlay');
 let total=0;for(const f of m.files){
 assert(exact(f,'path sha256 sizeBytes')&&Object.hasOwn(paths,f.path)&&/^[a-f0-9]{64}$/.test(f.sha256)&&Number.isSafeInteger(f.sizeBytes)&&f.sizeBytes>0&&f.sizeBytes<=MAX,'object shape');
 total+=f.sizeBytes;
 }
 assert(total===m.totalSizeBytes&&total<=MAX,'limit');
 return unsigned;
}
export function acceptObject(f,b){assert(b.length===f.sizeBytes&&sha(b)===f.sha256,'object integrity');validPng(b,paths[f.path]);return b;}
export const THROTTLE=6*60*60*1000;
export function permitCheck({foreground,roomActive,voiceActive,now,lastAttempt,online}) {
 return foreground===true&&roomActive===false&&voiceActive===false&&online===true&&Number.isSafeInteger(now)&&Number.isSafeInteger(lastAttempt)&&now-lastAttempt>=THROTTLE;
}
export function permitCommit({foreground,roomActive,voiceActive,generation,currentGeneration}) {
 return foreground===true&&roomActive===false&&voiceActive===false&&generation===currentGeneration;
}
