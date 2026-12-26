import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {chromium} from 'playwright';import {RADIAL_ACTIONS} from '../apps/web/src/lib/radialWheel.ts';
import {createGame,tcgMatCells,tcgDropZone,tcgMatOrigin,viewerTableRotation,BOARD_CENTER,TABLE_APOTHEM,TABLE_VIEW_RADIUS,MIN_TABLE_ZOOM,TCG_MAT_HEIGHT} from '../packages/core/src/index.ts';
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
const suite=process.env.SENETERNAL_BROWSER_SUITE||'all';
const tableDpr=Number(process.env.SENETERNAL_TABLE_DPR||2);
const tablePhase=process.env.SENETERNAL_TABLE_PHASE||'all';
// Measure rendered hit regions, not merely CSS declarations. Zoomed and
// dense anchors must remain distinct on-screen at their projected sizes.
async function assertMedallionPixels(page,view,requiredTypes=[]){
 // Camera scale metadata can update just before Chromium presents an
 // enlarged SVG/image layout. Require the actual visible dimensions to
 // reconcile, not merely the wrapper's style or a camera-ready flag.
 await page.waitForFunction(()=>{
  const host=document.querySelector('.pixi-host');if(!host)return false;
  const visible=[...host.querySelectorAll('.seneternal-stack-count')].filter(n=>getComputedStyle(n).visibility==='visible'&&getComputedStyle(n).display!=='none');
  return visible.length>0&&visible.every(n=>{
   const r=n.getBoundingClientRect(),a=n.firstElementChild?.getBoundingClientRect(),scale=Number(n.dataset.medallionScale),expected=Math.round(Math.max(24,Math.min(Math.max(40,Math.min(220,Math.min(host.clientWidth,host.clientHeight)/3)),40*scale))*10)/10;
   return a&&Number.isFinite(expected)&&Math.abs(r.width-expected)<.15&&Math.abs(r.height-expected)<.15&&Math.abs(a.width-expected)<.15&&Math.abs(a.height-expected)<.15;
  });
 },null,{timeout:60000,polling:150});
 const details=await page.locator('.pixi-host').evaluate(host=>{
   const frame=host.getBoundingClientRect();
   return [...host.querySelectorAll('.seneternal-stack-count')].map(n=>{
     const b=n.getBoundingClientRect(),style=getComputedStyle(n),art=n.firstElementChild?.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
     const onScreen=x>=Math.max(0,frame.left)+b.width/2&&y>=Math.max(0,frame.top)+b.height/2&&x<=Math.min(innerWidth,frame.right)-b.width/2&&y<=Math.min(innerHeight,frame.bottom)-b.height/2;
     const scale=Number(n.dataset.medallionScale),expected=Math.round(Math.max(24,Math.min(Math.max(40,Math.min(220,Math.min(host.clientWidth,host.clientHeight)/3)),40*scale))*10)/10;
     return {kind:n.dataset.drawPile?'draw':n.dataset.mergeSeat!==undefined?'merge':'stack',x,y,scale,expected,w:b.width,h:b.height,artW:art?.width,artH:art?.height,direct:n.parentElement===host,visible:style.visibility==='visible'&&style.display!=='none',onScreen,enabled:!n.disabled&&style.pointerEvents!=='none',
       target:[[0,0],[0,-.3],[0,.3],[.3,0],[-.3,0]].some(([dx,dy])=>document.elementFromPoint(x+dx*b.width,y+dy*b.height)?.closest('.seneternal-stack-count')===n)};
   });
 });
 const visible=details.filter(n=>n.visible);
 assert.ok(visible.length>0,view+': expected visible medallions');
 assert.ok(visible.every(n=>n.direct&&Number.isFinite(n.expected)&&Math.abs(n.w-n.expected)<.15&&Math.abs(n.h-n.expected)<.15&&Math.abs(n.artW-n.expected)<.15&&Math.abs(n.artH-n.expected)<.15),view+': '+JSON.stringify(visible));
 const onscreen=visible.filter(n=>n.onScreen);
 for(const [i,p] of onscreen.entries())assert.ok(onscreen.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=(p.w+q.w)/2-.15),view+': overlapping controls '+JSON.stringify(onscreen));
 const usable=onscreen.filter(n=>n.enabled);
 assert.ok(usable.some(n=>n.target),view+': no targetable actual medallion '+JSON.stringify(usable));
 for(const type of new Set([...requiredTypes,...usable.map(n=>n.kind)]))assert.ok(usable.some(n=>n.kind===type&&n.target),view+': no targetable '+type+' medallion '+JSON.stringify(usable));
 console.log('PASS: '+view+' actual proportional artwork and hit areas, '+onscreen.length+' non-overlapping on-screen controls');
 return usable;
}

assert.ok(['all','transfers','interactions'].includes(tablePhase),'Unknown tabletop benchmark phase');
assert.ok(tablePhase==='all'||suite==='table','Tabletop phase requires the dedicated table suite');
assert.ok([1,2].includes(tableDpr),'Unsupported tabletop benchmark DPR');
assert.ok(['all','controls','table','flight','deck','camera'].includes(suite),'Unknown browser suite');
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:5173/test-fixtures/controls.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:process.env.SENETERNAL_HEADFUL!=='1',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 if(suite==='all'||suite==='controls'){
 const page=await browser.newPage({viewport:{width:800,height:720},reducedMotion:'reduce'});
 page.on('pageerror',e=>console.error('Browser error:',e));
 await page.goto('http://127.0.0.1:5173/test-fixtures/controls.html');
 await page.waitForFunction(()=>!!window.controlTest,{},{timeout:30000});
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const action=RADIAL_ACTIONS[i][j].id,angle=(90+i*60+j*20+10)*Math.PI/180;
  const x=320+Math.sin(angle)*120,y=105-Math.cos(angle)*120;
  for(let pass=0;pass<10;pass++){
   await page.evaluate(a=>window.controlTest.reset(a),action);
   const before=await page.evaluate(()=>window.controlTest.read());
   await page.mouse.move(x,y);
   if(pass===0){await page.mouse.down();await page.waitForFunction(()=>window.controlTest.read().tip===true);await page.mouse.up();}
   else await page.mouse.click(x,y);
   await page.waitForFunction(n=>window.controlTest.read().count===n,before.count+1,{timeout:3000});
   const out=await page.evaluate(()=>window.controlTest.read());assert.equal(out.last,action);assert.equal(out.error,'');
   for(const card of out.objects){
    if(action==='rotate-cw')assert.equal(card.rotation,45);
    if(action==='rotate-ccw')assert.equal(card.rotation,315);
    if(action==='tap-toggle')assert.equal(card.rotation,90);
    if(action==='flip')assert.equal(card.faceUp,false);
    if(action==='reveal')assert.equal(card.faceUp,true);
    if(action==='scale-smaller')assert.equal(card.scale,.5);
    if(action==='scale-original')assert.equal(card.scale,1);
    if(action==='scale-bigger')assert.equal(card.scale,1.5);
   }
   if(action==='shuffle')assert.deepEqual(out.objects.map(c=>c.order).sort(),before.objects.map(c=>c.order).sort());
  }
  console.log('PASS: '+action+' actual pointer presses 10/10');
 }
 // Test actual pointer gestures and all nine additional controls.
 await page.mouse.click(320,105);
 await page.waitForFunction(()=>window.controlTest.read().placement.collapsed===true);
 await page.mouse.click(320,105);
 await page.waitForFunction(()=>window.controlTest.read().placement.collapsed===false);
 await page.mouse.dblclick(320,105);
 await page.waitForFunction(()=>window.controlTest.read().settings===1);
 assert.equal((await page.evaluate(()=>window.controlTest.read())).placement.collapsed,false);
 const dragRadial=async(x,y,tx,ty)=>{
   await page.mouse.move(x,y);await page.mouse.down();
   await page.waitForFunction(()=>window.controlTest.read().alpha<.8);
   await page.mouse.move(tx,ty,{steps:8});await page.mouse.up();
 };
 await dragRadial(320,105,320,185);
 await page.waitForFunction(()=>window.controlTest.read().top===true);
 assert.equal((await page.evaluate(()=>window.controlTest.read())).placement.docked,false);
 const upper=['view-me','view-single','view-multiple','game-play','game-pause','game-exit','users-mute','users-manage','users-chat'];
 for(let i=0;i<upper.length;i++){
   const angle=(280+i*20)*Math.PI/180;
   const hub=await page.evaluate(()=>window.controlTest.read());
   await page.mouse.move(hub.x+Math.sin(angle)*120,hub.y-Math.cos(angle)*120);
   await page.waitForFunction(()=>window.controlTest.read().tip===true,{},{timeout:3000});
   await page.mouse.down();await page.mouse.up();
   try{await page.waitForFunction(a=>window.controlTest.read().tableAction===a,upper[i],{timeout:3000});}catch(error){console.error('Upper action failed:',upper[i],await page.evaluate(()=>window.controlTest.read()));throw error;}
   console.log('PASS: upper radial '+upper[i]);
 }
 await dragRadial(320,185,450,105);
 await page.waitForFunction(()=>window.controlTest.read().placement.docked&&!window.controlTest.read().top&&window.controlTest.read().x===450);
 assert.equal((await page.evaluate(()=>window.controlTest.read())).x,450);
 await dragRadial(450,105,330,105);
 await page.waitForFunction(()=>window.controlTest.read().x===320);
 assert.deepEqual((await page.evaluate(()=>window.controlTest.read())).dockChanges,[false,true]);
 console.log('PASS: hub click, double click, ghost hold, full fan, nine upper actions, bottom slide and strong center docking');
 // Edge clearance is tested with real pointer presses, then animation enabled.
 await page.evaluate(()=>window.controlTest.enableEdgeFit());
 await dragRadial(320,105,320,185);
 await page.waitForFunction(()=>window.controlTest.read().top===true);
 const free=await page.evaluate(()=>window.controlTest.read());
 await page.mouse.click(free.x,free.y);
 await page.waitForFunction(()=>window.controlTest.read().placement.collapsed);
 await dragRadial(free.x,free.y,24,24);
 await page.waitForFunction(()=>{const r=window.controlTest.read();return r.placement.collapsed&&Math.abs(r.x-56)<.01&&Math.abs(r.y-56)<.01;});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.mouse.click(56,56);
 await page.waitForFunction(()=>{const r=window.controlTest.read();return r.x>56&&r.x<158&&r.placement.collapsed;});
 await page.waitForFunction(()=>{const r=window.controlTest.read();return !r.placement.collapsed&&Math.abs(r.x-158)<.01&&Math.abs(r.y-158)<.01;});
 await page.mouse.click(158,158);
 await page.waitForFunction(()=>{const r=window.controlTest.read();return r.placement.collapsed&&Math.abs(r.x-56)<.01&&Math.abs(r.y-56)<.01;});
 console.log('PASS: corner opening pushes the hub inward before revealing the full radial, collapse restores the anchor');
 const card=page.getByRole('button',{name:/Reveal Gesture Test/});await card.waitFor({state:'visible'});
 for(let i=0;i<10;i++){
  const bounds=await card.boundingBox();await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await page.mouse.down();
  await page.getByRole('dialog',{name:/Enlarged Gesture Test/}).waitFor({state:'visible',timeout:3000});await page.mouse.up();
  await page.keyboard.press('Escape');await page.getByRole('dialog',{name:/Enlarged Gesture Test/}).waitFor({state:'detached',timeout:3000});
 }
 console.log('PASS: deckbuilder stationary hold to fullscreen and dismiss 10/10');
 await page.goto('http://127.0.0.1:5173/test-fixtures/controls.html?compact=1');
 await page.waitForFunction(()=>!!window.controlTest);
 const compact=await page.evaluate(()=>window.controlTest.read());assert.ok(Math.abs(compact.hub-34)<.1);assert.equal(compact.centerText,0);
 await page.mouse.click(320,105);await page.waitForFunction(()=>window.controlTest.read().placement.collapsed);
 await page.mouse.click(320,105);await page.waitForFunction(()=>!window.controlTest.read().placement.collapsed);
 console.log('PASS: playmat-sized radial hub, exact centered text, click collapse and expand');
 // Run the actual deckbuilder with real pointer capture and production
 // styles, checking that the release never changes the live geometry.
 const splitPage=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
 splitPage.on('pageerror',e=>console.error('Deckbuilder browser error:',e));
 splitPage.on('console',m=>{if(m.type()==='error')console.error('Deckbuilder console:',m.text());});
 splitPage.on('requestfailed',req=>{if(req.url().includes('wasm')||req.url().includes('wasmoon')||req.url().includes('deckRules'))console.error('Lua resource failed:',req.url(),req.failure());});
 await splitPage.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5173/')?route.continue():route.abort());
 await splitPage.addInitScript(()=>{
  if(localStorage.getItem('seneternal.deck-workspace.v1'))return;
  const card={id:'lua-copy-test',game:'lorcana',name:'Lua Copy Test',set:'Fixture',number:'1',type:'Character',types:['Character'],colors:['Amber'],attributes:{},legalities:{},text:'',cost:'1',rarity:'Common',image:''};
  localStorage.setItem('seneternal.deck-workspace.v1',JSON.stringify([{id:'lua-rule-fixture',game:'lorcana',name:'Lua rule fixture',format:'Core',description:'',tags:['Tournament'],updated:Date.now(),rulesLua:'',entries:[{card,quantity:1,section:'Main',owned:0,notes:'',tags:[]}]}]));
  localStorage.setItem('seneternal.deck-active.v1','lua-rule-fixture');
 });
 await splitPage.goto('http://127.0.0.1:5173/test-fixtures/deck-resize.html');
 const splitter=splitPage.getByRole('button',{name:'Resize Deck Panel'});
 await splitter.waitFor({state:'visible'});
 const measure=()=>splitPage.evaluate(()=>{
  const split=document.querySelector('.tcgb-split'),deck=split.querySelector('.tcgb-deck'),rail=split.querySelector('.tcgb-deck-rail');
  const d=deck.getBoundingClientRect(),r=rail.getBoundingClientRect(),view=deck.querySelector('.tcgb-deck-view summary'),name=deck.querySelector('.tcgb-deck-name input');
  const controls=[...deck.querySelectorAll('.tcgb-deckhead input,.tcgb-deckhead select,.tcgb-deckhead summary,.tcgb-deckhead button,.tcgb-actions button')].filter(e=>e.getClientRects().length);
  return {left:r.left,width:d.width,viewHeight:view.getBoundingClientRect().height,nameHeight:name.getBoundingClientRect().height,overflow:controls.filter(e=>{const b=e.getBoundingClientRect();return b.left<d.left-1||b.right>d.right+1;}).map(e=>e.outerHTML.slice(0,120))};
 });
 for(const width of [1280,390]){
  await splitPage.setViewportSize({width,height:800});
  for(const share of [.48,.72,.36,.94,.5]){
   const bounds=await splitter.boundingBox(),workspace=await splitPage.locator('.tcgb-split').boundingBox();assert.ok(bounds&&workspace);
   const railX=bounds.x+bounds.width/2,railY=bounds.y+bounds.height/2;
   const x=workspace.x+9+(workspace.width-18)*(1-share);
   await splitPage.mouse.move(railX,railY);await splitPage.mouse.down();await splitPage.mouse.move(x,railY,{steps:8});
   await splitPage.waitForFunction(x=>Math.abs(document.querySelector('.tcgb-deck-rail').getBoundingClientRect().left+9-x)<1.5,x,{timeout:5000});
   const live=await measure();await splitPage.mouse.up();const released=await measure();
   assert.ok(Math.abs(live.width-released.width)<1,'Deck width changed on pointer release');
   assert.ok(Math.abs(live.left-released.left)<1,'Divider snapped after pointer release');
   assert.ok(Math.abs(released.viewHeight-released.nameHeight)<1,'Deck View and Deck Name heights differ');
   assert.deepEqual(released.overflow,[],'Deck controls overflow panel at '+width+'px share '+share);
  }
 }
 console.log('PASS: 10 real divider drags, exact release geometry and bounded deck controls on desktop/mobile');
 // Verify the real Lua worker, import, immediate save, validation and reload.
 await splitPage.setViewportSize({width:1280,height:800});
 await splitPage.getByRole('button',{name:'Rules',exact:true}).click();
 const editor=splitPage.getByRole('textbox',{name:'Deck rule Lua'});
 const waitLuaStatus=async(status)=>{
  try{await splitPage.getByRole('dialog',{name:'Deck Rules',exact:true}).getByText('Validation: '+status,{exact:true}).waitFor({timeout:25000});}
  catch(error){console.error('Lua validation diagnostics',await splitPage.evaluate(()=>({dialog:document.querySelector('.tcgb-rules-pane')?.innerText,ruleStatus:[...document.querySelectorAll('.tcgb-deckhead span')].map(x=>x.textContent),script:document.querySelector('textarea[aria-label="Deck rule Lua"]')?.value,location:location.href})));throw error;}
 };
 const invalid='report("error","Imported rule is active")';
 await splitPage.getByLabel('Import Lua file').setInputFiles({name:'test.lua',mimeType:'text/plain',buffer:Buffer.from(invalid)});
 await splitPage.waitForFunction(source=>document.querySelector('textarea[aria-label="Deck rule Lua"]')?.value===source,invalid);
 await waitLuaStatus('invalid');
 await splitPage.getByRole('dialog',{name:'Deck Rules',exact:true}).getByText('Imported rule is active',{exact:true}).waitFor();
 const valid='report("notice","Edited rule is active")';
 await editor.fill(valid);
 await waitLuaStatus('valid');
 await splitPage.getByRole('dialog',{name:'Deck Rules',exact:true}).getByText('Edited rule is active',{exact:true}).waitFor();
 const persisted=await splitPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.deck-workspace.v1')||'[]').some(d=>d.rulesLua==='report("notice","Edited rule is active")'));
 assert.ok(persisted,'Lua changes must persist immediately without closing the editor');
 await splitPage.reload();await splitter.waitFor({state:'visible'});await splitter.click();
 await splitPage.getByRole('button',{name:'Rules',exact:true}).click();
 assert.equal(await editor.inputValue(),valid);
 await waitLuaStatus('valid');
 console.log('PASS: actual Lua import, immediate validation, autosave and reload');
 const copyRule='for _, e in ipairs(deck.entries) do if e.quantity > 1 then report("constraint","Maximum one copy") end end';
 await splitPage.getByLabel('Import Lua file').setInputFiles({name:'copy-limit.lua',mimeType:'text/plain',buffer:Buffer.from(copyRule)});
 await waitLuaStatus('valid');
 await splitPage.getByRole('button',{name:'Close deck rules'}).click();
 const cardArticle=splitPage.locator('.tcgb-owned-gallery article[aria-label="Lua Copy Test"]');
 await cardArticle.hover();
 await cardArticle.getByRole('button',{name:'Add one Lua Copy Test'}).click();
 await splitPage.getByText('Rule blocked: Maximum one copy',{exact:true}).waitFor({timeout:30000});
 assert.equal(await splitPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.deck-workspace.v1')).find(d=>d.id==='lua-rule-fixture').entries[0].quantity),1);
 console.log('PASS: uploaded Lua copy limit rejects an actual addition and preserves the saved deck');
 await splitPage.close();
 }
 if(suite==='all'||suite==='table'){
 // Exercise the real application, not the isolated controls fixture.
 // Tear down the previous software-rendered WebGL context before opening
 // the full table. Concurrent renderers starve pointer delivery in CI.
 await browser.close();
 browser=await chromium.launch({headless:process.env.SENETERNAL_HEADFUL!=='1',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const tableStarted=performance.now();
 const roundTimings=[];
 const handPage=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:tableDpr,reducedMotion:'reduce'});
 handPage.on('pageerror',e=>console.error('Held-hand browser error:',e));
 handPage.on('console',m=>{if(m.type()==='error')console.error('Held-hand console:',m.text());});
 handPage.setDefaultTimeout(60000);
 const handGame=createGame('tcg','local',false);
 const cells=tcgMatCells(0),handCell=cells.find(c=>c.row===3&&c.column===1),playCell=cells.find(c=>c.row===1&&c.column===1);
 const image='http://127.0.0.1:5173/hand-smoke.svg';
 handGame.objects=[
  {id:'hand-smoke-card',kind:'card',name:'Held Placement Test',x:handCell.x,y:handCell.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'HAND',owner:'local',order:1,matSeat:0,faceUrl:image},
  {id:'placement-target',kind:'card',name:'Placement Target',x:playCell.x,y:playCell.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'TABLE',owner:'local',order:2,matSeat:0,faceUrl:image},
  {id:'play00-target',kind:'card',name:'Play 00 Target',x:handCell.x,y:handCell.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'TABLE',owner:'local',order:3,matSeat:0,faceUrl:image}
 ];
 await handPage.route('**/hand-smoke.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="124" height="176"><rect width="124" height="176" fill="#376653"/></svg>'}));
 await handPage.addInitScript(game=>{
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'held-hand-smoke',title:'Held Hand',updated:Date.now(),initial:game,game,history:[],seat:0}));
  localStorage.setItem('seneternal.hand.hold.view','true');
  // Legacy contradictory preferences must migrate automatically: held hand
  // alone enables Play 00. Do not pre-enable the obsolete separate switch.
  localStorage.setItem('seneternal.hand.play00','false');
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
  localStorage.setItem('seneternal.selection.auto','false');
 },handGame);
 await handPage.goto('http://127.0.0.1:5173/');
 const handCard=handPage.getByRole('button',{name:'Hand card Held Placement Test',exact:true});
 // The 2x headful software GPU can take longer to initialize than a normal
 // browser. Retain the same required visible card and scene assertions.
 try{await handCard.waitFor({state:'visible',timeout:120000});}
 catch(error){
  const diagnostics=await handPage.evaluate(()=>({ready:document.readyState,visibility:document.visibilityState,host:document.querySelector('.pixi-host')?.outerHTML.slice(0,1200),hand:document.querySelector('.seneternal-held-hand')?.outerHTML.slice(0,1800),body:document.body.innerText.slice(0,800),stored:!!localStorage.getItem('seneternal.last-play-session.v1')}));
  await mkdir('ci-diagnostics',{recursive:true});await writeFile('ci-diagnostics/held-hand-startup-failure.json',JSON.stringify(diagnostics,null,2));console.error('Held hand startup:',diagnostics);throw error;
 }
 const sentinel=handPage.locator('img[alt="Placement Target"]');
 const focus=handPage.locator('.seneternal-view-choice button[title="Me"]');
 // The fan can render before the Pixi scene exists. Wait for the actual
 // canvas and artwork, then issue focus; otherwise startup races the click.
 await handPage.waitForFunction(()=>!!document.querySelector('.pixi-host canvas')&&!!document.querySelector('.pixi-host')?.dataset.cameraTransform&&!!document.querySelector('img[data-game-card-id="placement-target"]'),null,{timeout:120000,polling:250});
 assert.equal(await handPage.locator('.pixi-host').getAttribute('data-scene-ready'),'0','First visible scene must include the authoritative initial snapshot');
 // The focus button is not a navigation control. Use real pointer clicks
 // without Playwright's unrelated scheduled-navigation wait.
 const clickFocus=async()=>{await focus.waitFor({state:'visible'});const b=await focus.boundingBox();assert.ok(b);await handPage.mouse.click(b.x+b.width/2,b.y+b.height/2);};
 try{
  await focus.waitFor({state:'visible'});
  if(await focus.getAttribute('aria-expanded')!=='true'){await clickFocus();await handPage.waitForFunction(()=>document.querySelector('.focus-current')?.getAttribute('aria-expanded')==='true',null,{polling:200});}
  await clickFocus();
  await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='self'&&document.querySelector('.focus-current')?.getAttribute('aria-expanded')==='false',null,{polling:200});
  await sentinel.waitFor({state:'visible',timeout:60000});
 }catch(e){
  console.error('Hand fixture focus initialization',await handPage.evaluate(()=>({mode:localStorage.getItem('seneternal.table-control-prefs.v1'),view:document.querySelector('.pixi-host')?.dataset.tableView,controls:[...document.querySelectorAll('.seneternal-view-choice button')].map(b=>({label:b.getAttribute('aria-label'),expanded:b.getAttribute('aria-expanded'),hidden:b.getAttribute('aria-hidden')})),text:document.body.innerText.slice(0,2000)})));
  throw e;
 }
 const host=handPage.locator('.pixi-host');
 // Find a real, unobstructed point on the current card, including the
 // partially clipped fan. Do not reuse a stale pre-camera/hover rectangle.
 const aimHeldCard=async()=>{
  const deadline=Date.now()+60000;
  let lastHit;
  do{
  const point=await handCard.evaluate(el=>{
   const b=el.getBoundingClientRect();
   const h=el.closest('.pixi-host').getBoundingClientRect();
   const left=Math.max(0,b.left,h.left),right=Math.min(innerWidth,b.right,h.right);
   const top=Math.max(0,b.top,h.top),bottom=Math.min(innerHeight,b.bottom,h.bottom);
   for(const fy of [.75,.5,.25,.9,.1])for(const fx of [.5,.35,.65,.2,.8]){
    const x=left+(right-left)*fx,y=top+(bottom-top)*fy;
    if(right>left&&bottom>top&&document.elementFromPoint(x,y)?.closest('.seneternal-held-card')===el)return {x,y};
   }
   return null;
  });
  if(point){
   await handPage.mouse.move(point.x,point.y);
   lastHit=await handPage.evaluate(({x,y})=>{const hit=document.elementFromPoint(x,y);return {id:hit?.closest('.seneternal-held-card')?.dataset.gameCardId,hit:hit?.outerHTML.slice(0,300)};},point);
   if(lastHit.id==='hand-smoke-card')return point;
  }
  await handPage.waitForTimeout(100);
  }while(Date.now()<deadline);
  throw Error('No stable exposed held card pointer target: '+JSON.stringify(lastHit));
 };
 // Wait for actual camera rendering to settle, rather than sleeping an
 // assumed amount of wall time on a software-rendered CI runner.
 const settled=await handPage.waitForFunction(()=>{
   const node=document.querySelector('.pixi-host'),image=document.querySelector('img[alt="Placement Target"]');
   const transform=node?.dataset.cameraTransform;
   if(!transform||!image)return false;
   const b=image.getBoundingClientRect(),key=[...transform.split(',').map(Number),b.x,b.y,b.width,b.height].map(n=>Math.round(n*100)/100).join('|');
   // Do not mistake the initial full-table camera for completed self-focus.
   if(node.dataset.tableView!=='self'||b.width<45||b.height<60||b.x<0||b.y<0||b.right>innerWidth||b.bottom>innerHeight){window.__heldCameraSample=null;return false;}
   const previous=window.__heldCameraSample;
   if(!previous||previous.key!==key){window.__heldCameraSample={key,at:performance.now()};return false;}
   return performance.now()-previous.at>=500;
 },null,{timeout:60000,polling:250});await settled.dispose();
 await aimHeldCard();
 const before=await sentinel.boundingBox();assert.ok(before&&before.width>45);
 const cameraBefore=await host.getAttribute('data-camera-transform');assert.ok(cameraBefore);
 // Aim at a genuinely vacant spot in the SAME play row, not the
 // sentinel's occupied stack. This independently tests card transfer.
 const target={x:before.x+before.width*2.1,y:before.y+before.height/2};
 assert.ok(target.y>0&&target.y<870);
 await handPage.mouse.down();
 await handPage.mouse.move(target.x,target.y,{steps:18});
 await handPage.locator('.seneternal-held-drag-ghost').waitFor({state:'visible',timeout:5000});
 assert.equal(await handPage.locator('.pixi-host').evaluate(el=>el.classList.contains('is-panning')),false);
 const during=await sentinel.boundingBox();
 const cameraDuring=await host.getAttribute('data-camera-transform');
 assert.equal(cameraDuring,cameraBefore,'Rendered camera transform must stay fixed throughout the hand-card drag');
 assert.ok(during&&Math.hypot(during.x-before.x,during.y-before.y)<1.5,'Tabletop artwork must stay fixed throughout the hand-card drag: '+JSON.stringify({before,during,cameraBefore,cameraDuring}));
 await handPage.mouse.up();
 await handPage.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.find(c=>c.id==='hand-smoke-card').zone==='TABLE',{}, {timeout:10000});
 await handCard.waitFor({state:'detached'});
 const placed=await handPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.find(c=>c.id==='hand-smoke-card'));
 assert.equal(placed.id,'hand-smoke-card');assert.equal(placed.zone,'TABLE');
 assert.ok(Math.hypot(placed.x-playCell.x,placed.y-playCell.y)<150,'Hand card must land on intended playmat region');
 console.log('PASS: real held-card drag places the original game object on the playmat without moving camera');
 // Use timer polling instead of animation-frame polling: headful high-DPR
 // software rendering can starve rAF while persisted game state is already correct.
 const readZone=zone=>handPage.waitForFunction(zone=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.some(c=>c.id==='hand-smoke-card'&&c.zone===zone),zone,{timeout:90000,polling:150});
 const rail=handPage.locator('.seneternal-hand-drop-rail');
 const tableCard=handPage.locator('img[data-game-card-id="hand-smoke-card"]');
 // The full deployment suite still runs every assertion sequentially.
 // High-DPR qualification may run the same transfer and interaction
 // sections in parallel, each with its own real initial placement.
 if(tablePhase!=='interactions'){
 for(let round=0;round<10;round++){
  const roundStarted=performance.now();
  // Persisted state can advance before Pixi has finished rebuilding
  // the corresponding scene. Require that exact scene revision AND
  // decoded, visible artwork; do not substitute a synthetic hit target.
  try{
   await handPage.waitForFunction(()=>{
    const game=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game;
    const host=document.querySelector('.pixi-host'),img=host?.querySelector('img[data-game-card-id="hand-smoke-card"]');
    return game?.objects.some(o=>o.id==='hand-smoke-card'&&o.zone==='TABLE')&&host?.dataset.sceneReady===String(game.seq)&&img?.complete&&img.naturalWidth>0&&getComputedStyle(img).display!=='none'&&img.getBoundingClientRect().width>0;
   },null,{timeout:90000,polling:150});
  }catch(error){
   const diagnostics=await handPage.evaluate(()=>{const host=document.querySelector('.pixi-host'),img=host?.querySelector('img[data-game-card-id="hand-smoke-card"]');return {scene:host?.dataset.sceneReady,game:JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.seq,img:img?{src:img.src,complete:img.complete,naturalWidth:img.naturalWidth,display:img.style.display,rect:img.getBoundingClientRect().toJSON()}:null};});
   await mkdir('ci-diagnostics',{recursive:true});await writeFile('ci-diagnostics/hand-artwork-failure.json',JSON.stringify(diagnostics,null,2));
   console.error('Hand artwork qualification failure:',diagnostics);throw error;
  }
  const tb=await tableCard.boundingBox(),hb=await rail.boundingBox();assert.ok(tb&&hb);
  const start={x:tb.x+tb.width/2,y:tb.y+tb.height/2};
  const end={x:hb.x+hb.width/2,y:hb.y+hb.height/2};
  const fixed=await host.getAttribute('data-camera-transform');
  await handPage.mouse.move(start.x,start.y);await handPage.mouse.down();
  // Exercise a deliberate slow press once, too: inspection must not
  // permanently consume a subsequent card movement.
  if(round===0)await handPage.waitForTimeout(1300);
  await handPage.mouse.move(end.x,end.y,{steps:8});
  try{
   await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.draggingCardId==='hand-smoke-card',null,{polling:100,timeout:15000});
   await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.classList.contains('is-hand-drop-target'),null,{polling:100,timeout:15000});
  }catch(error){
   console.error('Hand return gesture diagnostics',await handPage.evaluate(({x,y})=>({pointerTarget:document.elementFromPoint(x,y)?.outerHTML.slice(0,400),dragging:document.querySelector('.pixi-host')?.dataset.draggingCardId,hostClass:document.querySelector('.pixi-host')?.className,peek:!!document.querySelector('.seneternal-full-card-peek'),rail:document.querySelector('.seneternal-hand-drop-rail')?.getBoundingClientRect().toJSON(),end:{x,y}}),end));
   throw error;
  }
  assert.equal(await host.getAttribute('data-camera-transform'),fixed,'Camera moved during return to hand');
  await handPage.mouse.up();try{await readZone('HAND');}catch(error){console.error('Return to hand failed',await handPage.evaluate(()=>({objects:JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.map(o=>({id:o.id,zone:o.zone,x:o.x,y:o.y,owner:o.owner})),text:document.body.innerText.slice(-1800)})));throw error;}await handCard.waitFor({state:'visible'});
  await aimHeldCard();
  const beforeOut=await host.getAttribute('data-camera-transform');
  const play00=round%2===0;
  const anchor=await handPage.locator('img[data-game-card-id="play00-target"]').boundingBox();assert.ok(anchor);
  const destination=play00?{x:anchor.x+anchor.width*2.1,y:anchor.y+anchor.height/2}:target;
  await handPage.mouse.down();await handPage.mouse.move(destination.x,destination.y,{steps:8});
  await handPage.locator('.seneternal-held-drag-ghost').waitFor({state:'visible',timeout:5000});
  assert.equal(await host.getAttribute('data-camera-transform'),beforeOut,'Camera moved during hand release');
  await handPage.mouse.up();await readZone('TABLE');await handCard.waitFor({state:'detached'});
  const landed=await handPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.find(c=>c.id==='hand-smoke-card'));
  if(play00){assert.equal(tcgDropZone(landed.x,landed.y,0,true)?.row,3,'Held card must remain in Play 00, not snap back or land in another row');assert.equal(landed.zone,'TABLE');}
  roundTimings.push(Number((performance.now()-roundStarted).toFixed(3)));
  console.log('PASS: real card hand-to-'+(play00?'Play 00':'play')+' and play-to-hand round trip '+(round+1)+'/10');
 }

 const transferTiming={dpr:tableDpr,viewport:{width:1280,height:900},roundTimings,elapsedMs:Number((performance.now()-tableStarted).toFixed(3))};
 console.log('CI_TABLE_TRANSFER_TIMING '+JSON.stringify(transferTiming));
 await mkdir('ci-diagnostics',{recursive:true});
 await writeFile('ci-diagnostics/table-transfer-timing.json',JSON.stringify(transferTiming,null,2));
 }
 if(tablePhase!=='transfers'){
 // Real double-click focus from overview, using world-space positions
 // transformed by the actual rendered camera. Use empty row centers.
 // A mode label can change before its queued requestAnimationFrame camera
 // update. Wait for the expected geometry, not merely a stationary sample
 // of the previous camera. The self framing was observed on the actual
 // rendered canvas before the drag; overview is the core fit formula.
 const selfTransform=cameraBefore.split(',').map(Number);
 assert.equal(selfTransform.length,4);
 assert.ok(selfTransform.every(Number.isFinite));
 const settleCamera=async(mode)=>{
  const deadline=performance.now()+120000;
  let prior=null,stableAt=0,last=null,settled=false;
  while(performance.now()<deadline){
   last=await handPage.evaluate(({mode,selfTransform,center,radius,minZoom})=>{
    const host=document.querySelector('.pixi-host'),raw=host?.dataset.cameraTransform;
    if(!raw||host.dataset.tableView!==mode||host.classList.contains('is-panning'))return {matches:false,raw,view:host?.dataset.tableView};
    const actual=raw.split(',').map(Number);
    const scale=Math.min(host.clientWidth/(radius*2),host.clientHeight/(radius*2))*minZoom;
    const expected=mode==='self'?selfTransform:[host.clientWidth/2-center*scale,host.clientHeight/2-center*scale,scale,scale];
    return {matches:actual.length===4&&actual.every((v,i)=>Number.isFinite(v)&&Math.abs(v-expected[i])<=(i<2?0.5:0.0001)),raw,view:host.dataset.tableView,expected};
   },{mode,selfTransform,center:BOARD_CENTER,radius:TABLE_VIEW_RADIUS,minZoom:MIN_TABLE_ZOOM});
   const now=performance.now();
   if(!last.matches){prior=null;stableAt=0;}
   else if(prior!==last.raw){prior=last.raw;stableAt=now;}
   else if(now-stableAt>=500){settled=true;break;}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.ok(settled,'Camera did not settle to exact expected geometry: '+JSON.stringify({mode,last}));
  console.log('FOCUS camera settled:',mode,await host.getAttribute('data-camera-transform'));
 };
 const overview=async()=>{
  // Complete the prior self-focus before asking the app to leave it.
  if(await host.getAttribute('data-table-view')==='self')await settleCamera('self');
  await handPage.keyboard.press('0');
  await settleCamera('overview');
 };
 // Diagnostic observations only: do not synthesize app state, alter the
 // click threshold, retry failures, or relax any focus assertions.
 await handPage.evaluate(()=>{
  window.__focusEvents=[];
  for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','dblclick','wheel']){
   window.addEventListener(type,e=>{
    const target=e.target,host=document.querySelector('.pixi-host');
    window.__focusEvents.push({type,at:performance.now(),eventTime:e.timeStamp,x:e.clientX,y:e.clientY,
     target:target?.tagName,classes:target?.getAttribute?.('class'),pointerId:e.pointerId,
     ancestor:target?.parentElement?.className?.toString().slice(0,160),deltaY:e.type==='wheel'?e.deltaY:undefined,
     view:host?.dataset.tableView,transform:host?.dataset.cameraTransform});
    if(window.__focusEvents.length>40)window.__focusEvents.shift();
   },{capture:true,passive:true});
  }
 });
 const canvasSelector='.pixi-host canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)';
 // A projected center may be covered by an HTML overlay. The real focus
 // handler only accepts the Pixi canvas, not SPAN/TD or other DOM targets.
 // Choose an exposed point on the SAME intended seat/nameplate before
 // issuing exactly one real double-click. Never hide UI or force an event.
 const cellPoints=cell=>{
  const offsets=[[0,0],[.25,0],[-.25,0],[0,.22],[0,-.22],[.35,.22],[-.35,.22],[.35,-.22],[-.35,-.22]];
  return offsets.map(([u,v])=>({x:cell.x+u*cell.width*Math.cos(cell.angle)-v*cell.height*Math.sin(cell.angle),y:cell.y+u*cell.width*Math.sin(cell.angle)+v*cell.height*Math.cos(cell.angle)}));
 };
 const matPoints=(seat,preferred)=>{
  const cells=tcgMatCells(seat).filter(c=>c.column===1);
  const ordered=[...cells].sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y));
  return [preferred,...ordered.flatMap(cellPoints)];
 };
 const clickWorld=async(world,candidates=[world])=>{
  const rect=await handPage.locator(canvasSelector).boundingBox();assert.ok(rect);
  const transform=await host.getAttribute('data-camera-transform');assert.ok(transform);
  const [x,y,sx,sy]=transform.split(',').map(Number);
  const angle=viewerTableRotation(0);
  const points=candidates.map(w=>{const dx=w.x-BOARD_CENTER,dy=w.y-BOARD_CENTER;return {world:w,x:Math.round(rect.x+x+sx*(BOARD_CENTER+dx*Math.cos(angle)-dy*Math.sin(angle))),y:Math.round(rect.y+y+sy*(BOARD_CENTER+dx*Math.sin(angle)+dy*Math.cos(angle)))};});
  const inspect=points=>handPage.evaluate(({points,selector})=>{
   const canvas=document.querySelector(selector);
   const cards=[...document.querySelectorAll('img[data-game-card-id]')].filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect());
   const h=document.querySelector('.pixi-host');
   return points.map(p=>{const el=document.elementFromPoint(p.x,p.y);return {...p,canvas:el===canvas,card:cards.some(b=>p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom),hit:el?.tagName,ancestor:el?.parentElement?.className?.toString().slice(0,160),camera:h?.dataset.cameraTransform};});
  },{points,selector:canvasSelector});
  const hits=await inspect(points);
  let selected;
  for(const p of hits.filter(p=>p.canvas&&!p.card&&p.camera===transform)){
   await handPage.mouse.move(p.x,p.y);
   const [actual]=await inspect([p]);
   if(actual.canvas&&!actual.card&&actual.camera===transform){selected=actual;break;}
  }
  assert.ok(selected,'No exposed canvas point on intended focus target: '+JSON.stringify({world,hits}));
  console.log('FOCUS click target:',JSON.stringify({world,selected}));
  await handPage.mouse.dblclick(selected.x,selected.y);
 };

 try{
 await overview();
 const ownCell=tcgMatCells(0).find(c=>c.row===0&&c.column===1);assert.ok(ownCell);
 await clickWorld(ownCell,matPoints(0,ownCell));
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='self'&&document.querySelector('.focus-current')?.title==='Me');
 await settleCamera('self');
 // Use the real projected control surfaces, not direct state injection.
 const scoreUnit=handPage.getByRole('textbox',{name:'Score adjustment unit'});
 const scorePlus=handPage.getByRole('button',{name:'Increase player score'});
 const scoreMinus=handPage.getByRole('button',{name:'Decrease player score'});
 const scoreReset=handPage.getByRole('button',{name:'Reset player score and increment'});
 // Software-rendered 2x qualification can spend tens of seconds on a
 // single frame. Keep real Playwright actionability checks and identical
 // state assertions, but give this diagnostic run a bounded input budget.
 const scoreActionTimeout=tableDpr>1?180000:60000;
 const expectScore=(value,unit)=>handPage.waitForFunction(({value,unit})=>{
  const score=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0];
  return score?.value===value&&score?.unit===unit;
 },{value,unit},{timeout:tableDpr>1?120000:30000,polling:150});
 await scoreUnit.fill('2000',{timeout:scoreActionTimeout});await scoreUnit.press('Enter',{timeout:scoreActionTimeout});
 await expectScore(0,2000);
 await scorePlus.click({timeout:scoreActionTimeout});await expectScore(2000,2000);
 await handPage.waitForFunction(()=>document.querySelector('.seneternal-floating-receipt .seneternal-action-lcd-display')?.textContent==='P01 Score: 2000',null,{timeout:scoreActionTimeout,polling:150});
 await scoreMinus.click({timeout:scoreActionTimeout});await expectScore(0,2000);
 await scorePlus.click({timeout:scoreActionTimeout});await expectScore(2000,2000);
 await scoreReset.click({timeout:scoreActionTimeout});await expectScore(0,0);
 assert.equal(await scoreUnit.inputValue(),'','Reset must leave the increment visibly blank');
 console.log('PASS: projected brass controls accept increment, add, subtract and reset through real pointer targets');
 if(tableDpr===1){
  const undoButton=handPage.getByRole('button',{name:'Undo last action'});
  const redoButton=handPage.getByRole('button',{name:'Redo last undone action'});
  await undoButton.click({timeout:scoreActionTimeout});await expectScore(2000,2000);
  await undoButton.click({timeout:scoreActionTimeout});await expectScore(0,2000);
  await redoButton.click({timeout:scoreActionTimeout});await expectScore(2000,2000);
  await redoButton.click({timeout:scoreActionTimeout});await expectScore(0,0);
  assert.ok(await redoButton.isDisabled(),'Forward must stop precisely at the most recent action');
  await handPage.getByRole('button',{name:'Open complete action receipt'}).click({timeout:scoreActionTimeout});
  const log=handPage.getByRole('dialog',{name:'Seneternal action log'});await log.waitFor({state:'visible'});
  const latestRows=await log.locator('tbody tr').evaluateAll(rows=>rows.slice(0,4).map(row=>row.innerText));
  assert.match(latestRows[0],/Redo[\s\S]*Score and increment reset/);
  assert.match(latestRows[1],/Redo[\s\S]*0 → 2000/);
  assert.match(latestRows[2],/Undo[\s\S]*0 → 2000/);
  assert.match(latestRows[3],/Undo[\s\S]*Score and increment reset/);
  await log.getByRole('button',{name:'Close receipt'}).click({timeout:scoreActionTimeout});
  console.log('PASS: actual undo and forward controls restore the score cursor and preserve four detailed audit entries');
 }

 // Drag the reset plaque itself, which is also a physical drag handle.
 // Use the actual projected screen coordinates and persisted reducer state.
 const homeGrip=await scoreReset.boundingBox();assert.ok(homeGrip);
 const homePointer={x:homeGrip.x+homeGrip.width/2,y:homeGrip.y+homeGrip.height/2};
 await handPage.mouse.move(homePointer.x,homePointer.y);
 assert.ok(await handPage.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-score-tab="reset"]')!==null,homePointer),'Counter grip must be exposed');
 await handPage.mouse.down();
 await handPage.mouse.move(homePointer.x+180,homePointer.y,{steps:8});
 await handPage.mouse.up();
 const scorePosition=()=>handPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0]);
 await handPage.waitForFunction(()=>Math.abs(JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0]?.overheadX??0)>60,null,{timeout:scoreActionTimeout,polling:150});
 const relocated=await scorePosition();assert.equal(relocated.value,0);assert.equal(relocated.unit,0);assert.equal(relocated.x,undefined,'Overhead movement must not set opposition placement');
 await handPage.waitForFunction(x=>{const b=document.querySelector('[data-score-tab="reset"]')?.getBoundingClientRect();return b&&Math.abs(b.left+b.width/2-x)>70;},homePointer.x,{timeout:scoreActionTimeout,polling:150});
 assert.deepEqual(await scorePosition(),relocated,'Counter must persist at its free drop position after pointer release');
 console.log('PASS: score counter moves freely and remains at its saved off-anchor position');
 // Wait for the exact relocated plaque transform, not merely any partial
 // displacement. A stale bounding box can hit the adjacent orb instead.
 const expectedGrip={x:homePointer.x+relocated.overheadX*selfTransform[2],y:homePointer.y+(relocated.overheadY+TCG_MAT_HEIGHT/2+23)*selfTransform[3]};
 await handPage.waitForFunction(({x,y})=>{const el=document.querySelector('[data-score-tab="reset"]'),b=el?.getBoundingClientRect();return b&&Math.hypot(b.left+b.width/2-x,b.top+b.height/2-y)<2&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)===el;},expectedGrip,{timeout:scoreActionTimeout,polling:150});
 const movedGrip=await scoreReset.boundingBox();assert.ok(movedGrip);
 const movedPointer={x:movedGrip.x+movedGrip.width/2,y:movedGrip.y+movedGrip.height/2};
 await handPage.mouse.move(movedPointer.x,movedPointer.y);
 assert.ok(await handPage.evaluate(({x,y})=>document.elementFromPoint(x,y)===document.querySelector('[data-score-tab="reset"]'),movedPointer),'Return drag must grab the same settled reset plaque');
 await handPage.mouse.down();await handPage.mouse.move(homePointer.x+28,homePointer.y+8,{steps:8});await handPage.mouse.up();
 await handPage.waitForFunction(y=>{const p=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0];return p?.overheadX===0&&p?.overheadY===y;},-TCG_MAT_HEIGHT/2-23,{timeout:scoreActionTimeout,polling:150});
 console.log('PASS: score counter snaps exactly to home from a deliberately off-center drop');
 // The score controls are HTML overlays within the tabletop host; verify wheel gestures
 // on its real control surface also reach the tabletop camera.
 const plusRect=await scorePlus.boundingBox();assert.ok(plusRect);
 const scoreWheelPoint={x:plusRect.x+plusRect.width/2,y:plusRect.y+plusRect.height/2};
 await handPage.mouse.move(scoreWheelPoint.x,scoreWheelPoint.y);
 assert.ok(await handPage.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('.seneternal-score-layer .seneternal-player-score'),scoreWheelPoint),'Score wheel target must be an actual projected score control');
 await handPage.mouse.wheel(0,3000);
 await settleCamera('overview');
 await clickWorld(ownCell,matPoints(0,ownCell));
 await settleCamera('self');
 console.log('PASS: real wheel on projected score controls reaches full-table overview');
 // A second actual empty-mat double-click must return to the full table,
 // rather than reapplying the same self zoom.
 await clickWorld(ownCell,matPoints(0,ownCell));
 await settleCamera('overview');
 assert.equal(await handPage.locator('.focus-current').getAttribute('title'),'Me');
 // Re-enter self, then verify manual outward zoom is not clamped at the
 // focus preset. Use two separate steps to test both intermediate and full fit.
 await clickWorld(ownCell,matPoints(0,ownCell));
 await settleCamera('self');
 await handPage.keyboard.press('-');
 await handPage.waitForFunction(scale=>Number(document.querySelector('.pixi-host')?.dataset.cameraTransform?.split(',')[2])<scale-.0001,selfTransform[2]);
 assert.equal(await host.getAttribute('data-table-view'),'self');
 // The projected score counter and other HTML controls can occupy a
 // formerly empty screen coordinate after the keyboard zoom changes the
 // framing. Find an exposed point on the actual canvas, as for focus.
 const wheelTarget=await handPage.evaluate(selector=>{
  const canvas=document.querySelector(selector),rect=canvas?.getBoundingClientRect();
  if(!canvas||!rect)return null;
  for(const [u,v] of [[.5,.2],[.4,.2],[.6,.2],[.5,.4],[.3,.3],[.7,.3],[.4,.5],[.6,.5],[.2,.6],[.8,.6]]){
   const x=Math.round(rect.left+rect.width*u),y=Math.round(rect.top+rect.height*v);
   if(document.elementFromPoint(x,y)===canvas)return {x,y};
  }
  return null;
 },canvasSelector);
 assert.ok(wheelTarget,'No exposed tabletop canvas point for wheel regression');
 await handPage.mouse.move(wheelTarget.x,wheelTarget.y);
 assert.ok(await handPage.evaluate(({selector,x,y})=>document.elementFromPoint(x,y)===document.querySelector(selector),{selector:canvasSelector,...wheelTarget}),'Wheel target became covered by a non-table overlay');
 await handPage.mouse.wheel(0,3000);
 await settleCamera('overview');
 console.log('PASS: repeated self double-click and manual wheel/keyboard zoom out reach full-table overview');
 const opponentMat=tcgMatOrigin(6);
 await clickWorld(opponentMat,matPoints(6,opponentMat));
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='versus'&&document.querySelector('.pixi-host')?.dataset.opponentSeat==='6'&&document.querySelector('.focus-current')?.title==='Single opponent');
 // Single-opponent view keeps its fitted floor and lens, but can zoom in.
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.lockedBattle==='true',null,{polling:150});
 await handPage.waitForFunction(()=>{const n=document.querySelector('.pixi-host>.seneternal-static-dice-3d');return n?.dataset.cameraSpace==='battle-perspective'&&getComputedStyle(n).transform==='none';},null,{timeout:30000,polling:150});
 await handPage.waitForTimeout(600);
 const lockedTransform=await host.getAttribute('data-camera-transform');
 const lockedProjection=await host.evaluate(n=>n.style.getPropertyValue('--battle-projection'));
 // The HTML fallback is deliberately hidden once the native wall has
 // rendered. Its Playwright bounding box is not a reliable wall reading.
 // Wait for the actual native mesh transform and compare its plane and
 // projected center against the CSS fallback and current camera.
 const readWall=async()=>{
  const frame=await handPage.waitForFunction(()=>{
   const host=document.querySelector('.pixi-host'),fallback=host?.querySelector('.opponent-battle-divider'),surface=host?.querySelector('.seneternal-battle-surface');
   if(!host||!fallback||!surface||host.dataset.battleWallPresented!=='true'||!host.dataset.battleWallFrame)return false;
   const frame=JSON.parse(host.dataset.battleWallFrame);
   const planeY=Number(host.dataset.battleWallY),planeX=Number(host.dataset.battleWallX),zoom=Number(host.dataset.battleWallZoom);
   if(![planeY,planeX,zoom].every(Number.isFinite)||Math.abs(frame.planeY-planeY)>1e-6||Math.abs(frame.planeX-planeX)>1e-6||Math.abs(frame.zoom-zoom)>1e-6)return false;
   const css=getComputedStyle(fallback),localY=parseFloat(css.top)+parseFloat(css.height)/2+new DOMMatrix(css.transform).m42;
   const projected=new DOMMatrix(getComputedStyle(surface).transform).transformPoint(new DOMPoint(planeX,localY,0,1));
   if(Math.abs(localY-planeY)>.02||Math.abs(projected.x/projected.w-frame.x)>.1||Math.abs(projected.y/projected.w-frame.y)>.1)return false;
   return {...frame,localY};
  },null,{timeout:30000,polling:150});
  const value=await frame.jsonValue();await frame.dispose();return value;
 };
 const dividerBefore=await readWall();
 await handPage.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.nativeScene==='ready'&&h.dataset.nativePresented==='true'&&JSON.parse(h.dataset.nativeAssets||'{}').missing===0;},null,{timeout:180000,polling:200});
 const battleAssets=await host.evaluate(n=>JSON.parse(n.dataset.nativeAssets));
 assert.ok(battleAssets.mat===2&&battleAssets.card>=2&&battleAssets.drawer>0&&battleAssets.pull>0&&battleAssets.control>0,'Opposition must present individual native meshes: '+JSON.stringify(battleAssets));
 const controlSizes=await handPage.locator('.pixi-host>.seneternal-stack-count:visible').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return [b.width,b.height,Number.parseFloat(getComputedStyle(n).getPropertyValue('--seneternal-control-size'))];}));
 assert.ok(controlSizes.length>0&&controlSizes.every(([w,h,d])=>w>=23.9&&Math.abs(w-d)<.15&&Math.abs(h-d)<.15),'Battle controls must remain circular at their projected diameter without double-transforming');
 const merges=await host.locator(':scope > .seneternal-zone-merge[data-merge-seat="0"]').evaluateAll(nodes=>nodes.map(n=>({visible:getComputedStyle(n).visibility,opacity:Number(getComputedStyle(n).opacity),width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,disabled:n.disabled})));
 assert.equal(merges.length,3,'Restore every local zone merge button');
 assert.ok(merges.every(m=>m.visible==='visible'&&m.opacity>=.45&&m.width>=23.9&&Math.abs(m.width-m.height)<.1&&!m.disabled),JSON.stringify(merges));
 const draws=await host.locator(':scope > .seneternal-deck-draw').count();assert.ok(draws>0,'Real draw controls must be present');
 await assertMedallionPixels(handPage,'Battle 3D fit');
 const fittedScale=Number(lockedTransform.split(',')[2]);
 const waitZoom=minimum=>handPage.waitForFunction(v=>Number(document.querySelector('.pixi-host')?.dataset.cameraTransform?.split(',')[2])>v,minimum,{timeout:30000,polling:150});
 const waitFit=()=>handPage.waitForFunction(t=>document.querySelector('.pixi-host')?.dataset.cameraTransform===t,lockedTransform,{timeout:30000,polling:150});
 await handPage.keyboard.press('-');await waitFit();
 await handPage.keyboard.press('+');await waitZoom(fittedScale*1.1);
 const dividerZoomed=await readWall();assert.ok(dividerZoomed.zoom>dividerBefore.zoom*1.1,'Native wall must magnify with the playmats');
 await assertMedallionPixels(handPage,'Battle 3D zoomed');
 await handPage.keyboard.press('-');await waitFit();
 await handPage.mouse.move(640,450);
 await handPage.mouse.wheel(0,-120);await waitZoom(fittedScale*1.05);
 await handPage.mouse.wheel(0,3000);await waitFit();
 await handPage.keyboard.press('+');await waitZoom(fittedScale*1.1);
 await handPage.keyboard.press('0');await waitFit();
 assert.equal(await host.getAttribute('data-camera-transform'),lockedTransform,'Outward zoom and reset must restore the exact fitted opponent view');
 assert.equal(await host.getAttribute('data-table-view'),'versus');
 assert.equal(await host.evaluate(n=>n.style.getPropertyValue('--battle-projection')),lockedProjection);
 const dividerAfter=await readWall();
 for(const key of ['planeX','planeY','zoom','x','y','localY'])assert.ok(Math.abs(dividerAfter[key]-dividerBefore[key])<.01,'Divider must return to exact fitted '+key+': '+JSON.stringify({dividerBefore,dividerAfter}));
 console.log('PASS: opposing view zooms inward and stops exactly at the fitted floor');
 // Exercise the actual projected score grip in opposition, not merely
 // an exact drop in the overhead self view.
 const duelGrip=await scoreReset.boundingBox();assert.ok(duelGrip);
 const duelHome={x:duelGrip.x+duelGrip.width/2,y:duelGrip.y+duelGrip.height/2};
 await handPage.mouse.move(duelHome.x,duelHome.y);
 assert.ok(await handPage.evaluate(({x,y})=>document.elementFromPoint(x,y)===document.querySelector('[data-score-tab="reset"]'),duelHome),'Opposition score grip must be exposed');
 await handPage.mouse.down();await handPage.mouse.move(duelHome.x+135,duelHome.y,{steps:8});await handPage.mouse.up();
 await handPage.waitForFunction(()=>Math.abs(JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0]?.x??0)>104,null,{timeout:scoreActionTimeout,polling:150});
 await handPage.waitForFunction(({x})=>{const n=document.querySelector('[data-score-tab="reset"]'),b=n?.getBoundingClientRect();return b&&Math.abs(b.x+b.width/2-x)>80&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===n;},duelHome,{timeout:scoreActionTimeout,polling:150});
 const duelMoved=await scoreReset.boundingBox();assert.ok(duelMoved);
 const bothPositions=await scorePosition();assert.equal(bothPositions.overheadX,0);assert.equal(bothPositions.overheadY,-TCG_MAT_HEIGHT/2-23);assert.ok(Math.abs(bothPositions.x)>104,'Battle movement is independent');
 await handPage.mouse.move(duelMoved.x+duelMoved.width/2,duelMoved.y+duelMoved.height/2);
 await handPage.mouse.down();await handPage.mouse.move(duelHome.x+18,duelHome.y+5,{steps:8});await handPage.mouse.up();
 await handPage.waitForFunction(y=>{const p=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.playerScores?.[0];return p?.x===0&&p?.y===y;},-TCG_MAT_HEIGHT/2-23,{timeout:scoreActionTimeout,polling:150});
 console.log('PASS: actual opposition-view counter docks at top center from a nearby off-center drop');
 // Verify contact with a real card, including a pointer event that leaps
 // over the entire wall. Inspect live artwork before releasing the card.
 const wallCard=await tableCard.boundingBox();assert.ok(wallCard);
 const start={x:wallCard.x+wallCard.width/2,y:wallCard.y+wallCard.height/2};
 const hb=await host.boundingBox();assert.ok(hb);
 const wallY=hb.y+dividerAfter.y;
 assert.ok(start.y>wallY+25,'Wall-crossing fixture must start on the near mat');
 await handPage.mouse.move(start.x,start.y);await handPage.mouse.down();
 await handPage.mouse.move(start.x,wallY-45);
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.draggingCardId==='hand-smoke-card',null,{timeout:scoreActionTimeout,polling:150});
 await handPage.waitForFunction(y=>{const b=document.querySelector('img[data-game-card-id="hand-smoke-card"]')?.getBoundingClientRect();return b&&b.y+b.height/2>y-10&&b.y+b.height/2<y+100;},wallY,{timeout:scoreActionTimeout,polling:150});
 // The stronger wall detent must resist a further 40px of movement,
 // then allow a sufficiently deliberate push through it.
 await handPage.mouse.move(start.x,wallY-85);
 await handPage.waitForFunction(y=>{const b=document.querySelector('img[data-game-card-id="hand-smoke-card"]')?.getBoundingClientRect();return b&&b.y+b.height/2>y-10&&b.y+b.height/2<y+100;},wallY,{timeout:scoreActionTimeout,polling:150});
 await handPage.mouse.move(start.x,wallY-270);
 await handPage.waitForFunction(y=>{const b=document.querySelector('img[data-game-card-id="hand-smoke-card"]')?.getBoundingClientRect();return b&&b.y+b.height/2<y-35;},wallY,{timeout:scoreActionTimeout,polling:150});
 // Reverse across the soft detent, then restore the starting point.
 await handPage.mouse.move(start.x,start.y);
 await handPage.mouse.move(start.x,Math.min(hb.y+hb.height-20,start.y+175));
 await handPage.mouse.move(start.x,start.y);
 await handPage.mouse.up();
 console.log('PASS: real card meets resistance on a skipped-wall pointer sample and crosses on continued movement');
 await handPage.locator('.focus-current').click();
 await handPage.locator('.seneternal-view-choice button[title="Me"]').click();
 await settleCamera('self');await overview();
 // Exercise real keyboard resizing through the six-dot grip and confirm
 // the receipt is a distinct screen-space sibling of the control dock.
 const grip=handPage.getByRole('button',{name:'Resize or move gold controls'});
 await grip.focus();await handPage.keyboard.press('Enter');
 const sizeSlider=handPage.getByRole('slider',{name:'Gold controls size'});
 await sizeSlider.waitFor({state:'visible'});
 const fixedGoldDimensions=()=>handPage.evaluate(()=>['.seneternal-unified-dock','.seneternal-floating-receipt','.seneternal-table-minimap'].map(selector=>{const b=document.querySelector(selector).getBoundingClientRect();return [b.width,b.height];}));
 const goldBeforeSettings=await fixedGoldDimensions();
 await grip.focus();await handPage.keyboard.press('Enter');await sizeSlider.waitFor({state:'hidden'});
 assert.deepEqual(await fixedGoldDimensions(),goldBeforeSettings,'Closing gold sizing settings must not change any dock dimensions');
 await grip.focus();await handPage.keyboard.press('Enter');await sizeSlider.waitFor({state:'visible'});
 assert.deepEqual(await fixedGoldDimensions(),goldBeforeSettings,'Opening gold sizing settings must not change any dock dimensions');
 const sliderBefore=Number(await sizeSlider.inputValue());
 await sizeSlider.focus();await handPage.keyboard.press(sliderBefore<46?'ArrowUp':'ArrowDown');
 await handPage.waitForFunction(before=>Number(document.querySelector('.gold-size-floating input')?.value)!==before,sliderBefore,{polling:150});
 const dockEvidence=await handPage.evaluate(()=>{const dock=document.querySelector('.seneternal-unified-dock'),receipt=document.querySelector('.seneternal-floating-receipt'),slider=document.querySelector('.gold-size-floating input');return {siblings:!!dock&&dock.parentElement===receipt?.parentElement,receiptInPlayArea:!!receipt?.closest('.pixi-host'),vertical:slider?getComputedStyle(slider).writingMode:null,sliderHeight:slider?.getBoundingClientRect().height};});
 assert.ok(dockEvidence.siblings&&!dockEvidence.receiptInPlayArea&&dockEvidence.vertical==='vertical-lr'&&dockEvidence.sliderHeight>=100,JSON.stringify(dockEvidence));
 await handPage.waitForFunction(()=>{const dock=document.querySelector('.seneternal-unified-dock'),receipt=document.querySelector('.seneternal-floating-receipt');if(!dock||!receipt)return false;return Math.abs(dock.getBoundingClientRect().width-receipt.getBoundingClientRect().width)<1&&Math.abs(dock.getBoundingClientRect().height-receipt.getBoundingClientRect().height)<1;},null,{polling:150,timeout:30000});
 const sharedGold=await handPage.evaluate(()=>{const dock=document.querySelector('.seneternal-unified-dock'),receipt=document.querySelector('.seneternal-floating-receipt'),lcd=receipt.querySelector('.seneternal-action-lcd-display'),text=lcd.querySelector('span'),a=getComputedStyle(dock),b=getComputedStyle(receipt),r=lcd.getBoundingClientRect(),t=text.getBoundingClientRect();return {sameFrame:['backgroundImage','borderColor','borderRadius','boxShadow','padding'].every(key=>a[key]===b[key]),centerError:Math.abs(r.top+r.height/2-t.top-t.height/2),font:Number.parseFloat(getComputedStyle(lcd).fontSize)};});
 assert.ok(sharedGold.sameFrame&&sharedGold.centerError<1.5&&sharedGold.font>=11,JSON.stringify(sharedGold));
 await sizeSlider.focus();await handPage.keyboard.press(sliderBefore<46?'ArrowDown':'ArrowUp');
 await grip.focus();await handPage.keyboard.press('Enter');
 // Exercise the real six-dot map handle, both junction locks, and the
 // shared translation/resize behavior without bypassing pointer input.
 const mapPanel=handPage.locator('.seneternal-table-minimap'),mapGrip=handPage.getByRole('button',{name:'Move minimap; Enter to dock above gold controls'});
 const receiptGrip=handPage.getByRole('button',{name:'Move receipt panel; Enter to dock below gold controls'});
 const receiptPanel=handPage.locator('.seneternal-floating-receipt'),goldPanel=handPage.locator('.seneternal-unified-dock');
 await mapPanel.waitFor({state:'visible'});
 assert.equal(await mapPanel.getAttribute('data-scoreboard'),'true','Player scores must be the default minimap view');
 // Exercise both existing dock modes: switch to the overhead map before
 // the full-size map geometry checks, then verify the score strip below.
 await handPage.locator('.table-world').evaluate(n=>n.dispatchEvent(new CustomEvent('seneternal-toggle-scoreboard')));
 await handPage.waitForFunction(()=>document.querySelector('.seneternal-table-minimap')?.dataset.scoreboard==='false',null,{timeout:30000,polling:150});
 const waitDockWidths=()=>handPage.waitForFunction(()=>{const g=document.querySelector('.seneternal-unified-dock')?.getBoundingClientRect(),r=document.querySelector('.seneternal-floating-receipt')?.getBoundingClientRect(),m=document.querySelector('.seneternal-table-minimap')?.getBoundingClientRect();return g&&r&&m&&Math.abs(g.width-m.width)<1&&Math.abs(g.width-r.width)<1;},null,{polling:100,timeout:30000});
 await waitDockWidths();
 const dragDock=async(handle,dx,dy)=>{
  // Wait for a real hittable handle after asynchronous dock reflow;
  // a stale bounding box can instead start a tabletop pan.
  await handle.hover();
  const b=await handle.boundingBox();assert.ok(b);
  const x=b.x+b.width/2,y=b.y+b.height/2;
  await handPage.mouse.move(x,y);
  assert.ok(await handle.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&el.contains(hit);}), 'Dock grip must receive the pointer');
  await handPage.mouse.down();
  await handPage.waitForFunction(()=>!!document.querySelector('.table-world')?.dataset.linkedDockDragging,null,{polling:100,timeout:10000});
  await handPage.mouse.move(x+dx,y+dy,{steps:8});await handPage.mouse.up();
  await handPage.waitForFunction(()=>!document.querySelector('.table-world')?.dataset.linkedDockDragging);
 };
 await mapGrip.focus();await handPage.keyboard.press('Enter');
 await receiptGrip.focus();await handPage.keyboard.press('Enter');
 await waitDockWidths();
 const m0=await mapPanel.boundingBox(),g0=await goldPanel.boundingBox();
 assert.ok(Math.abs(m0.width-g0.width)<1,JSON.stringify({map:m0,gold:g0}));
 const originalScoreboard=await mapGrip.getAttribute('aria-pressed');
 await dragDock(mapGrip,65,-25);
 assert.equal(await mapGrip.getAttribute('aria-pressed'),originalScoreboard,'Dragging must not switch the scoreboard even when a slow frame exceeds the hold threshold');
 const movedMap=await mapPanel.boundingBox(),stillGold=await goldPanel.boundingBox();
 assert.ok(Math.hypot(movedMap.x-m0.x,movedMap.y-m0.y)>20&&Math.abs(stillGold.x-g0.x)<1&&Math.abs(stillGold.y-g0.y)<1,'Unlocked minimap should move independently');
 await dragDock(mapGrip,g0.x-movedMap.x,g0.y-movedMap.height-4-movedMap.y);
 const mapLock=handPage.getByRole('button',{name:'Lock adjoining panels gold and map',exact:true});
 const receiptLock=handPage.getByRole('button',{name:'Lock adjoining panels gold and receipt',exact:true});
 await mapLock.click();await receiptLock.click();
 const readDocks=()=>Promise.all([goldPanel.boundingBox(),receiptPanel.boundingBox(),mapPanel.boundingBox()]);
 await handPage.waitForFunction(()=>document.querySelectorAll('.seneternal-dock-junction-lock[aria-pressed="true"]').length===2);
 const beforeGroup=await readDocks();
 const transitionEvidence=await handPage.evaluate(()=>['.seneternal-unified-dock','.seneternal-floating-receipt','.seneternal-table-minimap','.seneternal-dock-junction-lock'].map(selector=>{const node=document.querySelector(selector);const style=node&&getComputedStyle(node);return {selector,property:style?.transitionProperty,duration:style?.transitionDuration};}));
 assert.ok(transitionEvidence.every(v=>v.property==='none'&&v.duration==='0s'),'Dock geometry must not interpolate, including under reduced motion: '+JSON.stringify(transitionEvidence));
 await dragDock(mapGrip,50,-30);
 const afterGroup=await readDocks();
 for(let i=0;i<3;i++){assert.ok(Math.abs(afterGroup[i].x-beforeGroup[i].x-50)<2&&Math.abs(afterGroup[i].y-beforeGroup[i].y+30)<2,'All locked panels must follow the minimap handle: '+JSON.stringify({beforeGroup,afterGroup,index:i}));}
 await grip.focus();await handPage.keyboard.press('Enter');await sizeSlider.waitFor({state:'visible'});
 const linkedSize=Number(await sizeSlider.inputValue());
 await sizeSlider.focus();await handPage.keyboard.press(linkedSize<46?'ArrowUp':'ArrowDown');
 await handPage.waitForFunction(old=>{const g=document.querySelector('.seneternal-unified-dock')?.getBoundingClientRect(),r=document.querySelector('.seneternal-floating-receipt')?.getBoundingClientRect(),m=document.querySelector('.seneternal-table-minimap')?.getBoundingClientRect();return g&&r&&m&&Math.abs(g.width-old)>1&&Math.abs(g.width-r.width)<1&&Math.abs(g.width-m.width)<1&&Math.abs(g.top-m.bottom-4)<2&&Math.abs(r.top-g.bottom-4)<2;},afterGroup[0].width);
 await sizeSlider.focus();await handPage.keyboard.press(linkedSize<46?'ArrowDown':'ArrowUp');
 await grip.focus();await handPage.keyboard.press('Enter');
 await waitDockWidths();
 await dragDock(mapGrip,-50,30);
 await handPage.getByRole('button',{name:'Unlock adjoining panels gold and map',exact:true}).click();
 await handPage.getByRole('button',{name:'Unlock adjoining panels gold and receipt',exact:true}).click();
 console.log('PASS: live minimap grip, independent drag, edge snap, junction locks, linked move and resize');
 // Exercise the same toggle event emitted by the grip and verify real layout.
 const toggleScoreStrip=()=>handPage.locator('.table-world').evaluate(n=>n.dispatchEvent(new CustomEvent('seneternal-toggle-scoreboard')));
 await toggleScoreStrip();
 await handPage.waitForFunction(()=>{const g=document.querySelector('.seneternal-unified-dock')?.getBoundingClientRect(),r=document.querySelector('.seneternal-floating-receipt')?.getBoundingClientRect(),m=document.querySelector('.seneternal-table-minimap'),cells=[...document.querySelectorAll('.seneternal-scoreboard-cell')].map(n=>n.getBoundingClientRect()),grip=m?.querySelector('.seneternal-minimap-grip')?.getBoundingClientRect();if(!g||!r||!m||!grip||m.dataset.scoreboard!=='true'||cells.length!==12)return false;const b=m.getBoundingClientRect();return Math.abs(b.width-g.width-r.width-4)<1&&Math.abs(b.height-g.height)<1&&cells.every(v=>Math.abs(v.top-cells[0].top)<1)&&cells[0].left>=grip.right-1&&Math.abs(grip.top+grip.height/2-b.top-b.height/2)<1;},null,{timeout:30000,polling:150});
 await toggleScoreStrip();await waitDockWidths();
 console.log('PASS: compact twelve-column scoreboard spans both control widths and aligns with the grip');
 assert.equal(await host.getAttribute('data-opponent-seat'),null);
 assert.equal(await handPage.locator('.focus-current').getAttribute('title'),'Me');
 // Select a different opponent directly from the overview.
 const otherMat=tcgMatOrigin(3);
 await clickWorld(otherMat,matPoints(3,otherMat));
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='versus'&&document.querySelector('.pixi-host')?.dataset.opponentSeat==='3'&&document.querySelector('.focus-current')?.title==='Single opponent');
 // Return through the same gold control; the selected mode must be synced
 // without feeding a second targeting request back into the camera.
 await handPage.locator('.focus-current').click();
 await handPage.locator('.seneternal-view-choice button[title="Me"]').click();
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='self');
 await overview();
 const theta=3*Math.PI/6-Math.PI/2;
 const nameplate={x:BOARD_CENTER+(TABLE_APOTHEM+34)*Math.cos(theta),y:BOARD_CENTER+(TABLE_APOTHEM+34)*Math.sin(theta)};
 await clickWorld(nameplate,[nameplate,...[8,16].flatMap(radius=>Array.from({length:8},(_,i)=>({x:nameplate.x+radius*Math.cos(i*Math.PI/4),y:nameplate.y+radius*Math.sin(i*Math.PI/4)})))]);
 await handPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='versus'&&document.querySelector('.pixi-host')?.dataset.opponentSeat==='3'&&document.querySelector('.focus-current')?.title==='Single opponent');
 console.log('PASS: real double-click self mat, opponent mat and opponent name synchronize gold focus controls');
 }catch(error){
  const diagnostic=await handPage.evaluate(()=>({
    events:window.__focusEvents,view:document.querySelector('.pixi-host')?.dataset.tableView,
    camera:document.querySelector('.pixi-host')?.dataset.cameraTransform,
    opponent:document.querySelector('.pixi-host')?.dataset.opponentSeat,
    focus:document.querySelector('.focus-current')?.title,
    objects:JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.objects?.map(({id,zone,x,y})=>({id,zone,x,y}))
  }));
  console.error('FOCUS failure diagnostics:',JSON.stringify(diagnostic));
  await mkdir('ci-diagnostics',{recursive:true});
  await writeFile('ci-diagnostics/table-focus-failure.json',JSON.stringify(diagnostic,null,2));
  try{await handPage.screenshot({path:'ci-diagnostics/table-focus-failure.png',timeout:15000});}
  catch(screenshotError){console.error('Diagnostic screenshot unavailable:',String(screenshotError));}
  throw error;
 }
 const timing={dpr:tableDpr,viewport:{width:1280,height:900},roundTimings,elapsedMs:Number((performance.now()-tableStarted).toFixed(3))};
 console.log('CI_TABLE_TIMING '+JSON.stringify(timing));
 await mkdir('ci-diagnostics',{recursive:true});
 await writeFile('ci-diagnostics/table-timing.json',JSON.stringify(timing,null,2));
 }
 console.log('PASS: tabletop phase '+tablePhase+' at DPR '+tableDpr);
 await handPage.close();
 }
 if(suite==='all'||suite==='flight'){
 // Isolate animation from the expensive 10-round tabletop regression so
 // every change receives a dedicated, fast-to-start deployment gate.
 // This is a real app test, not a mathematical sampler test. The prior
 // table suite explicitly disabled animation and missed a stationary flight.
 // Verify real painted intermediate transforms in both directions, even
 // with OS reduced motion enabled when the in-game flight setting is on.
 const flightPage=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:tableDpr,reducedMotion:'reduce'});
 flightPage.setDefaultTimeout(60000);
 const flightGame=createGame('tcg','local',false);
 const flightCell=tcgMatCells(0).find(c=>c.row===3&&c.column===1);
 flightGame.objects=Array.from({length:3},(_,i)=>({id:'flight-'+i,kind:'card',name:'Flight '+i,x:flightCell.x,y:flightCell.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'HAND',owner:'local',order:i,matSeat:0,faceUrl:'http://127.0.0.1:5173/hand-smoke.svg'}));
 const flightDeck=tcgMatCells(0).find(c=>c.row===1&&c.column===2);
 flightGame.objects.push({...flightGame.objects[0],id:'flight-received',name:'Received card',zone:'DECK',faceUp:false,order:0,x:flightDeck.x,y:flightDeck.y,backUrl:'http://127.0.0.1:5173/hand-smoke.svg'});
 await flightPage.route('**/hand-smoke.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="124" height="176"><rect width="124" height="176" fill="#376653"/></svg>'}));
 await flightPage.addInitScript(game=>{
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'radial',startupCamera:'overhead'}));
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'flight-smoke',title:'Flight Hand',updated:Date.now(),initial:game,game,history:[],seat:0}));
  localStorage.setItem('seneternal.hand.hold.view','true');
  localStorage.setItem('seneternal.held-hand.prefs.v1',JSON.stringify({idleDepth:23,hoverSize:200,microHand:true,animateFlight:true,microSize:25,idleMs:2000}));
  localStorage.setItem('seneternal.held-hand.v1:'+JSON.stringify([game.roomId,'local',0]),JSON.stringify([['flight-0',.15],['flight-1',.4],['flight-2',.65]]));
 },flightGame);
 await flightPage.goto('http://127.0.0.1:5173/');
 await flightPage.waitForFunction(()=>!!document.querySelector('.pixi-host canvas')&&!!document.querySelector('.seneternal-micro-hand-trigger')&&!document.querySelector('[data-hand-flight]'),null,{timeout:120000,polling:100});
 // Record actual browser matrices on every rendered frame, independent
 // of Playwright polling. Wait for a complete expansion and collapse.
 await flightPage.evaluate(()=>{
   window.__handFlightFrames=[];
   const watch=()=>{
     const host=document.querySelector('.seneternal-held-hand');
     if(host?.dataset.handFlight)window.__handFlightFrames.push({phase:host.dataset.handFlight,elapsed:Number(host.dataset.handFlightElapsed),at:performance.now(),cards:[...host.querySelectorAll('.seneternal-held-card')].map(n=>{
       const m=new DOMMatrixReadOnly(getComputedStyle(n).transform);
       return {id:n.dataset.gameCardId,x:m.e,y:m.f,scale:Math.hypot(m.a,m.b)};
     })});
     requestAnimationFrame(watch);
   };watch();
 });
 const micro=flightPage.locator('.seneternal-micro-hand-trigger');
 const box=await micro.boundingBox();assert.ok(box);
 await flightPage.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await flightPage.waitForFunction(()=>!document.querySelector('.seneternal-micro-hand-trigger')&&!document.querySelector('[data-hand-flight]'),null,{polling:50});
 const expanded=await flightPage.locator('.seneternal-held-card').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.gameCardId,x:new DOMMatrixReadOnly(getComputedStyle(n).transform).e,anchor:n.dataset.handAnchor})));
 // The artwork must float above the entire app, without altering any card's
 // original hit rectangle. Find a neighboring card beneath that artwork.
 const exposed=await flightPage.evaluate(()=>{
  const cards=[...document.querySelectorAll('.seneternal-held-card')];
  const points=[];
  for(const card of cards){
   const b=card.getBoundingClientRect();
   for(let y=Math.ceil(Math.max(0,b.top))+5;y<Math.min(innerHeight,b.bottom);y+=6)
    for(let x=Math.ceil(Math.max(0,b.left))+5;x<Math.min(innerWidth,b.right);x+=6)
     if(document.elementFromPoint(x,y)?.closest('.seneternal-held-card')===card)points.push({x,y,id:card.dataset.gameCardId});
  }
  for(const a of points){
   const n=cards.find(c=>c.dataset.gameCardId===a.id),hand=n.closest('.seneternal-held-hand').getBoundingClientRect();
   const cx=hand.left+parseFloat(n.style.getPropertyValue('--held-x')),bottom=hand.bottom+38;
   const b=points.find(p=>p.id!==a.id&&Math.abs(p.x-cx)<n.offsetWidth-4&&p.y<bottom-4&&p.y>bottom-n.offsetHeight*2+4);
   if(b)return {a,b};
  }
  return null;
 });
 assert.ok(exposed,'No adjacent hand-card overlap available for hover regression');
 await flightPage.mouse.move(exposed.a.x,exposed.a.y);
 await flightPage.waitForFunction(id=>document.querySelector('.seneternal-held-hover-preview')?.dataset.hoverCardId===id,exposed.a.id);
 const hit=await flightPage.evaluate(({x,y,id})=>{
  const preview=document.querySelector('.seneternal-held-hover-preview'),r=preview.getBoundingClientRect();
  return {portal:preview.parentElement===document.body,z:getComputedStyle(preview).zIndex,pointer:getComputedStyle(preview).pointerEvents,inside:x>r.left&&x<r.right&&y>r.top&&y<r.bottom,target:document.elementFromPoint(x,y)?.closest('.seneternal-held-card')?.dataset.gameCardId,expected:id};
 },exposed.b);
 assert.ok(hit.portal&&Number(hit.z)>=2147483647&&hit.pointer==='none'&&hit.inside&&hit.target===hit.expected,'Hover preview intercepted underlying card: '+JSON.stringify(hit));
 await flightPage.mouse.move(exposed.b.x,exposed.b.y);
 await flightPage.waitForFunction(id=>document.querySelector('.seneternal-held-hover-preview')?.dataset.hoverCardId===id,exposed.b.id);
 const stable=await flightPage.locator('.seneternal-held-card').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.gameCardId,x:new DOMMatrixReadOnly(getComputedStyle(n).transform).e,anchor:n.dataset.handAnchor})));
 assert.deepEqual(stable,expanded,'Hover zoom must never move or enlarge the hit targets');
 console.log('PASS: highest-layer hover artwork is pointer-transparent and switches to underlying hand cards');
 await flightPage.mouse.move(640,180);
 await flightPage.waitForFunction(()=>!!document.querySelector('.seneternal-micro-hand-trigger')&&!document.querySelector('[data-hand-flight]'),null,{polling:50});
 const frames=await flightPage.evaluate(()=>window.__handFlightFrames);
 await mkdir('ci-diagnostics',{recursive:true});
 await writeFile('ci-diagnostics/held-hand-flight-frames.json',JSON.stringify(frames,null,2));
 for(const phase of ['expanding','minimizing']){
  const seq=frames.filter(f=>f.phase===phase);
  const distinct=[...new Set(seq.map(f=>f.elapsed))];
  assert.ok(distinct.length>=12,'Skipped visual '+phase+' frames: '+JSON.stringify(seq));
  for(let i=1;i<distinct.length;i++)assert.ok(distinct[i]-distinct[i-1]<=64.01,'Flight jumped over presentation opportunities');
  const mid=seq.flatMap(f=>f.cards).filter(c=>c.scale>.29&&c.scale<.96);
  assert.ok(mid.length>0,'No painted intermediate card scale during '+phase);
  const ids=[...new Set(mid.map(c=>c.id))];
  assert.ok(ids.length>=2,'Only one card flew during '+phase);
  assert.ok(ids.some(id=>{const xs=mid.filter(c=>c.id===id).map(c=>c.x);return xs.length>1&&Math.max(...xs)-Math.min(...xs)>2;}),'No painted translation during '+phase);
 }
 assert.ok(expanded.every(c=>c.anchor!==undefined),'Saved hand positions lost on expansion');
 console.log('PASS: visible staggered hand flights in both directions, actual rendered intermediate transforms');
 // Verify the actual lock, not a synthetic state change. It must cancel
 // the idle timer while pinned and re-enable the real flight immediately.
 const lock=flightPage.locator('.seneternal-hand-lock');
 assert.equal(await lock.isVisible(),false,'Lock visible underneath minimized cards');
 const corner=await micro.boundingBox();assert.ok(corner);
 await flightPage.mouse.move(corner.x+corner.width/2,corner.y+corner.height/2);
 await flightPage.waitForFunction(()=>!document.querySelector('.seneternal-micro-hand-trigger')&&!document.querySelector('[data-hand-flight]'),null,{polling:50});
 await lock.click();
 assert.equal(await lock.getAttribute('aria-pressed'),'true');
 // A single normal-size card moved into the vacated landing spot hides
 // the lock completely. Moving it away restores the same pinned control.
 const lockBox=await lock.boundingBox();assert.ok(lockBox);
 const coveredCard=flightPage.locator('.seneternal-held-card[data-game-card-id="flight-2"]');
 const dragHeldTo=async(x,y)=>{
  const point=await coveredCard.evaluate(n=>{
   const b=n.getBoundingClientRect();
   const left=Math.max(0,b.left),right=Math.min(innerWidth,b.right),top=Math.max(0,b.top),bottom=Math.min(innerHeight,b.bottom);
   const points=[];
   for(let yy=top+5;yy<bottom;yy+=5)for(let xx=left+5;xx<right;xx+=5)
    if(document.elementFromPoint(xx,yy)?.closest('.seneternal-held-card')===n)points.push({x:xx,y:yy});
   points.sort((a,b)=>Math.hypot(a.x-(left+right)/2,a.y-(top+bottom)/2)-Math.hypot(b.x-(left+right)/2,b.y-(top+bottom)/2));
   if(points.length)return points[0];
   throw Error('Card has no exposed pointer target');
  });
  const previous=await coveredCard.getAttribute('data-hand-anchor');
  await flightPage.mouse.move(point.x,point.y);
  await flightPage.waitForFunction(p=>document.elementFromPoint(p.x,p.y)?.closest('.seneternal-held-card')?.dataset.gameCardId==='flight-2',point);
  await flightPage.mouse.down();
  await flightPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.handPointer==='flight-2');
  await flightPage.mouse.move(x,y,{steps:8});
  await flightPage.waitForFunction(()=>document.querySelector('.seneternal-held-card[data-game-card-id="flight-2"]')?.classList.contains('is-dragging')&&document.querySelector('.pixi-host')?.classList.contains('is-hand-drop-target'));
  await flightPage.mouse.up();
  // Wait for the actual committed anchor, not a transient dragged-card box.
  await flightPage.waitForFunction(({previous})=>{const card=document.querySelector('.seneternal-held-card[data-game-card-id="flight-2"]');return card&&card.dataset.handAnchor!==previous&&!card.classList.contains('is-dragging');},{previous});
 };
 await dragHeldTo(lockBox.x+lockBox.width/2,lockBox.y+lockBox.height/2);
 await flightPage.waitForFunction(()=>document.querySelector('.seneternal-hand-lock')?.dataset.covered==='true');
 assert.equal(await lock.isVisible(),false,'One card must completely conceal the hand lock');
 const rail=await flightPage.locator('.seneternal-hand-drop-rail').boundingBox();assert.ok(rail);
 const away=await flightPage.evaluate(()=>{
   const r=document.querySelector('.seneternal-hand-drop-rail').getBoundingClientRect();
   const lock=document.querySelector('.seneternal-hand-lock').getBoundingClientRect();
   // Choose a real exposed rail point, not a point behind a screen-space
   // dock or another overlay. Keep the test over 200px away from the lock.
   for(const fraction of [.67,.60,.72,.50]){
    const x=r.left+r.width*fraction,y=r.bottom-8,hit=document.elementFromPoint(x,y);
    if(Math.abs(x-lock.left)>220&&hit&&!hit.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop,.seneternal-full-card-peek'))return {x,y};
   }
   throw Error('No exposed hand rail destination');
 });
 assert.ok(Math.abs(away.x-(lockBox.x+lockBox.width/2))>200,'Test requires clear space away from the lock');
 try{await dragHeldTo(away.x,away.y);await lock.waitFor({state:'visible'});}catch(error){
  const diagnostic=await flightPage.evaluate(()=>({lock:document.querySelector('.seneternal-hand-lock')?.outerHTML,cards:[...document.querySelectorAll('.seneternal-held-card')].map(n=>({id:n.dataset.gameCardId,anchor:n.dataset.handAnchor,rect:n.getBoundingClientRect().toJSON(),class:n.className})),rail:document.querySelector('.seneternal-hand-drop-rail')?.getBoundingClientRect().toJSON(),dock:document.querySelector('.seneternal-unified-dock')?.getBoundingClientRect().toJSON()}));
  await writeFile('ci-diagnostics/hand-lock-failure.json',JSON.stringify(diagnostic,null,2));console.error('Hand lock diagnostic',JSON.stringify(diagnostic));throw error;
 }
 assert.equal(await lock.getAttribute('aria-pressed'),'true');
 await flightPage.mouse.move(640,180);
 await flightPage.waitForTimeout(2600);
 assert.equal(await micro.count(),0,'Pinned hand minimized despite lock');
 assert.equal(await flightPage.evaluate(()=>localStorage.getItem('seneternal.held-hand.pinned.v1')),'true');
 await lock.click();
 await flightPage.waitForFunction(()=>!!document.querySelector('.seneternal-micro-hand-trigger')&&!document.querySelector('[data-hand-flight]'),null,{polling:50});
 assert.equal(await lock.isVisible(),false,'Lock not hidden when hand returned to corner');
 assert.equal(await flightPage.evaluate(()=>localStorage.getItem('seneternal.held-hand.pinned.v1')),'false');
 await flightPage.mouse.move(640,180);
 console.log('PASS: gold hand lock pins beyond inactivity and unlock immediately minimizes');
 // A draw into a minimized hand must present the existing expansion
 // first. The newly drawn card may only enter after that flight lands.
 await flightPage.evaluate(()=>{window.__handFlightFrames=[];});
 const receiveDraw=flightPage.locator('[data-draw-pile="deck"]').first();
 await receiveDraw.click();
 await flightPage.waitForFunction(()=>{
  const game=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game;
  return game?.objects.some(o=>o.id==='flight-received'&&o.zone==='HAND')&&!!document.querySelector('.seneternal-held-card[data-game-card-id="flight-received"]')&&!document.querySelector('[data-hand-flight]')&&!document.querySelector('.seneternal-micro-hand-trigger');
 },null,{timeout:90000,polling:50});
 const receipt=await flightPage.evaluate(()=>({frames:window.__handFlightFrames.filter(f=>f.phase==='expanding'),anchor:Number(document.querySelector('.seneternal-held-card[data-game-card-id="flight-received"]').dataset.handAnchor)}));
 assert.ok(receipt.frames.length>=2,'Drawing did not expand minimized hand');
 assert.ok(receipt.frames.every(f=>f.cards.every(c=>c.id!=='flight-received')),'New card appeared before expansion completed');
 assert.ok(Number.isFinite(receipt.anchor)&&receipt.anchor>=0&&receipt.anchor<=1,'Received card lacks valid placement');
 console.log('PASS: drawing into minimized hand completes expansion before new card arrives');
 await flightPage.close();
 }
 if(suite==='all'||suite==='deck'){
 const deckPage=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:tableDpr,reducedMotion:'reduce'});
 deckPage.setDefaultTimeout(60000);
 const game=createGame('tcg','local',false),cells=tcgMatCells(0);
 const deck=cells.find(c=>c.row===1&&c.column===2),hand=cells.find(c=>c.row===3&&c.column===1);
 const image='http://127.0.0.1:5173/deck-drop-smoke.svg';
 const card=(id,cell,zone,order)=>({id,name:id,kind:'card',x:cell.x,y:cell.y,zone,order,matSeat:0,owner:'local',faceUp:zone!=='DECK',rotation:0,color:'#376653',faceUrl:image,backUrl:image});
 game.objects=[card('deck-first',deck,'DECK',0),card('deck-last',deck,'DECK',1),card('drop-top',hand,'HAND',2),card('drop-bottom',hand,'HAND',3)];
 await deckPage.route('**/deck-drop-smoke.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="124" height="176"><rect width="124" height="176" fill="#376653"/></svg>'}));
 await deckPage.addInitScript(game=>{
   localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'deck-drop-smoke',title:'Deck drop',updated:Date.now(),initial:game,game,history:[],seat:0}));
   localStorage.setItem('seneternal.hand.hold.view','true');
   localStorage.setItem('seneternal.merge-hover-delay.v2','100');
   // The test must prove both explicit clicks without an intentional idle
   // timeout racing software rendering. Auto-deselect has its own gate.
   localStorage.setItem('seneternal.selection.auto','false');
   localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
 },game);
 await deckPage.goto('http://127.0.0.1:5173/');
 const draw=deckPage.locator('[data-draw-pile="deck"]').first();
 await draw.waitFor({state:'visible',timeout:120000});
 await deckPage.waitForFunction(()=>!!document.querySelector('.pixi-host canvas')&&!!document.querySelector('.pixi-host')?.dataset.sceneReady);
 const state=()=>deckPage.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game);
 // Preserve the actual deck state while proving both other enlarged
 // controls dispatch their original pointer actions, not just resize.
 const stack=deckPage.getByRole('button',{name:'Select all 2 cards in this stack',exact:true});
 await stack.click();await deckPage.waitForFunction(()=>!!document.querySelector('.seneternal-stack-count.is-held'));
 await stack.click();await deckPage.waitForFunction(()=>!document.querySelector('.seneternal-stack-count.is-held'));
 const merge=deckPage.locator('.seneternal-zone-merge[data-merge-seat="0"][data-merge-boundary="0"]');
 await merge.hover();await deckPage.waitForTimeout(150);await merge.click();
 await deckPage.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.centerMerges.length===1);
 await merge.hover();await deckPage.waitForTimeout(150);await merge.click();
 await deckPage.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.centerMerges.length===0);
 console.log('PASS: actual enlarged stack selection and merge/unmerge pointer controls');
 const clickDraw=async()=>{
   const b=await draw.boundingBox();assert.ok(b);
   const p={x:b.x+b.width/2,y:b.y+b.height/2};
   await deckPage.mouse.move(p.x,p.y);
   assert.equal(await draw.evaluate((n,p)=>document.elementFromPoint(p.x,p.y)?.closest('.seneternal-deck-draw')===n,p),true,'Draw button must win pointer hit-testing over deck art');
   await deckPage.mouse.click(p.x,p.y);
 };
 await clickDraw();
 await deckPage.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.some(o=>o.id==='deck-first'&&o.zone==='HAND'));
 const drop=async(id,half,deckId)=>{
   const source=deckPage.locator('.seneternal-held-card[data-game-card-id="'+id+'"]');
   const p=await source.evaluate(n=>{
     const b=n.getBoundingClientRect();
     for(let y=Math.ceil(Math.max(0,b.top))+4;y<Math.min(innerHeight,b.bottom);y+=5)
       for(let x=Math.ceil(Math.max(0,b.left))+4;x<Math.min(innerWidth,b.right);x+=5)
         if(document.elementFromPoint(x,y)?.closest('.seneternal-held-card')===n)return {x,y};
     throw Error('No accessible hand card: '+n.dataset.gameCardId);
   });
   const target=deckPage.locator('img[data-game-card-id="'+deckId+'"]');
   // Draw/insert commits replace the visible top card asynchronously.
   // Require the actual authoritative top ID and decoded artwork before
   // using its bounds; a valid drop still has to pass both UI/state checks.
   await deckPage.waitForFunction(id=>{
    const game=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game,host=document.querySelector('.pixi-host');
    const top=game?.objects.filter(o=>o.zone==='DECK'&&o.matSeat===0).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))[0];
    const img=[...host?.querySelectorAll('img[data-game-card-id]')??[]].find(n=>n.dataset.gameCardId===id);
    return top?.id===id&&host?.dataset.sceneReady===String(game.seq)&&img?.complete&&img.naturalWidth>0&&getComputedStyle(img).display!=='none'&&img.getBoundingClientRect().width>0;
   },deckId,{timeout:90000,polling:150});
   const b=await target.boundingBox();assert.ok(b,'Visible deck artwork required');
   const x=b.x+b.width/2,y=b.y+b.height*(half==='top'?.25:.75);
   await deckPage.mouse.move(p.x,p.y);await deckPage.mouse.down();
   await deckPage.mouse.move(x,y,{steps:12});
   const guide=deckPage.locator('.seneternal-deck-drop-guide');
   await guide.waitFor({state:'visible'});
   assert.equal(await guide.getAttribute('data-active'),half);
   assert.equal(await guide.locator('[data-deck-half="top"]').innerText(),'TOP');
   assert.equal(await guide.locator('[data-deck-half="bottom"]').innerText(),'BOTTOM');
   await deckPage.mouse.up();
   await deckPage.waitForFunction(id=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.some(o=>o.id===id&&o.zone==='DECK'&&!o.faceUp),id);
   await guide.waitFor({state:'hidden'});
 };
 try{
  await drop('drop-top','top','deck-last');
  await drop('drop-bottom','bottom','drop-top');
  assert.deepEqual((await state()).objects.filter(o=>o.zone==='DECK').sort((a,b)=>a.order-b.order).map(o=>o.id),['drop-top','deck-last','drop-bottom']);
  await clickDraw();
  await deckPage.waitForFunction(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game.objects.some(o=>o.id==='drop-top'&&o.zone==='HAND'));
  console.log('PASS: actual draw button hit target and two visible deck drop fields insert face-down cards in correct draw order');
 }catch(error){
  const diagnostic=await deckPage.evaluate(()=>({scene:document.querySelector('.pixi-host')?.dataset.sceneReady,game:JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game?.objects.map(o=>({id:o.id,zone:o.zone,order:o.order,faceUp:o.faceUp})),images:[...document.querySelectorAll('img[data-game-card-id]')].map(n=>({id:n.dataset.gameCardId,display:n.style.display,complete:n.complete,naturalWidth:n.naturalWidth,rect:n.getBoundingClientRect().toJSON()})),guide:document.querySelector('.seneternal-deck-drop-guide')?.getAttribute('style')}));
  await mkdir('ci-diagnostics',{recursive:true});await writeFile('ci-diagnostics/deck-drop-failure.json',JSON.stringify(diagnostic,null,2));
  console.error('Deck drop diagnostics:',JSON.stringify(diagnostic));try{await deckPage.screenshot({path:'ci-diagnostics/deck-drop-failure.png',timeout:15000});}catch{}throw error;
 }
 await deckPage.close();
 }
 if(suite==='all'||suite==='camera'){
 const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>console.error('Native camera browser error:',e));
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.error('Native camera console:',m.text());});
 const game=createGame('tcg','local',false);
 const cells=tcgMatCells(0),cell=cells.find(c=>c.row===1&&c.column===1),other=cells.find(c=>c.row===2&&c.column===1);
 // Serve actual deterministic image bytes, as the hand/flight suites do.
 // A missing fixture cannot qualify native texture upload.
 const image='http://127.0.0.1:5173/native-camera-art.svg';
 await page.route('**/native-camera-art.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352" viewBox="0 0 248 352"><rect width="248" height="352" rx="18" fill="#234c48"/><rect x="12" y="12" width="224" height="328" rx="12" fill="none" stroke="#d8b979" stroke-width="5"/><path d="M124 52L194 176L124 300L54 176Z" fill="#d8b979"/><circle cx="124" cy="176" r="38" fill="#326962"/></svg>'}));
 game.objects.push({id:'native-camera-card',kind:'card',name:'Native Camera Card',x:cell.x,y:cell.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'TABLE',owner:'local',order:1,matSeat:0,faceUrl:image,backUrl:image},{id:'native-camera-card-two',kind:'card',name:'Native Camera Card Two',x:other.x,y:other.y,rotation:0,faceUp:true,color:'#8fbdc1',zone:'TABLE',owner:'local',order:2,matSeat:0,faceUrl:image,backUrl:image});
 const deckCell=cells.find(c=>c.row===1&&c.column===2);
 for(let i=0;i<40;i++)game.objects.push({id:'native-deck-'+i,kind:'card',name:'Deck '+i,x:deckCell.x,y:deckCell.y,rotation:0,faceUp:false,color:'#8fbdc1',zone:'DECK',owner:'local',order:10+i,matSeat:0,faceUrl:image,backUrl:image});
 await page.addInitScript(g=>{
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'camera-smoke',title:'Camera smoke',updated:Date.now(),initial:g,game:g,history:[],seat:0}));
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
 },game);
 await page.goto('http://127.0.0.1:5173/');
 const overhead=page.locator('.pixi-host>canvas').first();
 await overhead.waitFor({state:'visible',timeout:120000});
 const toggle=page.getByRole('button',{name:/Camera: .*Switch camera view/});
 await toggle.waitFor({state:'visible'});
 await page.evaluate(()=>{window.__originalTableCanvas=document.querySelector('.pixi-host>canvas');window.__originalTableView=document.querySelector('.pixi-host')?.dataset.tableView;});
 const stage=page.locator('.seneternal-perspective-stage');
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game);
 const before=await state();
 const settingsGear=page.locator('.seneternal-card-mode-hud .seneternal-dock-settings');
 assert.equal(await settingsGear.count(),1);
 assert.ok(await settingsGear.evaluate(n=>n===n.parentElement.lastElementChild),'Settings must be the last segment of the gold dock');
 await mkdir('ci-diagnostics',{recursive:true});
 await page.waitForFunction(()=>['native-camera-card','native-camera-card-two'].every(id=>{const img=document.querySelector('img[data-game-card-id="'+id+'"]');return img?.complete&&img.naturalWidth>0;}));
 await assertMedallionPixels(page,'Overhead fit');
 const overheadScale=Number(await page.locator('.pixi-host').getAttribute('data-camera-transform').then(x=>x?.split(',')[2]));
 await page.keyboard.press('+');
 await page.waitForFunction(old=>Number(document.querySelector('.pixi-host')?.dataset.cameraTransform?.split(',')[2])>old+.001,overheadScale,{timeout:30000});
 await assertMedallionPixels(page,'Overhead zoomed');
 await page.keyboard.press('0');
 await page.screenshot({path:'ci-diagnostics/camera-overhead-reference.png'});
 await toggle.click();
 await stage.waitFor({state:'visible'});
 try{await page.waitForFunction(()=>Number(document.querySelector('.seneternal-perspective-stage')?.dataset.cameraFrames)>0);}
 catch(error){const info=await stage.evaluate(n=>({projection:n.dataset.cameraProjection,error:n.dataset.cameraError,host:document.querySelector('.pixi-host')?.getBoundingClientRect().toJSON(),surface:document.querySelector('.seneternal-camera-surface')?.getAttribute('style')}));await mkdir('ci-diagnostics',{recursive:true});await writeFile('ci-diagnostics/camera-projection.json',JSON.stringify(info,null,2));console.error('Camera diagnostics:',info);throw error;}
 assert.equal(await stage.getAttribute('data-camera-mode'),'free');
 await page.waitForFunction(()=>document.querySelector('.pixi-host>canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)')===window.__originalTableCanvas&&document.querySelector('.pixi-host')?.dataset.projectedCamera==='free');
 assert.equal(await page.locator('.pixi-host').evaluate(n=>n.inert),false,'Canonical renderer must remain live');
 const native=page.locator('.pixi-host>.seneternal-static-dice-3d');
 try{ await page.waitForFunction(()=>document.querySelector('.pixi-host>.seneternal-static-dice-3d')?.dataset.cameraSpace==='native-perspective'&&document.querySelector('.pixi-host>.seneternal-static-dice-3d')?.dataset.tableSolid==='true');
 }catch(error){
  const details=await page.locator('.pixi-host').evaluate(n=>({dataset:{...n.dataset},native:n.querySelector('.seneternal-static-dice-3d')?.outerHTML,originalCanvas:window.__originalTableCanvas?.outerHTML.slice(0,800)}));
  console.error('Native handoff failed',JSON.stringify(details));await writeFile('ci-diagnostics/native-handoff-failure.json',JSON.stringify(details,null,2));await page.screenshot({path:'ci-diagnostics/native-handoff-failure.png'}).catch(()=>{});throw error;
 }
 assert.equal(await native.evaluate(n=>getComputedStyle(n).transform),'none','Native solids must not be distorted by the planar compositor');
 const assertFloor=async()=>{
  try{
   await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.nativeScene==='ready'&&JSON.parse(h.dataset.nativeAssets||'{}').missing===0&&Number(h.dataset.nativeArtworks)>=2;},null,{timeout:120000,polling:150});
   const result=await page.locator('.pixi-host').evaluate(n=>({counts:JSON.parse(n.dataset.nativeAssets),topology:JSON.parse(n.dataset.nativeTopology),canvasOpacity:getComputedStyle(window.__originalTableCanvas).opacity,canvasTransform:getComputedStyle(window.__originalTableCanvas).transform,projectedCanvases:n.querySelectorAll('.seneternal-camera-surface canvas').length,cssFloor:n.querySelectorAll('.seneternal-native-floor').length}));
   assert.equal(result.topology.independent,true,'Floor and physical table must be sibling objects with an independent table pivot');assert.equal(result.topology.feet,6);assert.ok(result.topology.tableDepth>0&&result.topology.tableBottom>result.topology.floorZ,'Table body must be raised above the floor');assert.ok(result.topology.footError<.01,'Every support must contact the independent floor');
   assert.equal(result.counts.floor,1);assert.equal(result.counts.felt,1);assert.equal(result.counts.rim,1);assert.equal(result.counts.supports,6);
   assert.equal(result.counts.mat,12);assert.ok(result.counts.cards>=2);assert.ok(result.counts.drawer>=2);assert.ok(result.counts.book>=1);
   assert.equal(result.counts.missing,0);assert.equal(result.counts.cardLayers,42,'Every deck card must contribute physical depth');assert.ok(result.counts.maxCardDepth>19,'A 40-card deck has real physical height');assert.equal(result.canvasOpacity,'0');assert.equal(result.canvasTransform,'none');
   assert.equal(result.projectedCanvases,0);assert.equal(result.cssFloor,0);
   await writeFile('ci-diagnostics/native-scene-assets.json',JSON.stringify(result,null,2));
  }catch(error){
   const diagnostic=await page.locator('.pixi-host').evaluate(n=>({dataset:{...n.dataset},native:n.querySelector('.seneternal-static-dice-3d')?.outerHTML}));
   console.error('Native scene qualification:',diagnostic);await writeFile('ci-diagnostics/native-scene-failure.json',JSON.stringify(diagnostic,null,2));await page.screenshot({path:'ci-diagnostics/native-scene-failure.png'}).catch(()=>{});throw error;
  }
 };
 await assertFloor();
 // The camera previously adopted count and draw buttons into its
 // magnifying surface even though their CSS dimensions were already projected.
 const smallControls=await page.locator('.pixi-host').evaluate(n=>Array.from(n.querySelectorAll('.seneternal-stack-count')).map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {kind:el.className,direct:el.parentElement===n,w:r.width,h:r.height,visible:s.visibility==='visible'&&s.display!=='none'};}));
 const visibleControls=smallControls.filter(c=>c.visible);
 assert.ok(visibleControls.some(c=>c.kind.includes('seneternal-zone-merge'))&&visibleControls.some(c=>c.kind.includes('seneternal-deck-draw'))&&visibleControls.some(c=>!c.kind.includes('seneternal-zone-merge')&&!c.kind.includes('seneternal-deck-draw')),'Regular 3D must contain all three control types: '+JSON.stringify(smallControls));
 assert.ok(visibleControls.every(c=>c.direct&&c.w>=23.9&&Math.abs(c.w-c.h)<.1),'Regular 3D controls must be circular screen-space targets at their projected diameters: '+JSON.stringify(visibleControls));
 await assertMedallionPixels(page,'Regular 3D fit',['draw','merge','stack']);
 await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.scoreOrbCount==='12',null,{timeout:30000,polling:150});
 assert.equal(await page.locator('.seneternal-score-face').count(),0,'Physical score globes must not be duplicated by screen-space score faces');
 const globePixels=await page.evaluate(async()=>{const {qualifyScoreOrbRendering}=await import('/src/lib/ScoreOrbQualification.ts');return qualifyScoreOrbRendering();});
 assert.equal(globePixels.length,6,'Measure all three off-axis globes in both camera poses');
 for(const orb of globePixels){assert.ok(orb.width>=30&&orb.height>=30&&Math.abs(orb.width-orb.height)<=3&&orb.interiorInk>0,'Rendered globe must be round with visible interior score: '+JSON.stringify(orb));}
 await writeFile('ci-diagnostics/score-globe-roundness.json',JSON.stringify(globePixels,null,2));
 await page.screenshot({path:'ci-diagnostics/camera-native-angled.png'});
 const verifyNativeThrow=async()=>{
  // Capture the baseline BEFORE launch. Preserve evidence of native scene
  // membership and rendered frames even if a slow test driver misses the
  // transient airborne state. Still require real motion and four native draws.
  await page.evaluate(async()=>{
   const {roll3DDice}=await import('/src/lib/Dice3D.ts');
   const host=document.querySelector('.pixi-host'),width=host.clientWidth,height=host.clientHeight;
   window.__cameraFlight=[];window.__cameraFlightDone=false;window.__cameraFlightError=null;
   window.__cameraFlightBaseline=Number(host.dataset.nativeFlightFrames||0);
   window.__cameraFlightNative=false;
   window.__cameraFlightStop=roll3DDice({host,width,height,sources:[{sides:6,quantity:1,x:width*.48,y:height*.48,scale:.6}],aimX:35,aimY:10,durationMs:120,trays:[],obstacles:[],
    onFlightFrame:(ms,frames)=>{window.__cameraFlight.push({ms,frames});if(Number(host.dataset.nativeFlightCount)>0&&host.querySelector('.seneternal-dice-3d-layer')?.dataset.flightSpace==='native-perspective')window.__cameraFlightNative=true;},
    done:()=>{window.__cameraFlightDone=true;},canHandoff:()=>true,onError:e=>{window.__cameraFlightError=String(e);}});
  });
  const evidence=()=>page.evaluate(()=>{const h=document.querySelector('.pixi-host');return {native:window.__cameraFlightNative,baseline:window.__cameraFlightBaseline,draws:Number(h.dataset.nativeFlightFrames||0)-window.__cameraFlightBaseline,active:Number(h.dataset.nativeFlightCount||0),trace:window.__cameraFlight,done:window.__cameraFlightDone,error:window.__cameraFlightError,scene:h.dataset.nativeScene};});
  try{
   await page.waitForFunction(()=>window.__cameraFlightDone===true||window.__cameraFlightError!==null,null,{timeout:120000});
   const result=await evidence();
   assert.equal(result.error,null,'Real Cannon flight must not fail');
   assert.equal(result.done,true);
   assert.equal(result.native,true,'Airborne die must join the persistent perspective scene');
   assert.ok(result.draws>=4,'At least four native render frames: '+JSON.stringify(result));
   assert.ok(result.trace.length>=3&&result.trace.some(f=>Math.abs(f.frames[0].x-result.trace[0].frames[0].x)>1||Math.abs(f.frames[0].altitude-result.trace[0].frames[0].altitude)>1),'Real physics motion required');
   await page.waitForFunction(()=>Number(document.querySelector('.pixi-host')?.dataset.nativeFlightCount)===0);
   await writeFile('ci-diagnostics/native-flight-'+await stage.getAttribute('data-camera-mode')+'.json',JSON.stringify(result,null,2));
  }catch(error){
   const result=await evidence();console.error('Native flight qualification:',JSON.stringify(result));
   await writeFile('ci-diagnostics/native-flight-failure.json',JSON.stringify(result,null,2));
   await page.screenshot({path:'ci-diagnostics/native-flight-failure.png',timeout:15000}).catch(()=>{});throw error;
  }finally{await page.evaluate(()=>window.__cameraFlightStop?.());}
 };
 await verifyNativeThrow();
 const projection=await page.locator('.seneternal-camera-surface').evaluate(n=>{
   const style=getComputedStyle(n),matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform);
   const host=n.closest('.pixi-host'),w=host.clientWidth,h=host.clientHeight;
   const p=matrix.transformPoint(new DOMPoint(w/2,h/2)),q=matrix.transformPoint(new DOMPoint(w/2,h/2+100));
   const a=matrix.transformPoint(new DOMPoint(w/2+100,h/2));
   return {applied:style.transform,inline:n.style.transform,is2D:matrix.is2D,perspective:Math.abs(matrix.m14)+Math.abs(matrix.m24),centerError:Math.hypot(p.x/p.w-w/2,p.y/p.w-h/2),vertical:Math.abs(q.y/q.w-p.y/p.w),horizontal:Math.abs(a.x/a.w-p.x/p.w)};
 });
 assert.ok(!projection.is2D&&projection.perspective>0&&projection.centerError<1&&projection.vertical>70&&projection.horizontal>100,'Camera projection/scale mismatch: '+JSON.stringify(projection));
 await page.waitForTimeout(500);
 const idle=await stage.getAttribute('data-camera-frames');
 await page.waitForTimeout(500);
 assert.equal(await stage.getAttribute('data-camera-frames'),idle,'Idle perspective renderer continued drawing');
 try{
  // A React mode label can update before the effect has adopted the canvas
  // and installed its new native pointer handlers. Wait for the applied mode.
  await page.waitForFunction(()=>{
   const stage=document.querySelector('.seneternal-perspective-stage'),host=document.querySelector('.pixi-host');
   return stage?.dataset.cameraMode==='free'&&host?.dataset.projectedCamera==='free'&&Number(stage.dataset.cameraFrames)>0&&document.querySelector('.pixi-host>canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)')===window.__originalTableCanvas;
  });
  const canvas=page.locator('.pixi-host>canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)').first();
  // Qualify zoom near our actual deck BEFORE looking away. A free
  // right/down orbit can deliberately frame no local actionable controls.
  // Use a real wheel on exposed tabletop beside the draw medallion,
  // then require each control type still in view and hit-testable.
  const zoomPoint=await page.locator('.pixi-host').evaluate(host=>{
   const draw=host.querySelector('[data-draw-pile="deck"]'),canvas=host.querySelector('canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)');
   const b=draw?.getBoundingClientRect();if(!b||!canvas)throw Error('Missing local deck for zoom test');
   const x=b.x+b.width/2,y=b.y+b.height/2;
   for(const r of [26,40,60,80])for(const [u,v] of [[0,-1],[1,0],[-1,0],[0,1],[.7,-.7],[-.7,-.7]]){
    const px=x+r*u,py=y+r*v;if(document.elementFromPoint(px,py)===canvas)return {x:px,y:py};
   }
   throw Error('No exposed local deck-adjacent canvas for zoom test');
  });
  const zoomBefore=await stage.getAttribute('data-camera-eye');
  await page.mouse.move(zoomPoint.x,zoomPoint.y);await page.mouse.wheel(0,-72);
  await page.waitForFunction(before=>document.querySelector('.seneternal-perspective-stage')?.dataset.cameraEye!==before,zoomBefore);
  await assertMedallionPixels(page,'Regular 3D local board zoomed',['draw','merge','stack']);
  const p=await canvas.evaluate(n=>{
   const b=n.getBoundingClientRect(),h=n.closest('.pixi-host').getBoundingClientRect();
   const left=Math.max(0,b.left,h.left),right=Math.min(innerWidth,b.right,h.right),top=Math.max(0,b.top,h.top),bottom=Math.min(innerHeight,b.bottom,h.bottom);
   for(const fy of [.4,.5,.3,.6,.2,.7])for(const fx of [.5,.4,.6,.3,.7]){
    const x=left+(right-left)*fx,y=top+(bottom-top)*fy;
    if(document.elementFromPoint(x,y)===n&&x+65<right&&y+35<bottom)return {x,y};
   }
   throw Error('No exposed projected canvas point for a native orbit drag');
  });
  const prior=await stage.evaluate(n=>({frames:Number(n.dataset.cameraFrames),projection:n.dataset.cameraProjection,eye:JSON.parse(n.dataset.cameraEye),facing:JSON.parse(n.dataset.cameraFacing),lens:Number(n.dataset.cameraFocalLength)}));
  await page.mouse.move(p.x,p.y);await page.mouse.down({button:'right'});
  try{
   await page.waitForFunction(()=>document.querySelector('.seneternal-perspective-stage')?.dataset.cameraOrbit==='active');
   await page.mouse.move(p.x+65,p.y+35,{steps:5});
   await page.waitForFunction(prior=>{
    const n=document.querySelector('.seneternal-perspective-stage');
    return Number(n?.dataset.cameraFrames)>prior.frames&&n.dataset.cameraProjection!==prior.projection;
   },prior);
  }finally{await page.mouse.up({button:'right'});}
  await page.waitForFunction(()=>!document.querySelector('.seneternal-perspective-stage')?.dataset.cameraOrbit);
  const looked=await stage.evaluate(n=>({eye:JSON.parse(n.dataset.cameraEye),facing:JSON.parse(n.dataset.cameraFacing),lens:Number(n.dataset.cameraFocalLength)}));
  // A released gesture must have applied every pixel, even when the
  // final move and pointerup arrive before the next software-rendered frame.
  const expectedFacing=await page.evaluate(async facing=>{
   const {freeCameraBasis}=await import('/src/lib/tableCameraProjection.ts');
   const yaw=Math.atan2(-facing[0],facing[1]),tilt=Math.acos(-facing[2]);
   return freeCameraBasis(yaw-65*.006,Math.max(.025,Math.min(Math.PI-.025,tilt-35*.004))).forward;
  },prior.facing);
  assert.ok(Math.hypot(...looked.facing.map((v,i)=>v-expectedFacing[i]))<1e-6,'Pointer release must publish the complete drag orientation');
  assert.deepEqual(looked.eye,prior.eye,'Rotating must not orbit or translate the camera');
  assert.equal(looked.lens,prior.lens,'Rotating must not zoom the lens');
  assert.ok(looked.facing[0]>prior.facing[0]&&looked.facing[2]<prior.facing[2],'Right/down drag must look right/down');
  await page.evaluate(()=>document.querySelector('.pixi-host').dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{ratio:1.12}})));
  await page.waitForFunction(eye=>document.querySelector('.seneternal-perspective-stage')?.dataset.cameraEye!==JSON.stringify(eye),looked.eye);
  const moved=await stage.evaluate(n=>({eye:JSON.parse(n.dataset.cameraEye),facing:JSON.parse(n.dataset.cameraFacing),lens:Number(n.dataset.cameraFocalLength)}));
  assert.deepEqual(moved.facing,looked.facing);assert.equal(moved.lens,looked.lens);
  const delta=moved.eye.map((v,i)=>v-looked.eye[i]),along=delta.reduce((sum,v,i)=>sum+v*looked.facing[i],0);
  assert.ok(along>0&&Math.hypot(...delta.map((v,i)=>v-along*looked.facing[i]))<1e-6,'Zoom must be forward translation along the viewing ray');
 }catch(error){
  const info=await page.evaluate(()=>({stage:document.querySelector('.seneternal-perspective-stage')?.outerHTML,host:document.querySelector('.pixi-host')?.outerHTML.slice(0,1000),surface:document.querySelector('.seneternal-camera-surface')?.getAttribute('style'),canvas:document.querySelector('.seneternal-camera-surface>canvas')?.getBoundingClientRect().toJSON()}));
  await mkdir('ci-diagnostics',{recursive:true});await writeFile('ci-diagnostics/camera-orbit-failure.json',JSON.stringify(info,null,2));
  console.error('Camera orbit diagnostics:',info);try{await page.screenshot({path:'ci-diagnostics/camera-orbit-failure.png',timeout:15000});}catch{}throw error;
 }
 await assertFloor();
 await page.screenshot({path:'ci-diagnostics/camera-native-orbit.png'});
 await verifyNativeThrow();
 await page.keyboard.press('Escape');
 assert.equal(await stage.getAttribute('data-camera-mode'),'free','Escape must not leave a perspective view');
 await toggle.click();
 await stage.waitFor({state:'detached'});await overhead.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('.pixi-host>.seneternal-static-dice-3d')?.dataset.cameraSpace);
 const restored=await overhead.evaluate(n=>({opacity:getComputedStyle(n).opacity,transition:getComputedStyle(n).transitionProperty,projected:n.closest('.pixi-host').dataset.projectedCamera,native:n.closest('.pixi-host').dataset.nativeScene,overlay:n.closest('.pixi-host').querySelector('.seneternal-camera-surface')!==null}));
 assert.equal(restored.opacity,'1','Original overhead rendering must be restored');
 assert.equal(restored.transition,'none','Canvas visibility must never interpolate during camera handoff');
 assert.equal(restored.projected,undefined,'Perspective input state must be cleared');
 assert.equal(restored.native,undefined,'Native scene readiness must be cleared');
 assert.equal(restored.overlay,false,'No projected overlays may remain in overhead');
 await page.screenshot({path:'ci-diagnostics/camera-overhead-restored.png'});
 assert.ok(await page.evaluate(()=>document.querySelector('.pixi-host>canvas')===window.__originalTableCanvas&&document.querySelector('.pixi-host')?.dataset.tableView===window.__originalTableView&&!document.querySelector('.pixi-host')?.inert),'Overhead canvas or view was replaced');
 assert.deepEqual(await state(),before,'Camera navigation changed authoritative game state');
 console.log('PASS: native 3D room, separate tabletop surfaces, independent physical assets, two uploaded card textures, original input canvas and unchanged game state');
 await page.close();
 // Exercise the actual default rather than an explicitly overhead fixture.
 const startupPage=await browser.newPage({viewport:{width:957,height:672},deviceScaleFactor:1,reducedMotion:'reduce'});
 await startupPage.route('**/native-camera-art.svg',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" fill="#234c48"/></svg>'}));
 await startupPage.addInitScript(g=>{
  localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'camera-startup',title:'Camera startup',updated:Date.now(),initial:g,game:g,history:[],seat:0}));
  localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'radial'}));
  window.__startupFrames=[];
  const sample=()=>{const host=document.querySelector('.pixi-host'),canvas=host?.querySelector('canvas:not(.seneternal-static-dice-3d):not(.seneternal-score-foreground)');if(canvas&&getComputedStyle(canvas).visibility==='visible'&&Number(getComputedStyle(canvas).opacity)>0)window.__startupFrames.push('overhead');if(!host?.dataset.nativeStartupComplete)requestAnimationFrame(sample);};
  requestAnimationFrame(sample);
 },game);
 await startupPage.goto('http://127.0.0.1:5173/');
 await startupPage.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.nativeStartupComplete==='true'&&document.querySelector('.pixi-host>.seneternal-static-dice-3d')?.dataset.cameraSpace==='native-perspective',null,{timeout:120000,polling:150});
 const startup=await startupPage.evaluate(()=>({mode:document.querySelector('.seneternal-perspective-stage')?.dataset.cameraMode,frames:window.__startupFrames,elapsedMs:performance.now(),prefs:JSON.parse(localStorage.getItem('seneternal.table-control-prefs.v1'))}));
 assert.equal(startup.mode,'tcg');assert.equal(startup.prefs.controlMode,'card');assert.equal(startup.frames.length,0,'No visible overhead frame before 3D startup');
 await startupPage.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.nativeScene==='ready'&&JSON.parse(h.dataset.nativeAssets||'{}').missing===0;},null,{timeout:120000,polling:150});
 await writeFile('ci-diagnostics/native-3d-startup.json',JSON.stringify(startup,null,2));
 console.log('PASS: native 3D is the first presented tabletop',JSON.stringify(startup));
 await startupPage.close();
 }
}finally{await browser?.close();vite.kill();}
