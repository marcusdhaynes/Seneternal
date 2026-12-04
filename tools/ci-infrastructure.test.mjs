import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,appendFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
const sha='a'.repeat(40),root=fileURLToPath(new URL('../',import.meta.url));
const run=(script,args,cwd,revision=sha)=>new Promise((resolve,reject)=>{
 const p=spawn(process.execPath,[join(root,'tools',script),...args],{cwd,env:{...process.env,GITHUB_SHA:revision},stdio:['ignore','pipe','pipe']});
 let output='';p.stdout.on('data',b=>output+=b);p.stderr.on('data',b=>output+=b);
 p.on('error',reject);p.on('close',code=>resolve({code,output}));
});
async function fixture(t,target){
 const dir=await mkdtemp(join(tmpdir(),'seneternal-ci-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const dist=join(dir,'apps/web/dist'),base=target==='pages'?'/Seneternal/':'/';
 const html='<meta name="seneternal-build" content="managed-relay-v2"><title>Seneternal</title><script src="'+base+'assets/main.js"></script><link href="'+base+'assets/main.css">';
 const files={'index.html':html,'assets/main.js':'seneternal-multiplayer retired relay','assets/main.css':'body{color:green}','sw.js':'seneternal-shell-v4-multiplayer'};
 await mkdir(join(dist,'assets'),{recursive:true});
 for(const [file,body] of Object.entries(files))await writeFile(join(dist,file),body);
 return {dir,dist,base,files};
}
for(const target of ['pages','dreamhost'])test('archive round trip, target, revision and corruption protection: '+target,async t=>{
 const {dir,dist,files}=await fixture(t,target);
 const pack=await run('ci-artifact.mjs',['pack',target],dir);assert.equal(pack.code,0,pack.output);
 const wrongRevision=await run('ci-artifact.mjs',['unpack',target],dir,'b'.repeat(40));assert.notEqual(wrongRevision.code,0);
 const wrongTarget=await run('ci-artifact.mjs',['unpack',target==='pages'?'dreamhost':'pages'],dir);assert.notEqual(wrongTarget.code,0);
 await rm(dist,{recursive:true});
 const unpack=await run('ci-artifact.mjs',['unpack',target],dir);assert.equal(unpack.code,0,unpack.output);
 for(const [file,body] of Object.entries(files))assert.equal(await readFile(join(dist,file),'utf8'),body);
 await appendFile(join(dir,'ci-artifact/dist.tar'),'tampered');
 const corrupt=await run('ci-artifact.mjs',['unpack',target],dir);assert.notEqual(corrupt.code,0);
 assert.equal(await readFile(join(dist,'index.html'),'utf8'),files['index.html'],'Corruption must be rejected before modifying output');
});
test('pack refuses missing required assets or incorrect target base',async t=>{
 const {dir,dist}=await fixture(t,'pages');
 assert.notEqual((await run('ci-artifact.mjs',['pack','dreamhost'],dir)).code,0);
 await rm(join(dist,'assets/main.js'));
 assert.notEqual((await run('ci-artifact.mjs',['pack','pages'],dir)).code,0);
});
test('live verifier retries temporary 503, rejects deterministic errors and stale assets',async t=>{
 const {dir,base,files}=await fixture(t,'pages');
 let requests=0,mode='transient';
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path===base){requests++;if(mode==='transient'&&requests===1){res.writeHead(503).end();return;}
   if(mode==='missing'){res.writeHead(404).end();return;}
   res.end(files['index.html']);return;
  }
  const file=path.slice(base.length);
  if(mode==='stale'&&file==='assets/main.js'){res.end('wrong revision');return;}
  if(Object.hasOwn(files,file)){res.end(files[file]);return;}
  res.writeHead(404).end();
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port+base;
 const pass=await run('verify-public-multiplayer.mjs',[url],dir);
 assert.equal(pass.code,0,pass.output);assert.equal(requests,2);
 mode='missing';requests=0;
 const missing=await run('verify-public-multiplayer.mjs',[url],dir);
 assert.notEqual(missing.code,0);assert.equal(requests,1,'404 must not be retried');
 mode='stale';requests=0;
 const stale=await run('verify-public-multiplayer.mjs',[url],dir);
 assert.notEqual(stale.code,0);assert.match(stale.output,/Public JavaScript differs/);
});
