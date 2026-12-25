import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkForUpdate,isNewer,applyUpdate,dismissVersion,isDismissed} from '../../../apps/web/src/updates/updateCheck.ts';

test('native update offers require a compatible stable release and compare the actual installed version',async()=>{
 const prev={window:globalThis.window,fetch:globalThis.fetch,navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator'),localStorage:globalThis.localStorage};
 const origin='https://github.com/marcusdhaynes/Seneternal/releases/download/';
 const assets=(tag,...names)=>names.map(name=>({name,browser_download_url:origin+tag+'/'+name}));
 let release={tag_name:'v0.1.1682',assets:assets('v0.1.1682','Seneternal-Android.apk','Seneternal-Android.apk.sha256')};
 let runtime='0.1.0',opens=[],releases=[],requests=[];
 function platform(ua){Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:ua}});}
 try{
  globalThis.fetch=async url=>{requests.push(url);return {ok:true,json:async()=>url.includes('per_page=20')?releases:release}};
  globalThis.window={__TAURI_INTERNALS__:{invoke:async cmd=>{assert.equal(cmd,'plugin:app|version');return runtime}},open:(...args)=>opens.push(args)};
  platform('Mozilla/5.0 Windows NT 10.0');
  assert.equal(await checkForUpdate(),null,'desktop cannot offer Android APK');
  assert.equal(requests.length,2);
  releases=[
    {tag_name:'v0.1.51',assets:assets('v0.1.51','Seneternal-windows-x64-setup.exe')},
    {tag_name:'v0.1.52',assets:assets('v0.1.52','Seneternal-windows-unsigned.exe')},
    {tag_name:'v0.1.50',assets:assets('v0.1.50','Seneternal-windows-x64-setup.exe')},
    {tag_name:'v0.1.53',prerelease:true,assets:assets('v0.1.53','Seneternal-windows-x64-setup.exe')}
  ];
  assert.equal((await checkForUpdate()).version,'0.1.51','highest compatible stable older release remains available');
  runtime='0.1.51';assert.equal(await checkForUpdate(),null,'already installed fallback release');
  releases=[];requests=[];
  platform('Mozilla/5.0 Linux Android 14');
  runtime='0.1.1682';assert.equal(await checkForUpdate(),null,'already installed APK');assert.equal(requests.length,1,'compatible latest uses only one request');
  runtime='0.1.1681';const info=await checkForUpdate();assert.equal(info.version,'0.1.1682');applyUpdate(info);assert.deepEqual(opens,[[origin+'v0.1.1682/Seneternal-Android.apk','_blank','noopener']]);
  release={tag_name:'v0.1.1683',assets:assets('v0.1.1683','Seneternal-Android-unsigned.apk')};assert.equal(await checkForUpdate(),null);
  release={tag_name:'v0.1.1683',assets:[]};assert.equal(await checkForUpdate(),null);
  release={tag_name:'v0.1.1683',prerelease:true,assets:assets('v0.1.1683','Seneternal-Android.apk')};assert.equal(await checkForUpdate(),null);
  assert.equal(isNewer('v0.1.1683-preview','0.1.0'),false);
  assert.equal(isNewer('windows-factory-v0.1.0-759329a','0.1.0'),false);
  release={tag_name:'v0.1.1683',assets:assets('v0.1.1683','Seneternal-Android.apk','Seneternal-windows-x64-setup.exe')};
  platform('Mozilla/5.0 Windows NT 10.0');assert.match((await checkForUpdate()).downloadUrl,/setup.exe$/);
  globalThis.window={};assert.equal(await checkForUpdate(),null,'web update banners remain disabled');
  const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  dismissVersion('0.1.1683');assert.ok(isDismissed('0.1.1683'));assert.ok(!isDismissed('0.1.1684'));
 }finally{
  if(prev.navigator)Object.defineProperty(globalThis,'navigator',prev.navigator);
  globalThis.fetch=prev.fetch;
  for(const key of ['window','localStorage']){if(prev[key]===undefined)delete globalThis[key];else globalThis[key]=prev[key];}
 }
});
