import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const target=process.env.TARGET;
assert.ok(['pages','dreamhost'].includes(target));
const prefix=target==='pages'?'/Seneternal/':'/';
const prior=resolve('cache-fixtures/prior'),current=resolve('cache-fixtures/current');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const inspect=async root=>{
 const html=await readFile(resolve(root,'index.html'),'utf8');
 const js=html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
 const css=html.match(/<link[^>]+href="([^"]+\.css)"/)?.[1];
 assert.ok(js?.startsWith(prefix+'assets/')&&css?.startsWith(prefix+'assets/'));
 return {js,css,htmlSha:sha(Buffer.from(html)),jsSha:sha(await readFile(resolve(root,js.slice(prefix.length)))),cssSha:sha(await readFile(resolve(root,css.slice(prefix.length)))),workerSha:sha(await readFile(resolve(root,'sw.js')))};
};
const old=await inspect(prior),fresh=await inspect(current);
const evidence={target,prior:old,current:fresh,checks:[],errors:[],distinctEntry:old.js!==fresh.js,distinctWorker:old.workerSha!==fresh.workerSha};
let active=prior,networkAvailable=true;
const offlineOriginRequests=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 try{
  if(!networkAvailable){offlineOriginRequests.push(req.url);req.socket.destroy();return;}
  const pathname=new URL(req.url,'http://localhost').pathname;
  res.setHeader('Cache-Control','no-store');
  if(pathname==='/__ci_seed'||pathname===prefix+'__ci_probe'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>CI seed</title>');return;}
  if(!pathname.startsWith(prefix)){res.statusCode=404;res.end();return;}
  const file=decodeURIComponent(pathname.slice(prefix.length))||'index.html';
  if(file==='assets/ci-missing-module.js'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Not JavaScript</title>');return;}
  const rootFile=resolve(active,file);
  if(!rootFile.startsWith(active+sep)){res.statusCode=403;res.end();return;}
  let bytes;
  try{bytes=await readFile(rootFile);}catch(error){
   if(active!==current||!file.startsWith('assets/')||error.code!=='ENOENT')throw error;
   // Exercise the intended retained-hashed-assets policy in staging only.
   bytes=await readFile(resolve(prior,file));
  }
  res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(bytes);
 }catch(error){res.statusCode=error.code==='ENOENT'?404:500;res.end('Unavailable');}
});
await mkdir('cache-evidence',{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
let browser,context,page,oldTab,probe;
const observed=[];
const pass=msg=>{evidence.checks.push(msg);console.log('PASS: '+msg);};
const ready=async p=>{await p.waitForFunction(()=>document.querySelector('#root')?.children.length>0,null,{timeout:90000,polling:250});};
const control=async p=>{await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000,polling:250});};
const verifyDocument=async(p,response,entry,phase)=>{
 assert.ok(response&&response.ok(),phase+' navigation response unavailable');
 assert.equal(sha(await response.body()),entry.htmlSha,phase+' exact HTML response mismatch');
 const snapshot=await p.evaluate(()=>({url:location.href,root:document.querySelector('#root')?.children.length||0,scripts:Array.from(document.scripts).filter(s=>s.type==='module').map(s=>s.getAttribute('src')),styles:Array.from(document.querySelectorAll('link[rel=stylesheet]')).map(s=>s.getAttribute('href')),controller:navigator.serviceWorker.controller?.scriptURL}));
 evidence[phase]=snapshot;
 assert.ok(snapshot.root>0&&snapshot.scripts.includes(entry.js)&&snapshot.styles.includes(entry.css)&&snapshot.controller,phase+' document mismatch: '+JSON.stringify(snapshot));
};
const cached=async (p,path)=>p.evaluate(async url=>{const r=await caches.match(url);if(!r)return null;return {type:r.headers.get('content-type'),hash:[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')};},origin+path);
const assertCached=async(p,entry)=>{
 await p.waitForFunction(async ({js,css})=>!!(await caches.match(js))&&!!(await caches.match(css)),{js:origin+entry.js,css:origin+entry.css},{timeout:90000,polling:250});
 assert.equal((await cached(p,entry.js)).hash,entry.jsSha);
 assert.equal((await cached(p,entry.css)).hash,entry.cssSha);
};
const moduleError=async (p,phase)=>p.evaluate(url=>new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.type='module';s.src=url;
 const t=setTimeout(()=>{s.remove();reject(Error('Missing module did not finish'));},30000);
 s.onerror=()=>{clearTimeout(t);s.remove();resolve(true);};
 s.onload=()=>{clearTimeout(t);s.remove();resolve(false);};
 document.head.append(s);
}),base+'assets/ci-missing-module.js?phase='+phase);
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 context=await browser.newContext({serviceWorkers:'allow',viewport:{width:1280,height:900}});
 page=await context.newPage();
 page.on('pageerror',e=>evidence.errors.push(String(e)));
 await page.goto(origin+'/__ci_seed');
 await page.evaluate(async()=>{
  await caches.open('seneternal-shell-ci-obsolete');
  await caches.open('ci-unrelated-cache');
  localStorage.setItem('seneternal.book.design','journal');
  localStorage.setItem('ci-update-sentinel','persisted');
 });
 await page.goto(base,{waitUntil:'load',timeout:60000});await ready(page);await control(page);
 const names=await page.evaluate(()=>caches.keys());
 assert.ok(!names.includes('seneternal-shell-ci-obsolete'),'Old Seneternal cache not removed');
 assert.ok(names.includes('ci-unrelated-cache'),'Unrelated cache removed');
 pass('actual service worker activation removes obsolete app cache and preserves unrelated cache');
 await page.reload({waitUntil:'load',timeout:60000});await ready(page);await assertCached(page,old);
 pass('prior actual shell scripts and stylesheet cached with exact SHA256');
 probe=await context.newPage();
 probe.on('response',r=>{if(r.url().includes('ci-missing-module.js'))observed.push({url:r.url(),status:r.status(),type:r.headers()['content-type'],worker:r.fromServiceWorker()});});
 probe.on('requestfailed',r=>{if(r.url().includes('ci-missing-module.js'))observed.push({url:r.url(),failure:r.failure()?.errorText});});
 await probe.goto(base+'__ci_probe');await control(probe);
 assert.equal(await moduleError(probe,'online'),true);
 assert.equal(await cached(probe,prefix+'assets/ci-missing-module.js?phase=online'),null);
 assert.ok(observed.some(r=>r.url.endsWith('phase=online')&&r.status===200&&/text\/html/i.test(r.type)&&r.worker),'Expected actual service-worker HTML response');
 pass('HTML response rejected as a JavaScript module and not cached as a script');
 await probe.close();probe=null;
 oldTab=page;
 await oldTab.evaluate(()=>{window.__ciOpenTab='original-tab';});
 active=current;
 page=await context.newPage();page.on('pageerror',e=>evidence.errors.push(String(e)));
 await page.bringToFront();
 const currentResponse=await page.goto(base,{waitUntil:'load',timeout:90000});await ready(page);await control(page);
 await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
 await assertCached(page,fresh);
 await verifyDocument(page,currentResponse,fresh,'currentDocument');
 assert.equal(await oldTab.evaluate(()=>window.__ciOpenTab),'original-tab');
 await ready(oldTab);
 const oldHash=await oldTab.evaluate(async url=>{
  const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('Old entry unavailable '+r.status);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
 },origin+old.js);
 assert.equal(oldHash,old.jsSha);
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('seneternal.book.design'),localStorage.getItem('ci-update-sentinel')]),['journal','persisted']);
 pass('staged actual artifact switch preserves open tab, exact prior entry and synthetic guest preference');
 await oldTab.close();oldTab=null;
 probe=await context.newPage();
 probe.on('response',r=>{if(r.url().includes('ci-missing-module.js'))observed.push({url:r.url(),status:r.status(),type:r.headers()['content-type'],worker:r.fromServiceWorker()});});
 probe.on('requestfailed',r=>{if(r.url().includes('ci-missing-module.js'))observed.push({url:r.url(),failure:r.failure()?.errorText});});
 await probe.goto(base+'__ci_probe');await control(probe);
 // Playwright's page offline emulation did not disable worker-origin fetches.
 // Independently cut the origin at the transport layer, including keep-alives.
 networkAvailable=false;
 server.closeAllConnections();
 await context.setOffline(true);
 await probe.bringToFront();await control(probe);
 assert.equal(await moduleError(probe,'offline'),true);
 assert.equal(await cached(probe,prefix+'assets/ci-missing-module.js?phase=offline'),null);
 // Browser events are delivered asynchronously; wait for the actual failed request.
 for(let i=0;i<100&&!observed.some(r=>r.url.endsWith('phase=offline')&&r.failure);i++)await new Promise(r=>setTimeout(r,100));
 assert.ok(observed.some(r=>r.url.endsWith('phase=offline')&&r.failure),'Expected offline network failure, not HTML fallback');
 assert.ok(!observed.some(r=>r.url.endsWith('phase=offline')&&r.status===200),'Unexpected offline HTTP response');
 await probe.close();probe=null;
 await page.bringToFront();
 const offlineResponse=await page.reload({waitUntil:'domcontentloaded',timeout:90000});await ready(page);await control(page);
 await verifyDocument(page,offlineResponse,fresh,'offlineDocument');
 assert.ok(offlineResponse.fromServiceWorker(),'Offline navigation must come from service worker');
 await assertCached(page,fresh);
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('seneternal.book.design'),localStorage.getItem('ci-update-sentinel')]),['journal','persisted']);
 pass('offline reload renders actual application from cached exact assets, rejects missing module and preserves local preference');
 if(!evidence.distinctEntry)console.log('LIMITATION: earlier/current entry paths identical; no distinct old chunk proof');
 if(!evidence.distinctWorker)console.log('LIMITATION: service worker bytes identical across artifacts; activation test used obsolete cache seed');
}catch(error){evidence.failure=String(error.stack||error);if(page)await page.screenshot({path:'cache-evidence/failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{
 evidence.moduleRequests=observed;
 evidence.offlineOriginRequests=offlineOriginRequests;
 await writeFile('cache-evidence/results.json',JSON.stringify(evidence,null,2));
 await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));
}
