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
 const card=page.getByRole('button',{name:/Reveal Gesture Test/});await card.waitFor({state:'visible'});
 for(let i=0;i<10;i++){
  const bounds=await card.boundingBox();await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await page.mouse.down();
  await page.getByRole('dialog',{name:/Enlarged Gesture Test/}).waitFor({state:'visible',timeout:3000});await page.mouse.up();
  await page.keyboard.press('Escape');await page.getByRole('dialog',{name:/Enlarged Gesture Test/}).waitFor({state:'detached',timeout:3000});
 }
 console.log('PASS: deckbuilder stationary hold to fullscreen and dismiss 10/10');
}finally{await browser?.close();vite.kill();}
