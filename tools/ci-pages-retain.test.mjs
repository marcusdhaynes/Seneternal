import assert from 'node:assert/strict';
import {readFile,writeFile,cp,mkdir,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {probe,merge,verify} from './ci-pages-retain.mjs';
const current='retention-fixtures/current',former='retention-fixtures/former',candidate='retention-fixtures/candidate',next='retention-fixtures/next',old='index-C-dGDyYE.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
let active=resolve(current),corrupt=false;
const server=createServer(async(req,res)=>{try{const rel=new URL(req.url,'http://localhost').pathname.replace(/^\/Seneternal\//,'')||'index.html';const path=resolve(active,rel);assert.ok(path.startsWith(active+'/'));const bytes=await readFile(path);res.end(corrupt&&rel==='assets/'+old?Buffer.from('corrupt'):bytes);}catch(e){res.statusCode=e.code==='ENOENT'?404:500;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/Seneternal/';
try{
 await cp(current,candidate,{recursive:true});assert.equal(await probe(base),null);
 const retained=await merge(candidate,base,null,[current,former]);assert.ok(retained.some(e=>e.name===old));assert.equal(sha(await readFile(join(candidate,'assets',old))),'bc96b1ed7055d44c125d6cbbcda0813e4a22e193f4c42fbd778a80173772f2f2');
 active=resolve(candidate);await verify(candidate,base,retained);
 const manifest=await probe(base);assert.ok(manifest.assets.some(e=>e.name===old));
 await cp(current,next,{recursive:true});const carried=await merge(next,base,manifest);assert.ok(carried.some(e=>e.name===old));
 active=resolve(next);await verify(next,base,carried);console.log('PASS: second publication carried previously retained old asset from exact prior public manifest');
 await cp(current,'retention-fixtures/corrupt',{recursive:true});corrupt=true;
 await assert.rejects(()=>merge('retention-fixtures/corrupt',base,manifest),/Retained size mismatch|Retained digest mismatch/);corrupt=false;
 await cp(current,'retention-fixtures/collision',{recursive:true});
 await writeFile(join('retention-fixtures/collision','assets',old),'collision');
 await assert.rejects(()=>merge('retention-fixtures/collision',base,manifest),/collision/);
 await assert.rejects(()=>merge('retention-fixtures/collision',base,{schema:1,assets:[{name:'../evil-12345678.js',sha256:'a'.repeat(64),bytes:1}]}),/Unsafe asset path/);
 console.log('PASS: corrupted prior bytes, conflicting hash names and unsafe manifest rejected; no publication');
 await mkdir('retention-evidence',{recursive:true});await writeFile('retention-evidence/results.json',JSON.stringify({retained,carried,oldSha:sha(await readFile(join(next,'assets',old))),negativeTests:3},null,2));
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
