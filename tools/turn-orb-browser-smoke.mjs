// Isolated two-player UI smoke. No production account, endpoint or room is used.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {tcgMatCells} from '../packages/core/src/index.ts';
const {chromium}=await import(process.env.SENETERNAL_PLAYWRIGHT||'playwright');
const data=await mkdtemp(join(tmpdir(),'seneternal-ui-'));
const webPort=Number(process.env.SENETERNAL_WEB_PORT||5177),relayPort=Number(process.env.SENETERNAL_RELAY_PORT||8788);
const webRoot='http://127.0.0.1:'+webPort,relayRoot='http://127.0.0.1:'+relayPort;
const relay=spawn(process.execPath,['--experimental-strip-types','apps/server/src/index.ts'],{env:{...process.env,PORT:String(relayPort),SENETERNAL_DATA_DIR:data},stdio:'inherit'});
const web=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(webPort),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
const room='ui-'+randomUUID().slice(0,8),a={actor:'player_alpha',token:'a'.repeat(64)},b={actor:'player_beta',token:'b'.repeat(64)};
const req=async(path,player,extra={})=>{
 const r=await fetch(relayRoot+'/api/room/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,kind:'tcg',...player,...extra})});const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;
};
const action=async(type,payload,player=a,id=randomUUID())=>req('command',player,{command:{id,actor:player.actor,type,payload}});
async function ready(url){for(let i=0;i<80;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,250));}throw Error('Unable to reach '+url);}
let browser;
try{
 await Promise.all([ready(webRoot),ready(relayRoot+'/health')]);
 await req('join',a,{seat:0,name:'Alpha'});await req('join',b,{seat:5,name:'Beta'});
 const ghost={actor:'departed_ghost',token:'c'.repeat(64)};await req('join',ghost,{seat:1,name:'Departed'});await req('leave',ghost);
 for(const [player,seat] of [[a,0],[b,5]]){
  const pos=tcgMatCells(seat).find(c=>c.row===3&&c.column===1);
  await action('ADD_MANY',{objects:[{id:'starter-'+seat,kind:'card',name:'Orb Test '+seat,x:pos.x,y:pos.y,matSeat:seat,faceUrl:webRoot+'/card-back.svg',backUrl:webRoot+'/card-back.svg',faceUp:true,zone:'HAND',rotation:0,color:'#aabbcc',order:0}]},player);
 }
 browser=await chromium.launch({headless:true,executablePath:process.env.SENETERNAL_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const pages=[];
 for(const player of [a,b]){
   const context=await browser.newContext({viewport:{width:1000,height:800},reducedMotion:'reduce'});
   await context.route('**/*',r=>{
    const u=r.request().url();
    if(/\/(?:secret-front-\d+|card-back)\.svg$/.test(u))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="124" height="176"><rect width="124" height="176" fill="'+(u.includes('secret-front')?'#559966':'#4b2841')+'"/></svg>'});
    if(u.startsWith(webRoot)||u.startsWith(relayRoot)||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();
    return r.abort();
   });
   await context.addInitScript(({player})=>{
    localStorage.setItem('seneternal.actor.v1',player.actor);localStorage.setItem('seneternal.player-token.v1',player.token);
    localStorage.setItem('seneternal.hand.hold.view','true');localStorage.setItem('seneternal.hand.play00','false');
    localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
    localStorage.setItem('seneternal.selection.auto','false');
    localStorage.setItem('seneternal.held-hand.prefs.v1',JSON.stringify({microHand:false}));
   },{player});
   const page=await context.newPage();
   page.on('pageerror',e=>console.error('browser',player.actor,e.message));
   pages.push(page);
 }
 const [owner,opponent]=pages;
 const url=webRoot+'/?room='+room+'&relay='+encodeURIComponent('ws://127.0.0.1:'+relayPort);
 await Promise.all(pages.map(p=>p.goto(url)));
 const orb=page=>page.getByRole('button',{name:'Move score counter'});
 const phase=async(page,value)=>page.waitForFunction(v=>document.querySelector('.seneternal-player-score')?.dataset.turnOrbState===v,value,{timeout:60000});
 for(const [i,page] of pages.entries()){
  await page.getByRole('button',{name:'Hand card Orb Test '+[0,5][i],exact:true}).waitFor({state:'visible',timeout:120000});
  await page.waitForFunction(()=>!!document.querySelector('.pixi-host canvas')&&!!document.querySelector('.pixi-host')?.dataset.cameraTransform,null,{timeout:120000});
  const focus=page.locator('.seneternal-view-choice button[title="Me"]');
  const clickFocus=async()=>{await focus.waitFor({state:'visible',timeout:60000});const b=await focus.boundingBox();assert.ok(b);await page.mouse.click(b.x+b.width/2,b.y+b.height/2);};
  if(await focus.getAttribute('aria-expanded')!=='true'){await clickFocus();await page.waitForFunction(()=>document.querySelector('.focus-current')?.getAttribute('aria-expanded')==='true',null,{timeout:60000});}
  await clickFocus();await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='self',null,{timeout:60000});
  await orb(page).waitFor({state:'visible',timeout:120000});
 }
 const pointerClick=async(page,hold=false)=>{
  const point=await orb(page).evaluate(n=>{const r=n.getBoundingClientRect();for(let y=Math.max(0,r.top)+3;y<Math.min(innerHeight,r.bottom);y+=4)for(let x=Math.max(0,r.left)+3;x<Math.min(innerWidth,r.right);x+=4)if(document.elementFromPoint(x,y)===n)return{x,y};throw Error('No exposed score orb pointer target');});
  if(hold){await page.mouse.move(point.x,point.y);await page.mouse.down();await page.waitForTimeout(800);await page.mouse.up();}else await page.mouse.click(point.x,point.y);
 };
 await phase(owner,'pending');await phase(opponent,'pending');
 await pointerClick(opponent);
 await phase(opponent,'active');assert.equal((await req('sync',a)).state.turnSeat,5);
 await pointerClick(opponent);
 await phase(opponent,'idle');await phase(owner,'active');
 await pointerClick(owner);await phase(owner,'idle');await phase(opponent,'active');
 const final=(await req('sync',a)).state;
 assert.equal(final.turnOrb.actor,b.actor);assert.equal(final.round,2);
 assert.equal(final.playerScores?.[5]?.value??0,0);
 console.log('PASS: two real browser score orb clicks claim, immediately hand off, wrap; scores unchanged');
 await action('PLAYER_SCORE',{seat:0,action:'turn-direction',direction:'choice'});
 await pointerClick(opponent);await phase(owner,'pending');await phase(opponent,'pending');
 await pointerClick(owner);await phase(owner,'active');await phase(opponent,'idle');
 assert.equal((await req('sync',a)).state.turnOrb.actor,a.actor);
 console.log('PASS: Players Choice reopens both real eligible orbs; either may claim');
 await pointerClick(owner,true);await phase(owner,'pending');await phase(opponent,'pending');
 assert.equal((await req('sync',a)).state.turnOrb.phase,'open');
 await pointerClick(owner);await phase(owner,'active');
 console.log('PASS: hold reset opens all orbs without a follow-through click');
 const plus=owner.getByRole('button',{name:'Increase player score'});
 await plus.click({timeout:60000});
 const waitScore=async(value)=>{for(let n=0;n<100;n++){const snap=await req('sync',b);if((snap.state.playerScores?.[0]?.value??0)===value)return;await new Promise(r=>setTimeout(r,100));}throw Error('Online score did not reach '+value);};
 await waitScore(1);
 const undo=owner.getByRole('button',{name:'Undo last action'}),redo=owner.getByRole('button',{name:'Redo last undone action'});
 await undo.click({timeout:60000});await waitScore(0);
 await redo.click({timeout:60000});await waitScore(1);
 await owner.getByRole('button',{name:'Open complete action receipt'}).click({timeout:60000});
 const log=owner.getByRole('dialog',{name:'Seneternal action log'});
 await log.waitFor({state:'visible'});
 const rows=await log.locator('tbody tr').evaluateAll(rows=>rows.slice(0,3).map(r=>r.innerText));
 assert.match(rows[0],/Redo[\s\S]*Player score · adjust/);assert.match(rows[1],/Undo[\s\S]*Player score · adjust/);
 await log.getByRole('button',{name:'Close receipt'}).click({timeout:60000});
 console.log('PASS: online undo/forward buttons enact server-approved score history and display shared audit rows');

 // Concurrent first clicks must serialize at the actual authoritative relay.
 const raceRoom='race-'+randomUUID().slice(0,10);
 await req('join',a,{room:raceRoom,seat:0});await req('join',b,{room:raceRoom,seat:1});
 const race=async(player,seat)=>fetch(relayRoot+'/api/room/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:raceRoom,kind:'tcg',...player,command:{id:randomUUID(),actor:player.actor,type:'PLAYER_SCORE',payload:{seat,action:'turn',nonce:null}}})});
 const results=await Promise.all([race(a,0),race(b,1)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
 assert.equal((await req('sync',a,{room:raceRoom})).state.turnOrb.phase,'active');
 console.log('PASS: simultaneous HTTP first claims resolve to exactly one winner');
}finally{await browser?.close();relay.kill('SIGTERM');web.kill('SIGTERM');await rm(data,{recursive:true,force:true});}
