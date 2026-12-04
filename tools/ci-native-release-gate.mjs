import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
export function requireDraft({tag,revision,version,release,tagSha}){
 assert.match(tag,/^v[0-9]+\.[0-9]+\.[0-9]+$/,'Invalid release tag');
 assert.match(revision,/^[a-f0-9]{40}$/,'Invalid qualified revision');
 assert.equal(tag,'v'+version,'Tag differs from native package version');
 assert.equal(release.tag_name,tag,'Wrong release tag');
 assert.equal(release.draft,true,'Release must remain a draft');
 assert.ok(Array.isArray(release.assets)&&release.assets.length===0,'Draft must have no existing assets; never overwrite assets');
 assert.equal(tagSha,revision,'Tag must resolve to the exact qualified revision');
}
export function resolveTag(ref,lookup){
 let obj=ref.object;
 for(let i=0;i<8;i++){
  assert.match(obj?.sha||'',/^[a-f0-9]{40}$/);
  if(obj.type==='commit')return obj.sha;
  assert.equal(obj.type,'tag','Tag must resolve to a commit');
  obj=lookup(obj.sha).object;
 }
 throw Error('Tag chain exceeded depth limit');
}
function gh(args){const r=spawnSync('gh',args,{encoding:'utf8',maxBuffer:8*1024*1024});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
function tar(args){const r=spawnSync('tar',args,{encoding:'utf8',maxBuffer:16*1024*1024});assert.equal(r.status,0,r.stderr);return r.stdout;}
const sha=async file=>{const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex');};
async function main(){
 const tag=process.env.RELEASE_TAG,revision=process.env.GITHUB_SHA,repo=process.env.GITHUB_REPOSITORY;
 assert.match(tag||'',/^v[0-9]+\.[0-9]+\.[0-9]+$/);
 assert.match(repo||'',/^[\w.-]+\/[\w.-]+$/);
 const version=JSON.parse(await readFile('apps/web/src-tauri/tauri.conf.json','utf8')).version;
 const inspect=()=>{
  const release=gh(['api','repos/'+repo+'/releases/tags/'+tag]);
  const tagSha=resolveTag(gh(['api','repos/'+repo+'/git/ref/tags/'+tag]),s=>gh(['api','repos/'+repo+'/git/tags/'+s]));
  requireDraft({tag,revision,version,release,tagSha});
 };
 inspect();
 const formats={'windows-latest':['./msi/Seneternal_'+version+'_x64_en-US.msi','./nsis/Seneternal_'+version+'_x64-setup.exe'],'macos-latest':['./dmg/Seneternal_'+version+'_aarch64.dmg'],'ubuntu-22.04':['./deb/Seneternal_'+version+'_amd64.deb','./rpm/Seneternal-'+version+'-1.x86_64.rpm','./appimage/Seneternal_'+version+'_amd64.AppImage']};
 const lock=await sha('apps/web/src-tauri/Cargo.lock'),entries=[];
 await mkdir('draft-assets',{recursive:true});
 for(const [platform,expected] of Object.entries(formats)){
  const root=join('release-fixtures','native-qualification-'+platform+'-'+revision),archive=join(root,'native-package.tar.gz');
  const manifest=(await readFile(join(root,'native-package.sha256'),'utf8')).trim().match(/^([a-f0-9]{64})\s+native-package\.tar\.gz$/);
  assert.ok(manifest);assert.equal(await sha(archive),manifest[1]);
  assert.equal(await sha(join(root,'apps/web/src-tauri/Cargo.lock')),lock);
  const names=tar(['-tzf',archive]).split('\n');
  for(const entry of expected)assert.equal(names.filter(n=>n===entry).length,1,'Missing/duplicate installer '+entry);
  await mkdir(join(root,'extract'),{recursive:true});
  tar(['-xzf',archive,'-C',join(root,'extract'),...expected]);
  for(const entry of expected){
   const file=join(root,'extract',entry.slice(2));const name=entry.split('/').at(-1);
   assert.ok((await stat(file)).isFile());const bytes=await readFile(file);assert.ok(bytes.length);
   await writeFile(join('draft-assets',name),bytes,{flag:'wx'});
   entries.push({name,platform,bytes:bytes.length,sha256:await sha(file)});
  }
 }
 assert.equal(entries.length,6);
 await writeFile('draft-assets/SHA256SUMS',entries.map(e=>e.sha256+'  '+e.name).join('\n')+'\n',{flag:'wx'});
 await writeFile('draft-assets/qualification.json',JSON.stringify({revision,tag,version,entries,signing:'NOT VERIFIED; draft only'},null,2),{flag:'wx'});
 inspect();
 console.log('PASS: exact draft tag, all six revision-bound native installers and checksums verified; no publication authorized');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
