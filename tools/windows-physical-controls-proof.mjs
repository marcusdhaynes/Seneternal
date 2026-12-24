import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {tcgMatCells,BOARD_CENTER} from '../packages/core/src/index.ts';
mkdirSync('held-evidence',{recursive:true});
const exe=resolve(process.argv[2]);const profile=resolve(process.env.RUNNER_TEMP,'sen-physical-exact');mkdirSync(profile,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
  stage='candidate-physical';await start();
  await book();if(!(await js('!!document.querySelector(".settings-workspace")')))await click(button('Settings'));
  const option=sel('[aria-label="Startup view"]');
  if(!await js('!!'+option))await click('[...document.querySelectorAll(".settings-navigation button")].find(b=>/general/i.test(b.textContent))');
  await wait(()=>js('!!'+option),'startup view');
  await js(`(()=>{const e=${option};e.value='overhead';e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await closeBook();await wait(()=>js('!!document.querySelector(".pixi-host canvas") && !!document.querySelector(".pixi-host").dataset.sceneReady'),'actual overhead');
  const fixture=resolve('held-evidence/physical-pack.json');
  const pack={schema:'seneternal.pack/1',id:'physical-fixture',name:'Physical original local sample',author:'Local test',kind:'tcg',description:'No third-party art',license:'CC0',objects:[{id:'physical-coin',name:'Local editable coin',kind:'token',x:BOARD_CENTER+250,y:BOARD_CENTER,rotation:0,faceUp:true,color:'#b1bb8c',tokenCoin:true,tokenSign:1,value:3,coinText:'3'}]};
  writeFileSync(fixture,JSON.stringify(pack));
  await games();await click(button('Import game'));const root=(await call('DOM.getDocument')).root.nodeId;const nodeId=(await call('DOM.querySelector',{nodeId:root,selector:'label.file-picker input[type=file]'})).nodeId;assert(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[fixture]});
  await sleep(800);await click(button('Game library'));await click('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Physical original local sample")&&b.getClientRects().length)');
  await check(s=>s.game.objects.some(o=>o.id==='physical-coin'&&o.coinText==='3'),'actual imported editable coin');
  await closeBook();await wait(()=>js('document.querySelector(".pixi-host")?.dataset.sceneReady==="0"'),'actual imported frame');
  const tap=async({x,y,target})=>{if(target!=='CANVAS')throw Error('actual canvas not hit: '+target);await call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await sleep(130);await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x,y});await sleep(45);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,x,y});await sleep(500);};
  evidence.coin={qualified:false};
  try{
    // Match only the painted placed editable coin, not the drawer source.
    const hit=await wait(()=>js(`(()=>{const e=[...document.querySelectorAll('.seneternal-coin-above-card[data-variant="editable"]')].find(e=>!e.querySelector('.seneternal-drawer-coin-caption')&&e.querySelector('.seneternal-coin-above-card-number')?.textContent==='3'&&getComputedStyle(e).display!=='none');if(!e)return null;const b=e.querySelector('.seneternal-coin-above-card-face').getBoundingClientRect();if(b.width<2||b.height<2)return null;const x=b.x+b.width/2,y=b.y+b.height/2;const hit=document.elementFromPoint(x,y);return {x,y,target:hit?.tagName,rect:[b.x,b.y,b.width,b.height]};})()`),'actual painted coin geometry',20000);
    evidence.coin.pointer=hit;console.log('actual coin paint bounds',JSON.stringify(hit));await shot('01-coin-before');await tap(hit);
    await wait(()=>js('!!document.querySelector("[aria-label=\\\"Edit coin inscription\\\"]")'),'actual coin editor',15000);
    // User-visible focused input, real key events only.
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:2,windowsVirtualKeyCode:65});await call('Input.insertText',{text:'7'});
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    const changed=await check(s=>s.game.objects.some(o=>o.id==='physical-coin'&&o.coinText==='7')&&s.history.some(h=>h.type==='COIN_MODIFY'),'actual coin inscription edit command');
    evidence.coin={...evidence.coin,qualified:true,command:changed.history.at(-1),object:changed.game.objects.find(o=>o.id==='physical-coin')};
    await shot('02-coin-edited');console.log('PASS actual placed coin inscription through visible native editor');
  }catch(err){evidence.coin.error=String(err);console.log('HOLD coin manipulation',String(err));await shot('coin-hold');}
  evidence.die={qualified:false};
  try{
    // Public sandbox Table tools create a plain D6 at the actual board center,
    // avoiding the TCG drawer/seat-transform ambiguity of the previous fixture.
    await games();await click(button('All Games'));await click('[...document.querySelectorAll(".game-choice")].find(b=>b.querySelector("strong")?.textContent==="Custom Games")');
    await check(s=>s.game.kind==='custom'&&s.game.objects.length===0,'actual empty Custom Games preset');
    await games();await click(button('Table tools'));await click(button('Die'));
    const placed=await check(s=>s.game.objects.some(o=>o.kind==='die'&&o.name==='D6'&&o.value===1)&&s.history.some(h=>h.type==='ADD'),'actual native D6 placement');
    const die=placed.game.objects.find(o=>o.kind==='die');await closeBook();
    await wait(()=>js('document.querySelector(".pixi-host")?.dataset.sceneReady==="1"'),'actual die frame',20000);
    const pt=await js(`(()=>{const host=document.querySelector('.pixi-host');const canvas=host.querySelector('canvas:not(.seneternal-static-dice-3d)');const [tx,ty,sx,sy]=host.dataset.cameraTransform.split(',').map(Number);const b=canvas.getBoundingClientRect();const x=b.x+tx+sx*${die.x},y=b.y+ty+sy*${die.y};const target=document.elementFromPoint(x,y);return {x,y,target:target?.tagName,transform:host.dataset.cameraTransform,rect:[b.x,b.y,b.width,b.height]};})()`);
    evidence.die.pointer=pt;console.log('actual Custom Games die projection',JSON.stringify(pt));await shot('03-die-before');await tap(pt);
    await games();await click(button('Table tools'));
    await wait(()=>js('!!('+button('Roll')+')'),'actual selected D6 Roll',15000);
    await click(button('Roll'));const rolled=await check(s=>s.history.some(h=>h.type==='ROLL')&&s.game.objects.some(o=>o.id===die.id&&o.value>=1&&o.value<=6),'actual D6 roll command');
    evidence.die={...evidence.die,qualified:true,command:rolled.history.at(-1),object:rolled.game.objects.find(o=>o.id===die.id)};
    await closeBook();await shot('04-die-rolled');console.log('PASS actual Custom Games D6 placement and Roll');
  }catch(err){evidence.die.error=String(err);console.log('HOLD die manipulation',String(err));await shot('die-hold');}
  writeFileSync('held-evidence/physical-result.json',JSON.stringify(evidence,null,2));console.log('PHYSICAL RESULT',JSON.stringify(evidence));await close();
  assert(evidence.coin.qualified&&evidence.die.qualified,'physical controls not both qualified; hold unverified claims');

}catch(e){try{const detail=execFileSync('powershell.exe',['-NoProfile','-Command',`Get-Process -Id ${proc?.pid||0} -ErrorAction SilentlyContinue | Format-List Id,ProcessName,MainWindowTitle,HasExited; Get-NetTCPConnection -LocalPort 19225 -ErrorAction SilentlyContinue | Format-Table State,OwningProcess; Get-WinEvent -FilterHashtable @{LogName='Application';StartTime=(Get-Date).AddMinutes(-5)} -ErrorAction SilentlyContinue | Where-Object {$_.Message -match 'Seneternal'} | Select-Object -First 5 TimeCreated,Id,Message | Format-List`],{encoding:'utf8'});writeFileSync('held-evidence/launch-diagnostics.txt',detail);console.log(detail);}catch{}await shot('failure');try{writeFileSync('held-evidence/failure.json',JSON.stringify({error:String(e),screen:await js('document.body.innerText.slice(0,10000)'),state:await state(),evidence},null,2));}catch{}throw e;}
