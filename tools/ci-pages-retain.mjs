import assert from 'node:assert/strict';
import {readFile,writeFile,readdir,lstat,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Retain all verified generations up to a bounded 768 MiB asset budget.
// Reserve room below the Pages 1 GB site limit for the current shell and
// non-hashed static files. Individual HTTP responses keep the old cap.
const manifestName='ci-retained-assets.json',maxBytes=768*1024*1024,maxResponseBytes=512*1024*1024,maxSiteBytes=900*1024*1024,maxEntries=5000;
const allowed=/^[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(?:js(?:\.map)?|css(?:\.map)?|wasm|svg|png|webp|jpg|jpeg|gif|avif|woff2?|ttf|ico|json|bin|mp3|ogg|mp4)$/;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function validate(m){
 assert.equal(m?.schema,1);assert.ok(Array.isArray(m.assets)&&m.assets.length<=maxEntries);
 const names=new Set();let size=0;
 for(const e of m.assets){assert.ok(typeof e.name==='string'&&allowed.test(e.name)&&!e.name.includes('..'),'Unsafe asset path');assert.ok(!names.has(e.name),'Duplicate asset');names.add(e.name);assert.match(e.sha256,/^[a-f0-9]{64}$/);assert.ok(Number.isSafeInteger(e.bytes)&&e.bytes>0);size+=e.bytes;}
 assert.ok(size<=maxBytes,`Retention safety capacity exceeded (${size} / ${maxBytes} bytes); preserve existing publication and review retention`);
 return m;
}
async function fetchBytes(url,{missing=false}={}){
 for(let i=0;i<4;i++){
  try{
   const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
   if(r.status===404&&missing)return null;
   if(!r.ok){if(r.status===429||r.status>=500)throw Error('Transient HTTP '+r.status);throw Object.assign(Error('Non-retryable HTTP '+r.status+' '+url),{permanent:true});}
   assert.ok(Number(r.headers.get('content-length')||0)<=maxResponseBytes,'Response exceeds capacity');
   const bytes=Buffer.from(await r.arrayBuffer());assert.ok(bytes.length<=maxResponseBytes);return bytes;
  }catch(e){if(e.permanent||e.code==='ERR_ASSERTION'||i===3)throw e;await new Promise(r=>setTimeout(r,250*2**i));}
 }
}
async function inventory(dir){
 const root=join(dir,'assets'),entries=[];
 for(const name of (await readdir(root)).sort()){
  if(!allowed.test(name)||name.includes('..'))continue;
  const file=join(root,name),st=await lstat(file);assert.ok(st.isFile()&&!st.isSymbolicLink(),'Unsafe asset type '+name);
  const bytes=await readFile(file);entries.push({name,sha256:hash(bytes),bytes:bytes.length});
 }
 assert.ok(entries.length>0,'No hashed assets');return validate({schema:1,assets:entries});
}
export async function probe(base){const raw=await fetchBytes(new URL(manifestName,base),{missing:true});return raw===null?null:validate(JSON.parse(raw));}
export async function merge(dist,base,prior,bootstrap=[]){
 const current=await inventory(dist),protectedFiles=await Promise.all(['index.html','sw.js'].map(async f=>[f,hash(await readFile(join(dist,f)))]));
 const entries=new Map(current.assets.map(e=>[e.name,e])),retained=[];
 async function add(e,get){
  const found=entries.get(e.name);
  if(found){assert.deepEqual(found,e,'Hash-named asset collision '+e.name);return;}
  const bytes=await get();assert.equal(bytes.length,e.bytes,'Retained size mismatch '+e.name);assert.equal(hash(bytes),e.sha256,'Retained digest mismatch '+e.name);
  await writeFile(join(dist,'assets',e.name),bytes,{flag:'wx'});
  entries.set(e.name,e);retained.push(e);
 }
 if(prior!==null){
  const previous=validate(prior).assets;
  const union=new Map(entries);
  for(const e of previous){const found=union.get(e.name);if(found)assert.deepEqual(found,e,'Hash-named asset collision '+e.name);else union.set(e.name,e);}
  // Fail before expensive network transfers if retaining every old file
  // would exceed the site budget. No historical files are silently pruned.
  validate({schema:1,assets:[...union.values()]});
  for(const e of previous)await add(e,()=>fetchBytes(new URL('assets/'+e.name,base)));
 }else{
  assert.equal(bootstrap.length,2,'Bootstrap requires verified current and former-live archives');
  // On a missing manifest, require actual live shell and entry match the known
  // current archive before accepting the bootstrap. Never overwrite current.
  const shell=await readFile(join(bootstrap[0],'index.html'));
  const entry=String(shell).match(/(?:src|href)="[^"]*\/assets\/([^"]+\.js)"/)?.[1];
  assert.ok(entry&&allowed.test(entry),'Invalid bootstrap entry');
  for(const name of ['index.html','sw.js','assets/'+entry]){
   const expected=await readFile(join(bootstrap[0],name)),actual=await fetchBytes(new URL(name==='index.html'?'':name,base));
   assert.equal(hash(actual),hash(expected),'Live bootstrap revision mismatch '+name);
  }
  for(const dir of bootstrap)for(const e of (await inventory(dir)).assets)await add(e,()=>readFile(join(dir,'assets',e.name)));
 }
 const result=validate({schema:1,assets:[...entries.values()].sort((a,b)=>a.name.localeCompare(b.name))});
 for(const [f,digest] of protectedFiles)assert.equal(hash(await readFile(join(dist,f))),digest,'Current shell changed');
 const manifest=JSON.stringify(result)+'\n';
 const siteBytes=async dir=>{let total=0;for(const name of await readdir(dir)){const file=join(dir,name),st=await lstat(file);assert.ok(!st.isSymbolicLink(),'Unsafe publication symlink '+file);if(st.isDirectory())total+=await siteBytes(file);else{assert.ok(st.isFile(),'Unsafe publication file '+file);total+=st.size;}}return total;};
 const total=await siteBytes(dist)+Buffer.byteLength(manifest);
 assert.ok(total<=maxSiteBytes,`Publication size ${total} exceeds bounded site budget ${maxSiteBytes}`);
 await writeFile(join(dist,manifestName),manifest,{flag:'wx'});
 console.log('PASS: exact current shell preserved; '+retained.length+' prior hashed assets retained; '+result.assets.length+' verified manifest entries');
 return retained;
}
export async function verify(dist,base,retained){
 assert.equal(hash(await fetchBytes(new URL(manifestName,base))),hash(await readFile(join(dist,manifestName))),'Published retention manifest mismatch');
 for(let i=0;i<retained.length;i+=4)await Promise.all(retained.slice(i,i+4).map(async e=>{const bytes=await fetchBytes(new URL('assets/'+e.name,base));assert.equal(hash(bytes),e.sha256,'Published old asset mismatch '+e.name);}));
 console.log('PASS: actual publication manifest and '+retained.length+' retained asset digests match');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [mode,base='https://marcusdhaynes.github.io/Seneternal/']=process.argv.slice(2);
 const dist='apps/web/dist';
 if(mode==='probe'){
  const prior=await probe(base);await writeFile('.ci-pages-prior.json',JSON.stringify(prior));
  if(process.env.GITHUB_OUTPUT)await writeFile(process.env.GITHUB_OUTPUT,'bootstrap='+(prior===null)+'\n',{flag:'a'});
 }else if(mode==='merge'){
  const prior=JSON.parse(await readFile('.ci-pages-prior.json','utf8'));
  const retained=await merge(dist,base,prior,prior===null?['retention-fixtures/current','retention-fixtures/former']:[]);
  await writeFile('.ci-pages-retained.json',JSON.stringify(retained));
 }else if(mode==='verify')await verify(dist,base,JSON.parse(await readFile('.ci-pages-retained.json','utf8')));
 else throw Error('Unknown retention command');
}
