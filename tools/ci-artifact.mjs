import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {mkdir,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [mode,target]=process.argv.slice(2);
assert.ok(['pack','unpack'].includes(mode));assert.ok(['pages','dreamhost'].includes(target));
const sha=process.env.GITHUB_SHA;assert.match(sha??'',/^[a-f0-9]{40}$/);
const path='ci-artifact',archive=path+'/dist.tar',metadata=path+'/manifest.json',dist='apps/web/dist';
const started=performance.now();
const digest=async()=>createHash('sha256').update(await readFile(archive)).digest('hex');
function tar(...args){const result=spawnSync('tar',args,{stdio:'inherit'});assert.equal(result.status,0,'tar failed');}
async function validate(){
 const index=await readFile(dist+'/index.html','utf8');
 assert.match(index,/Seneternal/);
 const base=target==='pages'?'/Seneternal/':'/';
 for(const [tag,extension] of [['src','js'],['href','css']]){
  const match=index.match(new RegExp(tag+'="([^"]+\\.'+extension+')"'));
  assert.ok(match&&match[1].startsWith(base+'assets/'),target+' incorrect '+extension+' base');
  assert.ok((await stat(dist+'/assets/'+match[1].split('/').at(-1))).size>0);
 }
 if(target==='pages')assert.doesNotMatch(index,/="\/seneternal\//);
 assert.ok((await stat(dist+'/sw.js')).size>0);
}
if(mode==='pack'){
 await validate();await mkdir(path,{recursive:true});tar('-cf',archive,'-C',dist,'.');
 await writeFile(metadata,JSON.stringify({revision:sha,target,sha256:await digest()},null,2)+'\n');
}else{
 const manifest=JSON.parse(await readFile(metadata,'utf8'));
 assert.equal(manifest.revision,sha);assert.equal(manifest.target,target);assert.equal(manifest.sha256,await digest());
 await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});tar('-xf',archive,'-C',dist);await validate();
}
const elapsedMs=Number((performance.now()-started).toFixed(3));
console.log('CI_ARTIFACT_TIMING '+JSON.stringify({mode,target,revision:sha,elapsedMs,archiveBytes:(await stat(archive)).size}));
console.log('PASS: '+mode+' '+target+' '+sha);
