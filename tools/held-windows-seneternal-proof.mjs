import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {tcgMatCells,BOARD_CENTER} from '../packages/core/src/index.ts';
mkdirSync('held-evidence',{recursive:true});
const candidate=resolve(process.argv[2]),older=resolve(process.argv[3]);let exe=candidate;const freshProfile=resolve(process.env.RUNNER_TEMP,'sen-fresh-guard'),migrationProfile=resolve(process.env.RUNNER_TEMP,'sen-migration-guard');let profile=freshProfile;mkdirSync(freshProfile,{recursive:true});mkdirSync(migrationProfile,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(fn,label,timeout=60000)=>{let error;const until=Date.now()+timeout;while(Date.now()<until){try{const v=await fn();if(v)return v;}catch(e){error=e;}await sleep(350);}throw Error(label+': '+(error||'timeout'));};
let proc,ws,seq=0,pending=new Map(),port=19225,launch=0; let stage='initial';const trace=[];const requests=new Map();
const call=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method,params}));});
const js=async(expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
const shot=async(name)=>{try{const r=await call('Page.captureScreenshot',{format:'png'});writeFileSync('held-evidence/'+name+'.png',Buffer.from(r.data,'base64'));}catch{}};
const start=async()=>{launch++;port=19224+launch;process.env.WEBVIEW2_USER_DATA_FOLDER=profile;process.env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port='+port+' --remote-debugging-address=127.0.0.1 --disable-background-networking';pending.clear();proc={pid:Number(execFileSync('powershell.exe',['-NoProfile','-Command',`(Start-Process -FilePath '${exe.replaceAll("'","''")}' -WorkingDirectory '${dirname(exe).replaceAll("'","''")}' -PassThru).Id`],{encoding:'utf8'}).trim())};console.log('started native PID',proc.pid);const target=await wait(async()=>{const list=await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)})).json();return list.find(t=>t.type==='page'&&t.url.includes('tauri.localhost'));},'native WebView2');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true});});ws.addEventListener('message',ev=>{const j=JSON.parse(ev.data);if(j.method){const p=j.params||{};if(j.method==='Page.frameNavigated'&&!p.frame?.parentId)trace.push({stage,event:j.method,url:p.frame?.url});else if(j.method==='Runtime.consoleAPICalled'&&p.args?.some(a=>a.value==='Seneternal Windows blank-shell recovery: one reload'))trace.push({stage,event:'native-recovery-marker'});else if(j.method==='Network.requestWillBeSent'&&p.request?.url?.startsWith('http://tauri.localhost')){requests.set(p.requestId,p.request.url);trace.push({stage,event:j.method,url:p.request.url,type:p.type});}else if(j.method==='Network.responseReceived'&&p.response?.url?.startsWith('http://tauri.localhost'))trace.push({stage,event:j.method,url:p.response.url,status:p.response.status,mime:p.response.mimeType,worker:p.response.fromServiceWorker,type:p.type});else if(j.method==='Network.loadingFailed'&&requests.has(p.requestId))trace.push({stage,event:j.method,url:requests.get(p.requestId),error:p.errorText,type:p.type});else if(j.method==='Runtime.exceptionThrown')trace.push({stage,event:j.method,message:p.exceptionDetails?.exception?.description||p.exceptionDetails?.text,url:p.exceptionDetails?.url});else if(j.method==='Log.entryAdded'&&p.entry?.level==='error')trace.push({stage,event:j.method,source:p.entry.source,text:String(p.entry.text).slice(0,600)});if(trace.length>1500)trace.shift();}if(j.id&&pending.has(j.id)){const p=pending.get(j.id);pending.delete(j.id);j.error?p.rej(Error(JSON.stringify(j.error))):p.res(j.result);}});await call('Page.enable');await call('Runtime.enable');await wait(()=>js('location.origin==="http://tauri.localhost" && document.readyState==="complete" && (!!document.querySelector(".player-hub-tab") || !!document.querySelector(".pixi-host canvas"))'),'real app ready',120000);console.log('origin',await js('location.origin'));};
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
  stage='candidate-fresh';await start();await sleep(3500);const nav=()=>js('({type:performance.getEntriesByType("navigation")[0]?.type,origin:location.origin,canvas:!!document.querySelector("canvas"),root:!!document.getElementById("root")})');evidence.fresh=await nav();assert.equal(evidence.fresh.type,'navigate','healthy fresh startup must not reload');assert(evidence.fresh.root&&evidence.fresh.canvas,'fresh native rendered');await shot('00-candidate-fresh');await close();
  exe=older;profile=migrationProfile;stage='old-profile-author';await start();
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
  await closeBook();await shot('04-play');evidence.beforeClose=before;writeFileSync('held-evidence/before-close.json',JSON.stringify(evidence,null,2));await close();
  const same=s=>!!s&&s.id===before.id&&JSON.stringify(s.history)===JSON.stringify(before.history)&&JSON.stringify(s.game.objects)===JSON.stringify(before.game.objects);
  exe=candidate;
  evidence.nativeReopens=[];
  for(let k=1;k<=2;k++){
    stage='candidate-reopen-'+k;
    await start();
    await wait(()=>js('!!document.querySelector(".pixi-host canvas") && document.querySelector(".pixi-host").dataset.sceneReady==="1"'),'restored actual overhead frame');
    const restored=await check(same,'exact synthetic session objects/history restored');
    const observed=await nav();await sleep(3500);const stable=await nav();
    assert.equal(stable.type,observed.type,'no repeat navigation after recovery');
    assert(stable.root&&stable.canvas,'reopened actual renderer');
    const markers=trace.filter(x=>x.stage===stage&&x.event==='native-recovery-marker').length;
    const navigations=trace.filter(x=>x.stage===stage&&x.event==='Page.frameNavigated'&&x.url==='http://tauri.localhost/').length;
    assert(markers<=1&&navigations<=2,'repeat startup recovery detected');
    evidence.nativeReopens.push({cycle:k,observed,stable,markers,navigations,same: true,sessionId:restored.id,objects:restored.game.objects,history:restored.history});
    console.log('native reopen',JSON.stringify({cycle:k,nav:observed.type,markers,navigations,exact:true,scene:1}));
    await shot('05-native-reopen-'+k);writeFileSync('held-evidence/result.json',JSON.stringify(evidence,null,2));
    await close();
  }
  assert(evidence.nativeReopens.some(item=>item.observed.type==='reload'),'actual prior blank-shell condition not demonstrated recovered by native guard');
  writeFileSync('held-evidence/runtime-trace.json',JSON.stringify(trace,null,2));
  console.log('PASS fresh healthy no reload, original binary actual local profile authoring, identical data and rendered scene on two automatic native reopens, native guard no more than once; dice/coin manipulation separately unqualified. No release.');

}catch(e){try{const detail=execFileSync('powershell.exe',['-NoProfile','-Command',`Get-Process -Id ${proc?.pid||0} -ErrorAction SilentlyContinue | Format-List Id,ProcessName,MainWindowTitle,HasExited; Get-NetTCPConnection -LocalPort 19225 -ErrorAction SilentlyContinue | Format-Table State,OwningProcess; Get-WinEvent -FilterHashtable @{LogName='Application';StartTime=(Get-Date).AddMinutes(-5)} -ErrorAction SilentlyContinue | Where-Object {$_.Message -match 'Seneternal'} | Select-Object -First 5 TimeCreated,Id,Message | Format-List`],{encoding:'utf8'});writeFileSync('held-evidence/launch-diagnostics.txt',detail);console.log(detail);}catch{}await shot('failure');try{writeFileSync('held-evidence/failure.json',JSON.stringify({error:String(e),screen:await js('document.body.innerText.slice(0,10000)'),state:await state(),evidence},null,2));}catch{}throw e;}
