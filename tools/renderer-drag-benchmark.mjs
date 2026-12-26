// Real UI regression + non-asserted timing evidence, useful on identical
// baseline/candidate browsers. Do not interpret software GPU as production FPS.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {createGame,tcgMatCells,tcgMatWorld} from '../packages/core/src/index.ts';
const port=Number(process.env.SENETERNAL_RENDER_BENCH_PORT||5299),base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser,page;
const summarize=values=>{const v=values.slice().sort((a,b)=>a-b);return {n:v.length,p50:v[Math.floor((v.length-1)*.5)]??null,p95:v[Math.floor((v.length-1)*.95)]??null,max:v.at(-1)??null};};
try{
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:2,reducedMotion:'reduce'});
 const image=base+'/render-bench.svg';
 await page.route('**/render-bench.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" rx="12" fill="#bc7636"/></svg>'}));
 const g=createGame('tcg','local',false),cells=tcgMatCells(0);
 const card=(id,p,s=0,scale=1,order=0)=>({id,kind:'card',name:id,x:p.x,y:p.y,rotation:0,scale,matSeat:s,owner:'local',faceUp:true,color:'#775522',zone:'TABLE',order,faceUrl:image,backUrl:image});
 // 6 unique cards per seat × 12 seats. The target is isolated and
 // not stacked; every other mat also has actual visible art.
 for(let s=0;s<12;s++)for(let i=0;i<6;i++)g.objects.push(card('load-'+s+'-'+i,tcgMatWorld(-190+i*75,-TCG_H(),s),s,1,i));
 function TCG_H(){return 95;}
 const target=cells.find(c=>c.row===2&&c.column===1),hand=cells.find(c=>c.row===3&&c.column===1);
 g.objects.push(card('benchmark-drag',{x:target.x+80,y:target.y},0,1,20),{...card('benchmark-hand',hand),zone:'HAND'});
 await page.addInitScript(g=>{
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'renderer-bench',title:'Renderer benchmark',updated:Date.now(),initial:g,game:g,history:[],seat:0}));
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
  localStorage.setItem('seneternal.hand.hold.view','true');localStorage.setItem('seneternal.selection.auto','false');
  window.__bench={active:false,frames:[],move:[],pending:null};
  addEventListener('pointermove',()=>{if(window.__bench.active&&document.querySelector('.pixi-host')?.dataset.draggingCardId==='benchmark-drag')window.__bench.pending=performance.now();},true);
  let last=performance.now(),lastX=NaN,lastY=NaN;
  const tick=t=>{const z=window.__bench;if(z.active){z.frames.push(t-last);const r=document.querySelector('img[data-game-card-id="benchmark-drag"]')?.getBoundingClientRect();if(r&&z.pending!==null&&(Math.abs(r.x-lastX)>.1||Math.abs(r.y-lastY)>.1)){z.move.push(performance.now()-z.pending);z.pending=null;}if(r){lastX=r.x;lastY=r.y;}}last=t;requestAnimationFrame(tick);};requestAnimationFrame(tick);
 },g);
 await page.goto(base);
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.sceneReady==='0'&&h.dataset.cameraTransform&&document.querySelector('img[data-game-card-id="benchmark-drag"]')?.naturalWidth>0},null,{timeout:120000,polling:200});
 const focus=page.locator('.seneternal-view-choice button[title="Me"]');
 const pointer=async locator=>{
  await locator.waitFor({state:'visible',timeout:120000});
  const point=await locator.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return !el.disabled&&el.contains(document.elementFromPoint(x,y))?{x,y}:null;});
  assert.ok(point,'Actual exposed enabled UI pointer target is required');await page.mouse.click(point.x,point.y);
 };
 // The gold dock may be painted only after the first scene and hand
 // restoration. Its current focus may be a hidden/opponent option.
 // Open the currently displayed selector, then explicitly choose Me.
 await page.locator('.focus-current').waitFor({state:'visible',timeout:120000});
 if(await page.locator('.focus-current').getAttribute('aria-expanded',{timeout:120000})!=='true'){
  await pointer(page.locator('.focus-current'));
  await page.waitForFunction(()=>document.querySelector('.focus-current')?.getAttribute('aria-expanded')==='true',null,{timeout:120000,polling:200});
 }
 await pointer(focus);
 await page.waitForFunction(()=>{const r=document.querySelector('img[data-game-card-id="benchmark-drag"]')?.getBoundingClientRect();return document.querySelector('.pixi-host')?.dataset.tableView==='self'&&r?.width>45&&r.left>0&&r.right<innerWidth&&r.top>0&&r.bottom<innerHeight},null,{timeout:120000,polling:200});
 const measure=async label=>{
  const cardImage=page.locator('img[data-game-card-id="benchmark-drag"]');
  const b=await cardImage.boundingBox();assert.ok(b);const p={x:b.x+b.width*.5,y:b.y+b.height*.4};
  await page.mouse.move(p.x,p.y);
  await page.evaluate(()=>{Object.assign(window.__bench,{active:true,frames:[],move:[],pending:null});});
  await page.mouse.down();await page.mouse.move(p.x-44,p.y+9,{steps:20});
  await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.draggingCardId==='benchmark-drag',null,{timeout:15000,polling:100});
  const moved=await cardImage.boundingBox();assert.ok(moved&&Math.hypot(moved.x-b.x,moved.y-b.y)>15);
  await page.mouse.move(p.x,p.y,{steps:20});await page.mouse.up();
  const result=await page.evaluate(()=>{window.__bench.active=false;return {frames:window.__bench.frames,move:window.__bench.move}});
  console.log('BENCH',label,JSON.stringify({frames:summarize(result.frames),pointerToVisual:summarize(result.move)}));
 };
 await measure('overhead');
 // Reuse an actual native 3D self-view (not the full twelve-mat distant
 // overview), then perform equivalent pointer movement.
 const camera=page.getByRole('button',{name:/Camera: .*Switch camera view/});
 await pointer(camera);
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.nativeScene==='ready'&&h.dataset.nativePresented==='true'&&JSON.parse(h.dataset.nativeAssets||'{}').missing===0;},null,{timeout:180000,polling:200});
 await page.getByRole('button',{name:'Seated player view'}).waitFor({state:'visible',timeout:60000});
 await pointer(page.getByRole('button',{name:'Seated player view'}));
 await page.waitForFunction(()=>{const r=document.querySelector('img[data-game-card-id="benchmark-drag"]')?.getBoundingClientRect();return r?.width>25&&r.left>5&&r.right<innerWidth-5&&r.top>5&&r.bottom<innerHeight-5;},null,{timeout:90000,polling:200});
 await measure('projected');
 const plus=page.getByRole('button',{name:'Increase player score'});
 const score=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0]?.value??0);
 const t=performance.now(),prior=await score();await pointer(plus);await page.waitForFunction(p=>(JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0]?.value??0)>p,prior,{timeout:15000,polling:16});
 console.log('BENCH scoreClickToPersistMs',performance.now()-t);
}catch(error){
 if(page){
  console.error('Renderer benchmark diagnostics',await page.evaluate(()=>({host:{...document.querySelector('.pixi-host')?.dataset},controlPrefs:localStorage.getItem('seneternal.table-control-prefs.v1'),buttons:[...document.querySelectorAll('button')].map(b=>({title:b.title,label:b.getAttribute('aria-label')})).filter(b=>b.title||b.label).slice(0,50),target:document.querySelector('img[data-game-card-id="benchmark-drag"]')?.getBoundingClientRect().toJSON(),text:document.body.innerText.slice(0,600)})).catch(e=>String(e)));
  await page.screenshot({path:process.env.SENETERNAL_RENDER_BENCH_FAILURE||'/tmp/seneternal-render-benchmark-failure.png',timeout:15000}).catch(()=>{});
 }throw error;
}finally{await browser?.close();vite.kill();}
