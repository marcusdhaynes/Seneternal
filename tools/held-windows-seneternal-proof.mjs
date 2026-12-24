import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {tcgMatCells,BOARD_CENTER} from '../packages/core/src/index.ts';
mkdirSync('held-evidence',{recursive:true});
const exe=resolve(process.argv[2]),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(fn,label,timeout=60000)=>{let error;const until=Date.now()+timeout;while(Date.now()<until){try{const v=await fn();if(v)return v;}catch(e){error=e;}await sleep(350);}throw Error(label+': '+(error||'timeout'));};
let proc,ws,seq=0,pending=new Map(),port=19225,launch=0; let stage='initial';const trace=[];const requests=new Map();
const call=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method,params}));});
const js=async(expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
const shot=async(name)=>{try{const r=await call('Page.captureScreenshot',{format:'png'});writeFileSync('held-evidence/'+name+'.png',Buffer.from(r.data,'base64'));}catch{}};
const start=async()=>{launch++;port=19224+launch;process.env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port='+port+' --remote-debugging-address=127.0.0.1 --disable-background-networking';pending.clear();proc={pid:Number(execFileSync('powershell.exe',['-NoProfile','-Command',`(Start-Process -FilePath '${exe.replaceAll("'","''")}' -WorkingDirectory '${resolve('factory').replaceAll("'","''")}' -PassThru).Id`],{encoding:'utf8'}).trim())};console.log('started native PID',proc.pid);const target=await wait(async()=>{const list=await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)})).json();return list.find(t=>t.type==='page'&&t.url.includes('tauri.localhost'));},'native WebView2');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true});});ws.addEventListener('message',ev=>{const j=JSON.parse(ev.data);if(j.method){const p=j.params||{};if(j.method==='Network.requestWillBeSent'&&p.request?.url?.startsWith('http://tauri.localhost')){requests.set(p.requestId,p.request.url);trace.push({stage,event:j.method,url:p.request.url,type:p.type});}else if(j.method==='Network.responseReceived'&&p.response?.url?.startsWith('http://tauri.localhost'))trace.push({stage,event:j.method,url:p.response.url,status:p.response.status,mime:p.response.mimeType,worker:p.response.fromServiceWorker,type:p.type});else if(j.method==='Network.loadingFailed'&&requests.has(p.requestId))trace.push({stage,event:j.method,url:requests.get(p.requestId),error:p.errorText,type:p.type});else if(j.method==='Runtime.exceptionThrown')trace.push({stage,event:j.method,message:p.exceptionDetails?.exception?.description||p.exceptionDetails?.text,url:p.exceptionDetails?.url});else if(j.method==='Log.entryAdded'&&p.entry?.level==='error')trace.push({stage,event:j.method,source:p.entry.source,text:String(p.entry.text).slice(0,600)});if(trace.length>1500)trace.shift();}if(j.id&&pending.has(j.id)){const p=pending.get(j.id);pending.delete(j.id);j.error?p.rej(Error(JSON.stringify(j.error))):p.res(j.result);}});if(launch===1)await wait(()=>js('document.readyState==="complete" && (!!document.querySelector(".player-hub-tab") || !!document.querySelector(".pixi-host canvas"))'),'real app ready',120000);else await wait(()=>js('location.origin==="http://tauri.localhost" && document.readyState==="complete"'),'reopen actual app origin complete',60000);console.log('origin',await js('location.origin'));};
const close=async()=>{ws.close();execFileSync('powershell.exe',['-NoProfile','-Command',`$p=Get-Process -Id ${proc.pid}; if(!$p.CloseMainWindow()){throw 'normal close rejected'}; if(!$p.WaitForExit(20000)){throw 'close timeout'}`]);console.log('normal OS close returned PID',proc.pid);await wait(async()=>{try{await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1500)});return false;}catch{return true;}},'old WebView2 endpoint stopped',30000);await sleep(2000);};
const click=async(expr)=>{await wait(()=>js(`(()=>{const e=(${expr});if(!e||!e.getClientRects().length)return false; const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width&&b.height&&s.visibility!=='hidden'&&s.display!=='none'&&!e.disabled;})()`),'visible '+expr);const detail=await js(`(()=>{const e=(${expr});e.scrollIntoView({block:'nearest'});const text=e.innerText||e.getAttribute('aria-label');e.click();return text;})()`);console.log('actual visible UI control',detail);await sleep(800);};
const sel=s=>'document.querySelector('+JSON.stringify(s)+')';
const button=t=>'[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==='+JSON.stringify(t)+' && b.getClientRects().length)';
const book=async()=>{if(await js('!!document.querySelector(".unified-tome")'))return;if(await js('!!document.querySelector(".seneternal-dock-settings")')){await click(sel('.seneternal-dock-settings'));}else{await click(sel('.player-hub-tab'));await click(sel('.unified-book-shortcut'));}await wait(()=>js('!!document.querySelector(".unified-tome")'),'tome');};
const games=async()=>{await book();if(!await js('!!document.querySelector("[aria-label=\\\"Game chapters\\\"]")'))await click(button('Games'));};
const closeBook=async()=>{if(await js('!!document.querySelector(".unified-tome")'))await click(sel('[aria-label="Close book"]'));};
const state=()=>js('JSON.parse(localStorage.getItem("seneternal.last-play-session.v1")||"null")');
const check=async(fn,label)=>wait(async()=>{const s=await state();return s&&fn(s)?s:null;},label);
const evidence={};
try{
  await start();
  await wait(()=>js('Array.from(document.querySelectorAll("canvas")).some(c=>c.width&&c.height)'),'default native renderer');
  await shot('01-default');
  evidence.defaultRenderer=await js('Array.from(document.querySelectorAll("canvas")).map(c=>({w:c.width,h:c.height})).filter(x=>x.w&&x.h)');
  assert(evidence.defaultRenderer.length,'native renderer absent');
  await book();if(!(await js('!!document.querySelector(".settings-workspace")')))await click(button('Settings'));
  const option=sel('[aria-label="Startup view"]');
  if(!await js('!!'+option)){await click('[...document.querySelectorAll(".settings-navigation button")].find(b=>/general/i.test(b.textContent))');}
  await wait(()=>js('!!'+option),'startup view');
  await js(`(()=>{const e=${option};e.value='overhead';e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await closeBook();
  await wait(()=>js('!!document.querySelector(".pixi-host canvas") && !!document.querySelector(".pixi-host").dataset.sceneReady'),'real overhead renderer');
  await games();await click(button('Starter deck'));
  await click(button('Load deck onto table'));
  evidence.deck=await check(s=>s.game.kind==='tcg'&&s.game.objects.filter(o=>o.kind==='card').length>=9,'starter deck persisted');
  assert(evidence.deck.game.objects.every(o=>!o.faceUrl&&!o.backUrl),'remote artwork in starter deck');
  await games();await click(button('Table tools'));await click(button('Draw'));
  evidence.draw=await check(s=>s.game.objects.some(o=>o.zone==='HAND')&&s.history.some(h=>h.type==='DRAW'),'draw actual action');
  await closeBook();await shot('02-starter-draw');
  const cell=tcgMatCells(0).find(c=>c.row===1&&c.column===2);
  const pack={schema:'seneternal.pack/1',id:'held-synthetic',name:'Held original sample',author:'Local test',kind:'tcg',description:'Original no-art test',license:'CC0',objects:[0,1,2].map(i=>({id:'card-'+i,kind:'card',name:'Original placeholder '+i,x:cell.x,y:cell.y,rotation:0,faceUp:false,color:'#a7a0c7',zone:'DECK',matSeat:0,order:i})).concat([{id:'local-die',name:'Local D6',kind:'die',x:BOARD_CENTER-250,y:BOARD_CENTER,rotation:0,faceUp:true,color:'#dbd8c4',sides:6,value:1},{id:'local-coin',name:'Local coin',kind:'token',x:BOARD_CENTER+250,y:BOARD_CENTER,rotation:0,faceUp:true,color:'#b1bb8c',tokenCoin:true,tokenSign:1,value:3,coinText:'3'}])};
  const fixture=resolve('held-evidence/synthetic-pack.json');writeFileSync(fixture,JSON.stringify(pack));
  await games();await click(button('Import game'));const root=(await call('DOM.getDocument')).root.nodeId;const nodeId=(await call('DOM.querySelector',{nodeId:root,selector:'label.file-picker input[type=file]'})).nodeId;assert(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[fixture]});
  await sleep(800);await click(button('Game library'));await click('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Held original sample")&&b.getClientRects().length)');
  evidence.import=await check(s=>s.game.objects.some(o=>o.id==='local-coin'&&o.tokenCoin)&&s.game.objects.some(o=>o.id==='local-die'&&o.sides===6),'native game import coin/die');
  await closeBook();
  await wait(()=>js('!!document.querySelector(".pixi-host").dataset.cameraTransform'),'camera transform');
  await shot('03-import');
  const hit=await js(`(()=>{const host=document.querySelector('.pixi-host');const canvas=host.querySelector('canvas:not(.seneternal-static-dice-3d)');const [tx,ty,sx,sy]=host.dataset.cameraTransform.split(',').map(Number);const b=canvas.getBoundingClientRect();const x=b.x+tx+sx*${BOARD_CENTER-250},y=b.y+ty+sy*${BOARD_CENTER};const e=document.elementFromPoint(x,y);return {x,y,target:e?.tagName,cls:e?.className?.toString(),transform:host.dataset.cameraTransform,rect:[b.x,b.y,b.width,b.height]}})()`);
  evidence.diePointer=hit;console.log('visible projection diagnostic',JSON.stringify(hit));
  if(hit.target==='CANVAS'){
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:hit.x,y:hit.y});await sleep(400);
    await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x:hit.x,y:hit.y});await sleep(150);
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,x:hit.x,y:hit.y});await sleep(600);
  }
  await games();await click(button('Table tools'));
  evidence.rollQualified=false;
  if(await js('!!('+button('Roll')+')')){
    await click(button('Roll'));
    evidence.roll=await check(s=>s.history.some(h=>h.type==='ROLL')&&s.game.objects.some(o=>o.id==='local-die'&&o.value>=1&&o.value<=6),'actual D6 roll');
    evidence.rollQualified=true;
  }else{console.log('HOLD die manipulation unqualified: actual Roll UI unavailable after visible pointer attempt');}
  await click(button('Draw'));const before=await check(s=>s.game.objects.some(o=>o.zone==='HAND')&&s.history.some(h=>h.type==='DRAW'),'actual draw imported deck');
  await closeBook();await shot('04-play');evidence.beforeClose=before;writeFileSync('held-evidence/before-close.json',JSON.stringify(evidence,null,2));await close();await start();
  const same=s=>!!s&&s.id===before.id&&s.history.length===before.history.length&&JSON.stringify(s.game.objects)===JSON.stringify(before.game.objects);
  await call('Runtime.enable');await call('Log.enable');await call('Network.enable');await call('Page.enable');
  const snapshot=async()=>({doc:await js(`({origin:location.origin,ready:document.readyState,body:document.body?.innerText?.slice(0,500),rootChildren:document.getElementById('root')?.childElementCount,scripts:[...document.scripts].map(s=>s.src).filter(Boolean),controller:navigator.serviceWorker?.controller?.scriptURL||null,canvas:!!document.querySelector('.pixi-host canvas'),scene:document.querySelector('.pixi-host')?.dataset.sceneReady||null,resources:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).map(r=>({name:r.name,type:r.initiatorType,status:r.responseStatus,workerStart:r.workerStart}))})`),same:same(await state())});
  const isRendered=()=>js('!!document.querySelector(".pixi-host canvas")&&!!document.querySelector(".pixi-host").dataset.sceneReady');
  const attempt=async(label,bypass)=>{stage=label;await call('Network.setBypassServiceWorker',{bypass});await call('Page.reload',{ignoreCache:false});let rendered=false;try{await wait(isRendered,label+' actual renderer',60000);rendered=true;}catch{}const observed=await snapshot();await shot(label);const result={rendered,...observed};console.log(label,JSON.stringify(result));return result;};
  stage='reopen-initial';evidence.initialReopen=await snapshot();console.log(stage,JSON.stringify(evidence.initialReopen));await shot('reopen-initial');
  evidence.ordinary=await attempt('ordinary-reload',false);
  evidence.bypass=await attempt('bypass-sw-reload',true);
  writeFileSync('held-evidence/runtime-trace.json',JSON.stringify(trace,null,2));
  writeFileSync('held-evidence/result.json',JSON.stringify(evidence,null,2));
  console.log('TRACE',JSON.stringify(trace.filter(e=>e.event==='Network.loadingFailed'||e.event==='Runtime.exceptionThrown'||e.event==='Log.entryAdded'||e.type==='Script'||e.type==='Document').slice(-80)));
  console.log('RESULT ordinary='+evidence.ordinary.rendered+', bypass='+evidence.bypass.rendered+', exact state ordinary='+evidence.ordinary.same+', bypass='+evidence.bypass.same);
  assert(evidence.initialReopen.same&&evidence.ordinary.same&&evidence.bypass.same,'exact synthetic data no longer matched');
  await close();
  if(evidence.ordinary.rendered)console.log('DIFFERENTIAL INCONCLUSIVE: ordinary reload already restored UI; no app patch or release.');
  else if(evidence.bypass.rendered)console.log('DIFFERENTIAL SUPPORTS SW fetch failure: bypass alone restored UI; review only, no release.');
  else console.log('DIFFERENTIAL DID NOT RESTORE UI: inspect trace; hold release.');

}catch(e){try{const detail=execFileSync('powershell.exe',['-NoProfile','-Command',`Get-Process -Id ${proc?.pid||0} -ErrorAction SilentlyContinue | Format-List Id,ProcessName,MainWindowTitle,HasExited; Get-NetTCPConnection -LocalPort 19225 -ErrorAction SilentlyContinue | Format-Table State,OwningProcess; Get-WinEvent -FilterHashtable @{LogName='Application';StartTime=(Get-Date).AddMinutes(-5)} -ErrorAction SilentlyContinue | Where-Object {$_.Message -match 'Seneternal'} | Select-Object -First 5 TimeCreated,Id,Message | Format-List`],{encoding:'utf8'});writeFileSync('held-evidence/launch-diagnostics.txt',detail);console.log(detail);}catch{}await shot('failure');try{writeFileSync('held-evidence/failure.json',JSON.stringify({error:String(e),screen:await js('document.body.innerText.slice(0,10000)'),state:await state(),evidence},null,2));}catch{}throw e;}
