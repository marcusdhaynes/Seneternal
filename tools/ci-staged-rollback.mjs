import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,cp,symlink,rename,readlink,rm,readdir,lstat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {spawnSync} from 'node:child_process';
const [prior,current]=process.argv.slice(2).map(x=>resolve(x));
const root=await mkdtemp(join(tmpdir(),'seneternal-rollback-'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const evidence={checks:[],timings:[],scope:'isolated filesystem staging, not production hosting'};
const pass=s=>{evidence.checks.push(s);console.log('PASS: '+s);};
const treeHash=async dir=>{
 const files=[];
 async function walk(path,prefix=''){
  for(const name of (await readdir(path)).sort()){
   const file=join(path,name),rel=prefix+name,s=await lstat(file);
   assert.ok(s.isDirectory()||s.isFile(),'unexpected special file '+rel);
   if(s.isDirectory())await walk(file,rel+'/');
   else files.push([rel,digest(await readFile(file))]);
  }
 }
 await walk(dir);return digest(JSON.stringify(files));
};
const stage=async (source,revision,corrupt=false)=>{
 const dest=join(root,revision);
 await mkdir(dest);
 const t=performance.now();
 await cp(source,dest,{recursive:true});
 if(corrupt)await writeFile(join(dest,'index.html'),'INTENTIONAL CORRUPTION');
 assert.equal(await treeHash(dest),await treeHash(source),'staged tree checksum mismatch');
 evidence.timings.push({step:'stage+full-hash',revision,ms:Number((performance.now()-t).toFixed(3))});
 return dest;
};
const switchTo=async revision=>{
 const t=performance.now();
 const tmp=join(root,'next');
 await symlink(revision,tmp,'dir');await rename(tmp,join(root,'live'));
 evidence.timings.push({step:'atomic-link-switch',revision,ms:Number((performance.now()-t).toFixed(3))});
};
const liveHash=()=>treeHash(join(root,'live'));
try{
 const a=await treeHash(prior),b=await treeHash(current);
 evidence.priorTree=a;evidence.currentTree=b;evidence.distinctTree=a!==b;
 await stage(prior,'checkpoint');await switchTo('checkpoint');assert.equal(await liveHash(),a);
 pass('checkpoint tree installed and live pointer verified');
 // Interrupted transfer: copy a single file, terminate before the atomic promotion.
 await mkdir(join(root,'interrupted'));await cp(join(current,'index.html'),join(root,'interrupted','index.html'));
 assert.notEqual(await treeHash(join(root,'interrupted')),b);
 assert.equal(await liveHash(),a);assert.equal(await readlink(join(root,'live')),'checkpoint');
 pass('interrupted staging leaves original complete live tree untouched');
 await assert.rejects(stage(current,'corrupt',true),/staged tree checksum mismatch/);
 assert.equal(await liveHash(),a);
 pass('corrupted candidate rejected before publication; live tree unchanged');
 await stage(current,'candidate');await switchTo('candidate');assert.equal(await liveHash(),b);
 assert.equal(await readlink(join(root,'live')),'candidate');
 pass('verified candidate atomically promoted in isolated filesystem');
 await switchTo('checkpoint');assert.equal(await liveHash(),a);
 assert.equal(await readlink(join(root,'live')),'checkpoint');
 pass('rollback restores original checkpoint tree byte-for-byte');
 assert.equal(await treeHash(prior),a);assert.equal(await treeHash(current),b);
 pass('both original artifact trees remain untouched');
 if(!evidence.distinctTree)console.log('LIMITATION: artifact file trees identical; revision pointer and corruption recovery only');
}catch(error){evidence.failure=String(error.stack||error);throw error;}
finally{await mkdir('rollback-evidence',{recursive:true});await writeFile('rollback-evidence/results.json',JSON.stringify(evidence,null,2));await rm(root,{recursive:true,force:true});}
