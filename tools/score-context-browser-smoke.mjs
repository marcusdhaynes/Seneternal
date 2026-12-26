import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {chromium} from 'playwright';
import {writeFile,rm} from 'node:fs/promises';import {randomUUID} from 'node:crypto';
const name='score-context-'+randomUUID(),fixture='apps/web/'+name+'.html';
const port=String(process.env.SENETERNAL_WEB_PORT||5299);
await writeFile(fixture,"<!doctype html><div id=\"host\" style=\"position:relative;width:320px;height:240px\"><canvas id=\"input\" style=\"width:100%;height:100%\"></canvas></div><script type=\"module\">\nimport {createStaticDice3D} from '/src/lib/Dice3DStatic.ts';\nimport {setScoreOrbSource} from '/src/lib/ScoreOrbScene.ts';\nconst host=document.querySelector('#host'),input=document.querySelector('#input');\nsetScoreOrbSource(host,{app:{screen:{width:320,height:240}},read:()=>[{seat:0,x:160,y:100,angle:0,scale:1,value:17,turn:'active'}]});\nconst renderer=createStaticDice3D(host,input,()=>({width:host.clientWidth,height:host.clientHeight}));\nrenderer.sync(true);\nwindow.proof={renderer,host,input};\n</script>\n",{flag:'wx'});
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',port,'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
try{
 const url='http://127.0.0.1:'+port+'/'+name+'.html';for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,executablePath:process.env.SENETERNAL_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage();page.on('pageerror',e=>console.log(e));await page.goto(url);await page.waitForFunction(()=>!!window.proof,null,{timeout:30000});
 const r=await page.evaluate(()=>({active:document.querySelector('#host').dataset.scoreForeground,w:document.querySelector('.seneternal-score-foreground').width,h:document.querySelector('.seneternal-score-foreground').height}));
 assert.equal(r.active,'active');assert.equal(r.w,320);assert.equal(r.h,240);
 await page.evaluate(()=>{const {host,renderer}=window.proof;host.style.width='480px';host.style.height='360px';renderer.sync(true);});
 const size=await page.locator('.seneternal-score-foreground').evaluate(c=>[c.width,c.height]);assert.deepEqual(size,[480,360]);
 await page.evaluate(()=>{const c=document.querySelector('.seneternal-score-foreground'),gl=c.getContext('webgl2');window.loss=gl.getExtension('WEBGL_lose_context');window.loss.loseContext();});
 await page.waitForFunction(()=>document.querySelector('#host').dataset.scoreForeground==='fallback',null,{timeout:10000});
 assert.equal(await page.locator('.seneternal-static-dice-3d').count(),1);
 await page.evaluate(()=>window.loss.restoreContext());
 await page.waitForFunction(()=>document.querySelector('#host').dataset.scoreForeground==='active',null,{timeout:15000});
 await page.evaluate(()=>window.proof.renderer.destroy());
 assert.equal(await page.locator('.seneternal-score-foreground,.seneternal-static-dice-3d').count(),0);
 console.log('PASS actual score-only WebGL resize, loss fallback, restoration and canvas cleanup');
 const denied=await browser.newPage();
 await denied.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext,seen=new WeakSet();let webglCanvases=0;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'||type==='webgl'){if(!seen.has(this)){seen.add(this);webglCanvases++;}if(webglCanvases>1)return null;}return original.call(this,type,...args);};});
 await denied.goto(url);await denied.waitForFunction(()=>!!window.proof,null,{timeout:30000});
 assert.equal(await denied.locator('#host').getAttribute('data-score-foreground'),'fallback');
 assert.equal(await denied.locator('.seneternal-static-dice-3d').count(),1);
 assert.equal(await denied.locator('.seneternal-score-foreground').count(),0);
 await denied.evaluate(()=>window.proof.renderer.destroy());
 assert.equal(await denied.locator('.seneternal-static-dice-3d').count(),0);
 console.log('PASS second context creation denied: original native table remains usable and cleans up');

}finally{await browser?.close();vite.kill('SIGTERM');await rm(fixture,{force:true});}
