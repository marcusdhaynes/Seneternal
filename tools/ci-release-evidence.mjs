import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CURRENT_VERSION,checkForUpdate,applyUpdate,dismissVersion,isDismissed} from '../apps/web/src/updates/updateCheck.ts';
const revision='c842b585335bf3315c90a40781370f77d70a85c9';
const platforms={
 windows:['./msi/Seneternal_0.1.0_x64_en-US.msi','./nsis/Seneternal_0.1.0_x64-setup.exe'],
 macos:['./dmg/Seneternal_0.1.0_aarch64.dmg'],
 linux:['./deb/Seneternal_0.1.0_amd64.deb','./rpm/Seneternal-0.1.0-1.x86_64.rpm','./appimage/Seneternal_0.1.0_amd64.AppImage']
};
const sha=async file=>{const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex');};
function tar(args){const p=spawnSync('tar',args,{encoding:'utf8',maxBuffer:16*1024*1024});assert.equal(p.status,0,p.stderr);return p.stdout;}
await mkdir('release-evidence',{recursive:true});
const entries=[];
for(const [platform,expected] of Object.entries(platforms)){
 const root='release-fixtures/'+platform,archive=root+'/native-package.tar.gz';
 const digest=(await readFile(root+'/native-package.sha256','utf8')).trim().match(/^([a-f0-9]{64})\s+native-package\.tar\.gz$/);
 assert.ok(digest);assert.equal(await sha(archive),digest[1]);
 assert.equal(await sha(root+'/apps/web/src-tauri/Cargo.lock'),'fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725');
 const names=tar(['-tzf',archive]).split('\n');
 for(const entry of expected)assert.equal(names.filter(n=>n===entry).length,1,'missing/duplicate '+entry);
 await mkdir(root+'/extract',{recursive:true});
 tar(['-xzf',archive,'-C',root+'/extract',...expected]);
 for(const entry of expected){
  const file=root+'/extract/'+entry.slice(2),size=(await stat(file)).size;
  assert.ok(size>0);entries.push({platform,name:entry.split('/').at(-1),size,sha256:await sha(file),archiveSha256:digest[1]});
 }
 console.log('PASS: exact '+platform+' archive, lock and expected package files');
}
assert.equal(entries.length,6);
assert.equal(new Set(entries.map(e=>e.name)).size,6);
await writeFile('release-evidence/installer-manifest.json',JSON.stringify({revision,sourceRun:47261464478,version:CURRENT_VERSION,assets:entries,publication:'none',signing:'not verified'},null,2));
console.log('PASS: six actual installer SHA256 values recorded; no release publication');
const next='v0.1.1',release='https://github.com/marcusdhaynes/Seneternal/releases/tag/'+next;
const asset=(name)=>({name,browser_download_url:release.replace('/tag/','/download/')+'/'+name});
const fixture={tag_name:next,body:'CI fixture only',html_url:release,assets:entries.map(e=>asset(e.name))};
const originalFetch=globalThis.fetch;
const originalNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
const originalWindow=globalThis.window;
const outcomes=[];
try{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Windows NT 10.0'}});
 const opens=[];globalThis.window={__TAURI_INTERNALS__:{invoke:async()=>CURRENT_VERSION},open:(...args)=>opens.push(args)};
 globalThis.fetch=async()=>({ok:false,status:404});
 assert.equal(await checkForUpdate(),null);outcomes.push('no release: null');
 globalThis.fetch=async()=>({ok:true,json:async()=>({...fixture,tag_name:'v'+CURRENT_VERSION})});
 assert.equal(await checkForUpdate(),null);outcomes.push('current version: null');
 globalThis.fetch=async()=>({ok:true,json:async()=>fixture});
 const found=await checkForUpdate();assert.equal(found.version,'0.1.1');assert.equal(found.downloadUrl,fixture.assets[0].browser_download_url);
 applyUpdate(found);assert.deepEqual(opens,[[fixture.assets[0].browser_download_url,'_blank','noopener']]);
 outcomes.push('newer release: opens compatible native installer');
 const values=new Map();globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 dismissVersion('0.1.1');assert.ok(isDismissed('0.1.1'));assert.equal(isDismissed('0.1.2'),false);
 outcomes.push('version-specific dismissal');
 globalThis.fetch=async()=>({ok:true,json:async()=>({...fixture,assets:[]})});
 assert.equal(await checkForUpdate(),null);outcomes.push('no compatible assets: no offer');
 await writeFile('release-evidence/update-fixture-results.json',JSON.stringify({outcomes,limitation:'Platform-compatible fixture selection, not public release evidence. No signing or installation asserted.'},null,2));
 console.log('PASS: actual existing update checker exercised against isolated release fixtures');
 console.log('LIMITATION: no public release or verified signing');
}finally{globalThis.fetch=originalFetch;if(originalNavigator)Object.defineProperty(globalThis,'navigator',originalNavigator);if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;delete globalThis.localStorage;}
