import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {chromium} from 'playwright';import {RADIAL_ACTIONS} from '../apps/web/src/lib/radialWheel.ts';
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:5173/test-fixtures/controls.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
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
}finally{await browser?.close();vite.kill();}
