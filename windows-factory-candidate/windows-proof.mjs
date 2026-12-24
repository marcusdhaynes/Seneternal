import {createGame,tcgMatCells} from '../packages/core/src/index.ts';
import assert from 'node:assert/strict';
const mode=process.argv[2],PORT=19222,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const poll=async(fn,ms=90000)=>{let end=Date.now()+ms,last;do{try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(350)}while(Date.now()<end);throw Error('wait expired '+(last?.message||''));};
const target=await poll(async()=>{let a=await(await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();return a.find(x=>x.url==='http://sur.localhost/index.html'&&x.webSocketDebuggerUrl)});
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
let id=0,pending=new Map();
ws.addEventListener('message',e=>{let m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'){console.warn('WebView2 exception:',JSON.stringify(m.params?.exceptionDetails).slice(0,2500));return;}if(m.method==='Log.entryAdded'&&m.params?.entry?.level==='error'){console.warn('WebView2 log error:',String(m.params.entry.text).slice(0,1500));return;}if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params?.type)){console.warn('WebView2 console:',JSON.stringify(m.params.args?.map(a=>({value:a.value,description:a.description}))).slice(0,2500));return;}if(!pending.has(m.id))return;let {ok,no}=pending.get(m.id);pending.delete(m.id);m.error?no(Error(JSON.stringify(m.error))):ok(m.result);});
async function call(method,params={}){let n=++id;return await Promise.race([new Promise((ok,no)=>{pending.set(n,{ok,no});ws.send(JSON.stringify({id:n,method,params}));}),sleep(15000).then(()=>{throw Error('CDP timeout '+method)})]);}
async function evaluate(expression){let r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
const state=()=>evaluate("JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'null')?.game");
const move=async(x,y,buttons=0)=>call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none',buttons,pointerType:'mouse'});
const press=async(x,y)=>call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1,pointerType:'mouse'});
const release=async(x,y)=>call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1,pointerType:'mouse'});
async function waitZone(id,zone){return poll(async()=>{const g=await state();return g?.objects?.find(o=>o.id===id&&o.zone===zone)});}
async function visiblePoint(selector){
 return poll(()=>evaluate('(()=>{const n=document.querySelector('+JSON.stringify(selector)+');if(!n)return null;const b=n.getBoundingClientRect();for(let y=Math.ceil(Math.max(0,b.top))+4;y<Math.min(innerHeight,b.bottom);y+=5)for(let x=Math.ceil(Math.max(0,b.left))+4;x<Math.min(innerWidth,b.right);x+=5)if(document.elementFromPoint(x,y)?.closest('+JSON.stringify(selector)+')===n)return {x,y};return null;})()'));
}
async function clickDraw(){const p=await visiblePoint('[data-draw-pile="deck"]');await move(p.x,p.y);await press(p.x,p.y);await release(p.x,p.y);}
async function drop(id,half,deckId){
 const p=await visiblePoint('.seneternal-held-card[data-game-card-id="'+id+'"]');
 const b=await poll(()=>evaluate('(()=>{const g=JSON.parse(localStorage.getItem("seneternal.last-play-session.v1")||"{}").game,host=document.querySelector(".pixi-host");const top=g?.objects.filter(o=>o.zone==="DECK"&&o.matSeat===0).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))[0];const n=[...host?.querySelectorAll("img[data-game-card-id]")??[]].find(n=>n.dataset.gameCardId==='+JSON.stringify(deckId)+');if(top?.id!=='+JSON.stringify(deckId)+'||host?.dataset.sceneReady!==String(g?.seq)||!n?.complete||!n.naturalWidth||getComputedStyle(n).display==="none")return null;const r=n.getBoundingClientRect();return r.width>0?{x:r.x,y:r.y,w:r.width,h:r.height}:null;})()'));
 const x=b.x+b.w/2,y=b.y+b.h*(half==='top'?.25:.75);
 await move(p.x,p.y);await press(p.x,p.y);
 for(let i=1;i<=12;i++){await move(p.x+(x-p.x)*i/12,p.y+(y-p.y)*i/12,1);await sleep(25);}
 assert.equal(await poll(()=>evaluate("document.querySelector('.seneternal-deck-drop-guide')?.getAttribute('data-active')")),half);
 assert.equal(await evaluate("document.querySelector('.seneternal-deck-drop-guide [data-deck-half=\"top\"]')?.innerText"),'TOP');
 assert.equal(await evaluate("document.querySelector('.seneternal-deck-drop-guide [data-deck-half=\"bottom\"]')?.innerText"),'BOTTOM');
 await release(x,y);const obj=await waitZone(id,'DECK');assert.equal(obj.faceUp,false);
}
try{
 await call('Runtime.enable');await call('Log.enable');
 await poll(()=>evaluate("document.readyState==='complete' && !!document.querySelector('#root')?.firstElementChild"));
 console.log('Renderer capability:',JSON.stringify(await evaluate("(()=>{let c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');return {webgl:!!gl,renderer:gl?.getParameter(gl.RENDERER),version:gl?.getParameter(gl.VERSION),secure:window.isSecureContext};})()")));
 assert.equal(await evaluate("location.origin"),'http://sur.localhost'); assert.equal(await evaluate("window.isSecureContext"),true);
 assert.equal(await evaluate("fetch('/sw.js').then(x=>x.status)"),404);assert.equal(await evaluate("fetch('/state.json').then(x=>x.status)"),404);
 await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 if(mode==='restart'){
  const g=await poll(state);assert.deepEqual(g.objects.filter(o=>o.zone==='DECK').sort((a,b)=>a.order-b.order).map(o=>o.id),['deck-last','drop-bottom']);
  assert.equal(g.objects.find(o=>o.id==='drop-top').zone,'HAND');assert.equal(g.objects.find(o=>o.id==='deck-first').zone,'HAND');
  await poll(()=>evaluate("!!document.querySelector('.pixi-host canvas') && !!document.querySelector('.pixi-host')?.dataset.sceneReady"));
  console.log('PASS exact tabletop state, deck order and hand restored after normal close/relaunch');
 }else{
  const game=createGame('tcg','local',false),cells=tcgMatCells(0);
  const deck=cells.find(c=>c.row===1&&c.column===2),hand=cells.find(c=>c.row===3&&c.column===1);
  const image='http://sur.localhost/favicon.svg'; // exact app-owned icon, no external card art.
  const card=(id,cell,zone,order)=>({id,name:id,kind:'card',x:cell.x,y:cell.y,zone,order,matSeat:0,owner:'local',faceUp:zone!=='DECK',rotation:0,color:'#376653',faceUrl:image,backUrl:image});
  game.objects=[card('deck-first',deck,'DECK',0),card('deck-last',deck,'DECK',1),card('drop-top',hand,'HAND',2),card('drop-bottom',hand,'HAND',3)];
  const session={id:'desktop-qualification-only',title:'Synthetic tabletop',updated:Date.now(),initial:game,game,history:[],seat:0};
  const source='localStorage.setItem("seneternal.last-play-session.v1",'+JSON.stringify(JSON.stringify(session))+');localStorage.setItem("seneternal.hand.hold.view","true");localStorage.setItem("seneternal.table-control-prefs.v1",JSON.stringify({controlMode:"card",startupCamera:"overhead"}));';
  const script=await call('Page.addScriptToEvaluateOnNewDocument',{source});
  await call('Page.reload');
  await poll(()=>evaluate("!!document.querySelector('.pixi-host canvas') && !!document.querySelector('.pixi-host')?.dataset.sceneReady && !!document.querySelector('[data-draw-pile=\"deck\"]')"));
  await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});
  await clickDraw();await waitZone('deck-first','HAND');console.log('PASS native WebView2 pointer click on actual draw control moves authoritative deck top into hand');
  await drop('drop-top','top','deck-last');await drop('drop-bottom','bottom','drop-top');
  let g=await state();assert.deepEqual(g.objects.filter(o=>o.zone==='DECK').sort((a,b)=>a.order-b.order).map(o=>o.id),['drop-top','deck-last','drop-bottom']);
  await clickDraw();await waitZone('drop-top','HAND');console.log('PASS actual pointer drag TOP/BOTTOM guide; ordered face-down insert and next draw verified');
 }
}catch(e){
 try{console.error('Synthetic desktop qualification diagnostics:',JSON.stringify(await evaluate("({ready:document.readyState,text:document.body.innerText.slice(0,800),scene:document.querySelector('.pixi-host')?.dataset.sceneReady,objects:JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.objects?.map(o=>({id:o.id,zone:o.zone,order:o.order})),guide:document.querySelector('.seneternal-deck-drop-guide')?.getAttribute('data-active')})")));}catch{}
 throw e;
}finally{ws.close();}
