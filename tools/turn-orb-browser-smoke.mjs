// Isolated two-player UI smoke. No production account, endpoint or room is used.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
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
 await req('join',a,{seat:0,name:'Alpha'});await req('join',b,{seat:1,name:'Beta'});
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
 const phase=async(page,value)=>page.waitForFunction(v=>document.querySelector('.seneternal-player-score')?.dataset.turnOrbState===v,v,{timeout:60000});
 for(const page of pages)await orb(page).waitFor({state:'visible',timeout:120000});
 await orb(opponent).click({timeout:60000});
 await phase(opponent,'active');assert.equal((await req('sync',a)).state.turnSeat,1);
 await orb(opponent).click({timeout:60000});
 await phase(opponent,'idle');await phase(owner,'pending');
 await orb(owner).click({timeout:60000});await phase(owner,'active');
 await orb(owner).click({timeout:60000});await phase(opponent,'pending');
 await orb(opponent).click({timeout:60000});await phase(opponent,'active');
 const final=(await req('sync',a)).state;
 assert.equal(final.turnOrb.actor,b.actor);assert.equal(final.round,2);
 assert.equal(final.playerScores?.[1]?.value??0,0);
 console.log('PASS: two real browser score orb clicks claim, end, blink, accept, wrap; scores unchanged');
 // Concurrent first clicks must serialize at the actual authoritative relay.
 const raceRoom='race-'+randomUUID().slice(0,10);
 await req('join',a,{room:raceRoom,seat:0});await req('join',b,{room:raceRoom,seat:1});
 const race=async(player,seat)=>fetch(relayRoot+'/api/room/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:raceRoom,kind:'tcg',...player,command:{id:randomUUID(),actor:player.actor,type:'PLAYER_SCORE',payload:{seat,action:'turn',nonce:null}}})});
 const results=await Promise.all([race(a,0),race(b,1)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
 assert.equal((await req('sync',a,{room:raceRoom})).state.turnOrb.phase,'active');
 console.log('PASS: simultaneous HTTP first claims resolve to exactly one winner');
}finally{await browser?.close();relay.kill('SIGTERM');web.kill('SIGTERM');await rm(data,{recursive:true,force:true});}
