// Real WebGL pixel smoke using the actual score orb scene; isolated browser.
import {spawn} from 'node:child_process';
import {writeFile,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.SENETERNAL_PLAYWRIGHT||'playwright');
const name='turn-orb-shader-'+randomUUID(),port=Number(process.env.SENETERNAL_WEB_PORT||5295),url='http://127.0.0.1:'+port;
const html='apps/web/'+name+'.html',js='apps/web/'+name+'.js';
let vite,browser;
try{
 await writeFile(html,'<!doctype html><canvas id="out"></canvas><script type="module" src="/'+name+'.js"></script>',{flag:'wx'});
 await writeFile(js,"import * as THREE from 'three';\nimport {createScoreOrbScene,setScoreOrbSource,writeTurnOrbColors,readTurnOrbColors} from './src/lib/ScoreOrbScene.ts';\nconst host=document.createElement('div'),scene=new THREE.Scene();\nconst renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#out'),antialias:true,preserveDrawingBuffer:true});\nrenderer.setSize(256,256);const target=new THREE.WebGLRenderTarget(256,256);\nconst camera=new THREE.OrthographicCamera(0,256,256,0,0.1,2000);camera.position.set(0,0,1000);camera.lookAt(0,0,0);camera.updateProjectionMatrix();\nconst orb=createScoreOrbScene(host,scene);\nlet phase='idle';setScoreOrbSource(host,{app:{screen:{width:256,height:256}},read:()=>[{seat:0,value:8,unit:1,x:128,y:128,scale:1,angle:0,turn:phase}]});\nfunction pixels(){orb.sync(256,256);orb.orient(camera,256);renderer.setRenderTarget(target);renderer.render(scene,camera);const buf=new Uint8Array(4*256*256);renderer.readRenderTargetPixels(target,0,0,256,256,buf);let rgb=[0,0,0];for(let y=110;y<145;y++)for(let x=110;x<145;x++){for(let c=0;c<3;c++)rgb[c]+=buf[(y*256+x)*4+c];}return rgb;}\nwindow.proof=async()=>{let idle=pixels();phase='active';let active=pixels();await new Promise(r=>setTimeout(r,220));const still=pixels();phase='pending';const a=pixels();await new Promise(r=>setTimeout(r,560));const b=pixels();writeTurnOrbColors({...readTurnOrbColors(),first:'#0000ff',pulse:true});phase='active';const custom=pixels();await new Promise(r=>setTimeout(r,220));const pulsed=pixels();await new Promise(r=>setTimeout(r,137));const pulsed2=pixels();return {idle,active,still,a,b,custom,pulsed,pulsed2,preferences:readTurnOrbColors()};}\n",{flag:'wx'});
 vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
 for(let i=0;i<60;i++){try{if((await fetch(url+'/'+name+'.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage();page.on('pageerror',e=>console.error(e));await page.goto(url+'/'+name+'.html');await page.waitForFunction(()=>!!window.proof,null,{timeout:60000});
 const r=await page.evaluate(()=>window.proof());console.log(r);
 assert.ok(r.idle[0]>r.idle[1],'inactive red');assert.ok(r.active[1]>r.active[0]&&r.active[1]>r.active[2],'active green');assert.deepEqual(r.active,r.still,'active pulse off by default');assert.notDeepEqual(r.a,r.b);const gold=r.a[0]>r.b[0]?r.a:r.b;assert.ok(gold[0]>gold[2]&&gold[1]>gold[2],'pending blinks gold');assert.ok(r.custom[2]>r.custom[0]);assert.ok([r.pulsed,r.pulsed2].some(sample=>sample.some((v,i)=>v!==r.custom[i])),'explicit pulse is animated');assert.equal(r.preferences.pulse,true);
 console.log('PASS: actual WebGL shader glow, blink, custom color pixels');
}finally{await browser?.close();vite?.kill('SIGTERM');await Promise.allSettled([rm(html),rm(js)]);}
