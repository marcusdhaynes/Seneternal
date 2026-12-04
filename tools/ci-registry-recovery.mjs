import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
const root=await mkdtemp(join(tmpdir(),'seneternal-registry-'));
const evidence={checks:[],requests:[]};
const sha=b=>createHash('sha512').update(b).digest('base64');
const pkg={name:'seneternal-ci-registry-fixture',version:'1.0.0',main:'index.js'};
const packageDir=join(root,'package');await mkdir(packageDir);
await writeFile(join(packageDir,'package.json'),JSON.stringify(pkg));
await writeFile(join(packageDir,'index.js'),'module.exports = "verified fixture";\n');
const archive=join(root,'fixture.tgz');
assert.equal(spawnSync('tar',['-czf',archive,'-C',root,'package']).status,0);
const bytes=await readFile(archive);
let mode='transient',attempt=0;
const server=createServer((req,res)=>{
 attempt++;evidence.requests.push({mode,path:req.url,attempt});
 if(mode==='missing'){res.writeHead(404);res.end('missing');return;}
 if(mode==='transient'&&attempt===1){res.writeHead(503);res.end('temporarily unavailable');return;}
 res.writeHead(200,{'Content-Type':'application/octet-stream'});
 res.end(mode==='corrupt'?Buffer.from('invalid archive'):bytes);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/fixture.tgz';
const dep=pkg.name,manifest={name:'ci-recovery-fixture',version:'1.0.0',dependencies:{[dep]:'1.0.0'}};
const lock={name:manifest.name,version:manifest.version,lockfileVersion:3,requires:true,packages:{'':manifest,['node_modules/'+dep]:{version:'1.0.0',resolved:url,integrity:'sha512-'+sha(bytes)}}};
const pass=s=>{evidence.checks.push(s);console.log('PASS: '+s);};
async function install(name,opts=[]){
 const cwd=join(root,name);await mkdir(cwd,{recursive:true});await writeFile(join(cwd,'package.json'),JSON.stringify(manifest));await writeFile(join(cwd,'package-lock.json'),JSON.stringify(lock));
 const before=await readFile(join(cwd,'package-lock.json'));
 const start=performance.now();
 const result=await new Promise((resolve,reject)=>{
  let output='';const child=spawn('npm',['ci','--ignore-scripts','--no-audit','--no-fund','--fetch-retries=2','--fetch-retry-mintimeout=100','--fetch-retry-maxtimeout=200','--fetch-timeout=3000','--cache',join(root,name==='warm'?'transient-cache':name+'-cache'),...opts],{cwd,env:{...process.env,npm_config_registry:'http://127.0.0.1:'+server.address().port},stdio:['ignore','pipe','pipe']});
  const timer=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('npm deadline exceeded'));},20000);
  child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('close',code=>{clearTimeout(timer);resolve({code,output,ms:performance.now()-start});});
 });
 assert.deepEqual(await readFile(join(cwd,'package-lock.json')),before,'lockfile mutated');
 return {...result,cwd};
}
try{
 attempt=0;let a=await install('transient');assert.equal(a.code,0,a.output);assert.ok(attempt>=2&&attempt<=3);assert.equal(await readFile(join(a.cwd,'node_modules',dep,'index.js'),'utf8'),'module.exports = "verified fixture";\n');pass('actual npm ci recovered from injected HTTP 503 with locked integrity');
 mode='missing';attempt=0;let b=await install('missing');assert.notEqual(b.code,0);assert.match(b.output,/E404|404 Not Found/);assert.equal(attempt,1);pass('deterministic 404 rejected without retry');
 mode='corrupt';attempt=0;let c=await install('corrupt');assert.notEqual(c.code,0);assert.match(c.output,/EINTEGRITY|integrity checksum|TAR_BAD_ARCHIVE/i);pass('corrupt dependency rejected by actual npm ci');
 mode='missing';attempt=0;let d=await install('warm',['--offline']);assert.equal(d.code,0,d.output);assert.equal(attempt,0);assert.equal(await readFile(join(d.cwd,'node_modules',dep,'index.js'),'utf8'),'module.exports = "verified fixture";\n');pass('warm content-addressed cache installs exact locked package without network');
 evidence.timings={transient:a.ms,missing:b.ms,corrupt:c.ms,warm:d.ms};
}catch(e){evidence.failure=String(e.stack||e);throw e;}
finally{server.close();await mkdir('registry-evidence',{recursive:true});await writeFile('registry-evidence/results.json',JSON.stringify(evidence,null,2));await rm(root,{recursive:true,force:true});}
