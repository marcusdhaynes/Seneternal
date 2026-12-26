// Real pointer/camera qualification for proportional tabletop medallions.
// Same app entry point as browser-controls smoke; no test-only render code.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {createGame,tcgMatCells} from '../packages/core/src/index.ts';
const port=5298,base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser,page;
try{
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
 const g=createGame('tcg','local',false),cells=tcgMatCells(0),at=cells.find(c=>c.row===1&&c.column===1),deck=cells.find(c=>c.row===1&&c.column===2),hand=cells.find(c=>c.row===3&&c.column===1);
 const image=base+'/medallion-card.svg';
 await page.route('**/medallion-card.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" rx="14" fill="#a57542"/><path fill="#ede5ba" d="M124 45L200 176 124 307 48 176Z"/></svg>'}));
 const item=(id,point,zone,order)=>({id,kind:'card',name:id,x:point.x,y:point.y,rotation:0,faceUp:zone!=='DECK',color:'#436953',zone,owner:'local',matSeat:0,order,faceUrl:image,backUrl:image});
 g.objects=[item('stack-bottom',at,'TABLE',0),item('stack-top',at,'TABLE',1),item('deck-card',deck,'DECK',2),item('hand-card',hand,'HAND',3)];
 await page.addInitScript(g=>{
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'medallion-zoom-smoke',title:'Medallion zoom',updated:Date.now(),initial:g,game:g,history:[],seat:0}));
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
  localStorage.setItem('seneternal.merge-hover-delay.v2','100');localStorage.setItem('seneternal.hand.hold.view','true');localStorage.setItem('seneternal.selection.auto','false');
 },g);
 await page.goto(base);
 const host=page.locator('.pixi-host');
 await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.sceneReady==='0'&&document.querySelector('img[data-game-card-id="stack-top"]')?.naturalWidth>0&&document.querySelector('.focus-current'),null,{timeout:120000,polling:200});
 const hit=async loc=>{
  await loc.waitFor({state:'visible',timeout:120000});
  const p=await loc.evaluate(n=>{const r=n.getBoundingClientRect();for(const [dx,dy] of [[0,0],[0,-.3],[.3,0],[-.3,0],[0,.3]]){const x=r.x+r.width/2+dx*r.width,y=r.y+r.height/2+dy*r.height;if(!n.disabled&&n.contains(document.elementFromPoint(x,y)))return{x,y};}return null;});
  assert.ok(p,'Expected real visible pointer target');await page.mouse.move(p.x,p.y);await page.waitForTimeout(300);await page.mouse.click(p.x,p.y);
 };
 const fullFit=await host.evaluate(h=>[...h.querySelectorAll('[data-draw-pile],.seneternal-zone-merge[data-merge-seat="0"],[aria-label="Select all 2 cards in this stack"]')].map(n=>({label:n.getAttribute('aria-label'),width:n.getBoundingClientRect().width,scale:Number(n.dataset.medallionScale)})));
 assert.ok(fullFit.length>=5&&fullFit.every(n=>Math.abs(n.width-40)<1),'Full-table fitted controls must retain approved 40px baseline: '+JSON.stringify(fullFit));
 assert.equal(await page.locator('[aria-label="Select all 2 cards in this stack"]').count(),1,'Only pile top owns stack count');
 console.log('OVERHEAD full-table fit',JSON.stringify(fullFit));
 if(await page.locator('.focus-current').getAttribute('aria-expanded')!=='true')await hit(page.locator('.focus-current'));
 await hit(page.locator('.seneternal-view-choice button[title="Me"]'));
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host'),n=document.querySelector('[aria-label="Select all 2 cards in this stack"]');return h?.dataset.tableView==='self'&&n&&Math.abs(Number(n.dataset.medallionScale)-1)<.02&&document.querySelector('img[data-game-card-id="stack-top"]').getBoundingClientRect().width>45;},null,{timeout:120000,polling:200});
 const read=async()=>{const sample=await page.waitForFunction(()=>{
  const host=document.querySelector('.pixi-host'),size=host.getBoundingClientRect(),card=document.querySelector('img[data-game-card-id="stack-top"]')?.getBoundingClientRect();
  const selectors={stack:'[aria-label="Select all 2 cards in this stack"]',draw:'[data-draw-pile="deck"]',merge:'.seneternal-zone-merge[data-merge-seat="0"][data-merge-boundary="1"]'};
  const controls=Object.fromEntries(Object.entries(selectors).map(([key,selector])=>{
   const n=host.querySelector(selector),r=n?.getBoundingClientRect(),art=n?.firstElementChild?.getBoundingClientRect();if(!r||!art)return[key,null];
   const x=r.x+r.width/2,y=r.y+r.height/2;
   return[key,{x,y,w:r.width,h:r.height,artW:art.width,artH:art.height,scale:Number(n.dataset.medallionScale),hit:[[0,0],[0,-.3],[.3,0],[-.3,0],[0,.3]].some(([a,b])=>n.contains(document.elementFromPoint(x+a*r.width,y+b*r.height)))}];
  }));
  // Sample only one real browser frame with actual artwork reconciled
  // to every target, including the native camera after its pose changes.
  const data={controls,camera:host.dataset.cameraTransform,cardWidth:card?.width,view:host.dataset.tableView,native:host.dataset.nativePresented,width:size.width,height:size.height};
  const ready=Object.values(controls).every(m=>{
   if(!m||!Number.isFinite(m.scale))return false;
   const expected=Math.round(Math.max(24,Math.min(Math.max(40,Math.min(220,Math.min(data.width,data.height)/3)),m.scale*40))*10)/10;
   return Math.abs(m.w-expected)<.15&&Math.abs(m.h-expected)<.15&&Math.abs(m.artW-expected)<.15&&Math.abs(m.artH-expected)<.15;
  });
  return ready?data:null;
 },null,{timeout:60000,polling:150});const data=await sample.jsonValue();await sample.dispose();return data;};
 const qualify=(data,label)=>{
  for(const [name,m] of Object.entries(data.controls)){assert.ok(m,label+' missing '+name);const computed=Math.round(Math.max(24,Math.min(Math.max(40,Math.min(220,Math.min(data.width,data.height)/3)),m.scale*40))*10)/10;assert.ok(Math.abs(m.w-computed)<.15&&Math.abs(m.h-m.w)<.15&&Math.abs(m.artW-m.w)<.15&&Math.abs(m.artH-m.h)<.15,label+' inconsistent '+name+': '+JSON.stringify(m));}
  const controls=Object.values(data.controls);assert.ok(controls.every((m,i)=>controls.slice(0,i).every(n=>Math.hypot(m.x-n.x,m.y-n.y)>=(m.w+n.w)/2-.2)),label+' overlapping controls');
  assert.ok(controls.some(m=>m.hit),label+' must contain actual hittable controls');
  console.log(label,JSON.stringify(data));
 };
 const baseline=await read();qualify(baseline,'OVERHEAD normal');
 assert.ok(Object.values(baseline.controls).every(m=>Math.abs(m.w-40)<1),'Fitted self view must retain full 40px controls');
 const proportionalRatio=baseline.controls.stack.w/baseline.cardWidth;
 await page.keyboard.press('+');
 await page.waitForFunction(w=>Number(document.querySelector('[aria-label="Select all 2 cards in this stack"]')?.dataset.medallionScale)*40>w*1.03,baseline.controls.stack.w,{timeout:60000,polling:200});
 // Confirm the DOM artwork (SVG as well as image) reconciles with
 // the new wrapper size before sampling the zoomed browser frame.
 await page.waitForFunction(()=>{
  const h=document.querySelector('.pixi-host');
  return ['[aria-label="Select all 2 cards in this stack"]','[data-draw-pile="deck"]','.seneternal-zone-merge[data-merge-seat="0"][data-merge-boundary="1"]'].every(sel=>{
   const n=h?.querySelector(sel),r=n?.getBoundingClientRect(),a=n?.firstElementChild?.getBoundingClientRect();
   return r&&a&&r.width>40&&Math.abs(a.width-r.width)<.15&&Math.abs(a.height-r.height)<.15;
  });
 },null,{timeout:60000,polling:100});
 const zoomed=await read();qualify(zoomed,'OVERHEAD zoomed');
 assert.ok(zoomed.controls.stack.w>baseline.controls.stack.w&&zoomed.controls.draw.w>baseline.controls.draw.w&&zoomed.controls.merge.w>baseline.controls.merge.w,'Every medallion type must grow at actual inward zoom');
 assert.ok(Math.abs(zoomed.controls.stack.w/zoomed.cardWidth-proportionalRatio)<.02);
 await page.keyboard.press('-');
 await page.waitForFunction(w=>Number(document.querySelector('[aria-label="Select all 2 cards in this stack"]')?.dataset.medallionScale)*40<w*1.02,baseline.controls.stack.w,{timeout:60000,polling:200});
 // Validate interaction after changing sizes, through actual pointer and
 // authoritative model rather than invoking application functions.
 await hit(page.locator('[aria-label="Select all 2 cards in this stack"]'));
 await page.waitForFunction(()=>document.querySelector('[aria-label="Select all 2 cards in this stack"]')?.classList.contains('is-held'),null,{timeout:60000,polling:100});
 console.log('PASS actual stack target selects pile at proportional size');
 await page.keyboard.press('Escape');
 const camera=page.getByRole('button',{name:/Camera: .*Switch camera view/});await hit(camera);
 await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.nativePresented==='true',null,{timeout:180000,polling:200});
 await hit(page.getByRole('button',{name:'Seated player view'}));
 await page.waitForFunction(()=>{const draw=document.querySelector('[data-draw-pile="deck"]');if(!draw)return false;const r=draw.getBoundingClientRect();return r.width>30&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;},null,{timeout:120000,polling:200});
 const native=await read();qualify(native,'3D seated proportional');
 const wheel=await host.evaluate(h=>{
  const node=h.querySelector('[data-draw-pile="deck"]'),r=node.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  const canvas=h.querySelector('canvas:not(.seneternal-static-dice-3d)');
  for(const dist of [r.width/2+10,r.width/2+25,r.width/2+45,80,110])for(const [u,v] of [[0,-1],[1,0],[-1,0],[0,1]]){const p={x:x+dist*u,y:y+dist*v};if(document.elementFromPoint(p.x,p.y)===canvas)return p;}
  return null;
 });
 assert.ok(wheel,'Need actual exposed tabletop for native camera wheel');
 await page.mouse.move(wheel.x,wheel.y);await page.mouse.wheel(0,-100);
 await page.waitForFunction(before=>{const n=document.querySelector('[data-draw-pile="deck"]');return n&&n.getBoundingClientRect().width>before+.2;},native.controls.draw.w,{timeout:60000,polling:200});
 const nativeZoomed=await read();qualify(nativeZoomed,'3D zoomed proportional');
 assert.ok(nativeZoomed.controls.draw.w>native.controls.draw.w);
 await hit(page.locator('[data-draw-pile="deck"]'));
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.objects.some(o=>o.id==='deck-card'&&o.zone==='HAND'),null,{timeout:60000,polling:100});
 console.log('PASS actual projected draw target moved deck card into hand');
 const beforeMerge=await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.centerMerges??[]));
 await hit(page.locator('.seneternal-zone-merge[data-merge-seat="0"][data-merge-boundary="1"]'));
 await page.waitForFunction(prior=>JSON.stringify(JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.centerMerges??[])!==prior,beforeMerge,{timeout:60000,polling:100});
 console.log('PASS actual projected merge target updated zone topology');
} catch(error){
 if(page){console.error('Medallion browser diagnostics',JSON.stringify(await page.evaluate(()=>({host:{...document.querySelector('.pixi-host')?.dataset},buttons:[...document.querySelectorAll('.seneternal-stack-count')].map(n=>({label:n.getAttribute('aria-label'),scale:n.dataset.medallionScale,rect:n.getBoundingClientRect().toJSON(),visible:getComputedStyle(n).visibility,art:n.firstElementChild?{box:n.firstElementChild.getBoundingClientRect().toJSON(),style:n.firstElementChild.getAttribute('style'),width:n.firstElementChild.getAttribute('width'),css:getComputedStyle(n.firstElementChild).width}:null})).slice(0,50),text:document.body.innerText.slice(0,600)})).catch(e=>String(e))));
 await page.screenshot({path:'/tmp/seneternal-medallion-zoom-failure.png',timeout:15000}).catch(()=>{});}
 throw error;
}finally{await browser?.close();vite.kill();}
