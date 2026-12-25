// Actual UpdateBanner React component rendered by Vite, using a synthetic
// native bridge and entirely isolated release API responses. No real accounts.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFile,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const {chromium}=await import(process.env.SENETERNAL_PLAYWRIGHT||'playwright');
const cwd='apps/web',port=Number(process.env.SENETERNAL_BANNER_TEST_PORT||5297),url='http://127.0.0.1:'+port;
const filename='update-banner-smoke-'+randomUUID()+'.html';
await writeFile(cwd+'/'+filename,`<!doctype html><html><body><div id="root"></div><script type="module">
import React from 'react';import {createRoot} from 'react-dom/client';import {UpdateBanner} from './src/updates/UpdateBanner.tsx';
createRoot(document.querySelector('#root')).render(React.createElement(UpdateBanner));
</script></body></html>`,{flag:'wx'});
const server=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd,stdio:'inherit'});
let browser;
try{
 let ready=false;
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,250));}
 assert.ok(ready,'Vite startup');
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 const release=(tag,...names)=>({tag_name:tag,assets:names.map(name=>({name,browser_download_url:'https://github.com/marcusdhaynes/Seneternal/releases/download/'+tag+'/'+name}))});
 let latest=release('v0.1.1682','Seneternal-Android.apk'),older=[];
 for(const platform of ['Windows NT 10.0','Linux Android 14']){
 const ctx=await browser.newContext({userAgent:'Mozilla/5.0 '+platform});const page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.testVersion='0.1.1681';window.__TAURI_INTERNALS__={invoke:async()=>window.testVersion};});
 await page.route('https://api.github.com/repos/marcusdhaynes/Seneternal/releases**',r=>r.fulfill({json:r.request().url().includes('per_page=20')?older:latest,headers:{'access-control-allow-origin':'*'}}));
 await page.goto(url+'/'+filename);
 const ribbon=page.getByRole('button',{name:/Update available/});
 const refresh=async()=>{await page.waitForTimeout(1600);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));};
 if(platform.includes('Windows')){
   await page.waitForTimeout(1200);assert.equal(await ribbon.count(),0);
   // A compatible release that is older than Android's latest still appears.
   older=[release('v0.1.1681','Seneternal-windows-x64-setup.exe'),release('v0.1.1683','Seneternal-windows-unsigned.exe')];
   await page.evaluate(()=>window.testVersion='0.1.1680');await refresh();
   await ribbon.waitFor({state:'visible'});assert.match(await ribbon.innerText(),/v0.1.1681/);
   await page.evaluate(()=>window.testVersion='0.1.1681');await refresh();await ribbon.waitFor({state:'hidden'});older=[];
 } else {
   await ribbon.waitFor({state:'visible'});await page.getByRole('button',{name:'Dismiss this update'}).click();await ribbon.waitFor({state:'hidden'});await page.reload();await page.waitForTimeout(500);assert.equal(await ribbon.count(),0);
   latest=release('v0.1.1683','Seneternal-Android.apk');await refresh();await ribbon.waitFor({state:'visible'});
   await page.evaluate(()=>window.testVersion='0.1.1683');await refresh();await ribbon.waitFor({state:'hidden'});
 }
 assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS: Chromium UpdateBanner desktop Android-only suppression, older compatible fallback, dismissal survives reload, later valid release shown, installed version clears ribbon');
}finally{await browser?.close();server.kill();await rm(cwd+'/'+filename,{force:true});}
