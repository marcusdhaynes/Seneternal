import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFile,rm} from 'node:fs/promises';
import {chromium} from 'playwright';
const port=5299,base='http://127.0.0.1:'+port;
const html='apps/web/inspection-smoke.html', source='apps/web/inspection-smoke.tsx';
let vite,browser;
try{
 await writeFile(html,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/inspection-smoke.tsx"></script>',{flag:'wx'});
 await writeFile(source,`import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import './src/styles.css';import UprightInspection from './src/components/UprightInspection';function Test(){const [active,setActive]=useState(false);const art=<div className="seneternal-full-card-fallback">Card</div>;return <div className="seneternal-full-card-peek seneternal-group-peek"><div className="seneternal-peek-cards" style={{'--peek-count':1} as React.CSSProperties}><div className="seneternal-inspection-pair is-rotated" style={{'--inspection-width':88,'--inspection-height':62,'--inspection-rotation':'90deg','--inspection-fit':.975} as React.CSSProperties}><div className="seneternal-peek-card has-live-inspection"><div className="seneternal-live-inspection-art">{art}</div></div><UprightInspection active={active} onToggle={()=>setActive(x=>!x)} onLeave={()=>setActive(false)}>{art}</UprightInspection></div></div></div>}createRoot(document.getElementById('root')!).render(<Test/>);`,{flag:'wx'});
 vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
 for(let i=0;i<80;i++){try{if((await fetch(base+'/inspection-smoke.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 await page.goto(base+'/inspection-smoke.html');const lens=page.getByRole('button',{name:'Upright card preview'});await lens.waitFor();
 const box=await lens.boundingBox(),parent=await page.locator('.seneternal-peek-card').boundingBox();
 assert.ok(box.height>parent.height&&box.height>500);assert.ok(box.x>parent.x+parent.width-1);
 assert.equal(await lens.evaluate(el=>getComputedStyle(el).opacity),'0.25');
 const x=box.x+box.width*.3,y=box.y+box.height*.7;
 await page.mouse.move(x,y);await page.mouse.wheel(0,-250);
 await page.waitForFunction(()=>{const e=document.querySelector('.seneternal-upright-inspection'),z=Number(e.dataset.zoom),a=e.getBoundingClientRect(),b=e.querySelector('.seneternal-upright-lens').getBoundingClientRect();return z>1.1&&Math.abs(b.width/a.width-z)<.02});
 const after=await lens.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.querySelector('.seneternal-upright-lens').getBoundingClientRect();return {ax:(b.x-a.x)/a.width,ay:(b.y-a.y)/a.height,z:b.width/a.width,clip:getComputedStyle(el).overflow};});
 assert.ok(after.z>1.1);assert.equal(after.clip,'hidden');assert.ok(Math.abs(after.ax-.3*(1-after.z))<.01&&Math.abs(after.ay-.7*(1-after.z))<.01);
 await page.mouse.down();await page.mouse.move(x+50,y+30,{steps:4});await page.mouse.up();
 await page.waitForFunction(previous=>{const e=document.querySelector('.seneternal-upright-inspection'),a=e.getBoundingClientRect(),b=e.querySelector('.seneternal-upright-lens').getBoundingClientRect();return b.x-a.x>previous+10;},after.ax*box.width);
 const dragged=await lens.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.querySelector('.seneternal-upright-lens').getBoundingClientRect();return {x:a.x,y:a.y,width:a.width,height:a.height,off:b.x-a.x};});
 assert.ok(dragged.off>after.ax*box.width+10,JSON.stringify({after,dragged,box}));assert.deepEqual([dragged.x,dragged.y,dragged.width,dragged.height],[box.x,box.y,box.width,box.height]);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250);
 const portrait=await lens.boundingBox(),angled=await page.locator('.seneternal-peek-card').boundingBox();
 assert.ok(portrait.y>=angled.y+angled.height&&portrait.y+portrait.height<=844&&portrait.width<=390);
 await lens.focus();await page.keyboard.press('0');await page.waitForFunction(()=>document.querySelector('.seneternal-upright-inspection').dataset.zoom==='1');
 console.log('PASS actual mouse cursor zoom, bounded pan, fixed outer card, portrait vertical and keyboard reset');
 const touch=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await touch.goto(base+'/inspection-smoke.html');
 const touchLens=touch.getByRole('button',{name:'Upright card preview'});await touchLens.waitFor();
 const b=await touchLens.boundingBox();assert.ok(b&&b.width>100);
 const cdp=await touch.context().newCDPSession(touch),cx=b.x+b.width/2,cy=b.y+b.height/2;
 const dispatch=(type,span)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:cx-span,y:cy,id:1},{x:cx+span,y:cy,id:2}]});
 await dispatch('touchStart',20);await dispatch('touchMove',65);await dispatch('touchEnd',0);
 await touch.waitForFunction(()=>Number(document.querySelector('.seneternal-upright-inspection').dataset.zoom)>2);
 const afterPinch=await touchLens.boundingBox();assert.deepEqual(afterPinch,b,'Pinch must not enlarge card outer bounds');
 console.log('PASS actual touch pinch keeps fixed card viewport');

}finally{await browser?.close();vite?.kill();await Promise.allSettled([rm(html),rm(source)]);}
