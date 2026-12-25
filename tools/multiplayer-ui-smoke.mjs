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
 await req('join',a,{seat:0,name:'Alpha'});await req('join',b,{seat:1,name:'Beta'});
 const at=tcgMatCells(0).find(c=>c.row===3&&c.column===1);
 const cards=Array.from({length:3},(_,i)=>({id:'private-'+i,kind:'card',name:'Private Front '+i,description:'private rules',
 x:at.x,y:at.y,matSeat:0,faceUrl:webRoot+'/secret-front-'+i+'.svg',backUrl:webRoot+'/card-back.svg',faceUp:true,zone:'HAND',color:'#aabbcc',rotation:0,order:i}));
 await action('ADD_MANY',{objects:cards});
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
 const leaked=[];
 opponent.on('request',r=>{if(r.url().includes('/secret-front-'))leaked.push(r.url());});
 const url=webRoot+'/?room='+room+'&relay='+encodeURIComponent('ws://127.0.0.1:'+relayPort);
 await Promise.all(pages.map(p=>p.goto(url)));
 await owner.getByRole('button',{name:'Hand card Private Front 0',exact:true}).waitFor({state:'visible',timeout:120000});
 await opponent.waitForFunction(()=>[0,1,2].every(i=>{
   const img=document.querySelector('img[data-game-card-id="private-'+i+'"]');if(!img?.src.includes('/card-back.svg')||!img.complete||!img.naturalWidth)return false;
   const rect=img.getBoundingClientRect();
   return getComputedStyle(img).display!=='none'&&rect.width>0&&rect.height>0&&rect.right>0&&rect.bottom>0&&rect.left<innerWidth&&rect.top<innerHeight;
 }),null,{timeout:120000,polling:200});
 if(process.env.SENETERNAL_HAND_SCREENSHOT)await opponent.screenshot({path:process.env.SENETERNAL_HAND_SCREENSHOT});
 assert.deepEqual(leaked,[]);
 assert.equal(await opponent.locator('.seneternal-held-card[data-game-card-id^="private-"]').count(),0);
 const other=await req('sync',b);assert.ok(!JSON.stringify(other).includes('Private Front'));assert.ok(!JSON.stringify(other).includes('/secret-front-'));
 const before=other.state.objects.find(o=>o.id==='private-0');
 const card=owner.getByRole('button',{name:'Hand card Private Front 0',exact:true});
 const point=await card.evaluate(n=>{
   const r=n.getBoundingClientRect();
   for(let y=Math.max(0,r.top)+4;y<Math.min(innerHeight,r.bottom);y+=5)
     for(let x=Math.max(0,r.left)+4;x<Math.min(innerWidth,r.right);x+=5)
       if(document.elementFromPoint(x,y)?.closest('.seneternal-held-card')===n)return {x,y};
   throw Error('No exposed pointer target');
 });
 const destination=await owner.locator('.seneternal-hand-drop-rail').evaluate(n=>{
   const r=n.getBoundingClientRect();
   for(const fraction of [.9,.8,.7,.6]){
     const x=r.left+r.width*fraction,y=r.bottom-8;
     if(y>0&&y<innerHeight&&!document.elementFromPoint(x,y)?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop'))return {x,y};
   }
   throw Error('No exposed hand rail');
 });
 const previous=await card.getAttribute('data-hand-anchor');
 await owner.mouse.move(point.x,point.y);
 await owner.mouse.down();
 await owner.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.handPointer==='private-0',null,{timeout:10000,polling:100});
 await owner.mouse.move(destination.x,destination.y,{steps:12});
 await owner.waitForFunction(()=>document.querySelector('.pixi-host')?.classList.contains('is-hand-drop-target'),null,{timeout:10000,polling:100});
 await owner.mouse.up();
 await owner.waitForFunction(old=>document.querySelector('.seneternal-held-card[data-game-card-id="private-0"]')?.dataset.handAnchor!==old,previous,{timeout:10000,polling:100});
 const anchor=Number(await card.getAttribute('data-hand-anchor'));let reordering=false;
 for(let i=0;i<100;i++){
   const check=await req('sync',a);
   if(Math.abs((check.state.objects.find(o=>o.id==='private-0')?.handAnchor??-1)-anchor)<.001){reordering=true;break;}
   await new Promise(r=>setTimeout(r,100));
 }
 assert.ok(reordering,'actual owner pointer gesture transmitted a public hand arrangement');
 await opponent.waitForFunction(()=>!!document.querySelector('img[data-game-card-id="private-0"]')?.getBoundingClientRect().width,null,{timeout:30000});
 assert.notDeepEqual((await req('sync',b)).state.objects.find(o=>o.id==='private-0'),before);
 await action('SET_DRAWER_STATE',{left:true,right:false});
 assert.deepEqual((await req('sync',b)).state.drawerClosed[a.actor],{left:true,right:false});
 const play=tcgMatCells(0).find(c=>c.row===2&&c.column===1);
 await action('MOVE',{id:'private-0',x:play.x,y:play.y,snapMergedSeat:0,play00:true});
 await opponent.waitForFunction(()=>document.querySelector('img[data-game-card-id="private-0"]')?.src.includes('/secret-front-0.svg'),null,{timeout:60000});
 assert.ok(leaked.includes(webRoot+'/secret-front-0.svg'),'publicly played face becomes visible');
 await action('SET_ZONE',{id:'private-0',zone:'HAND',matSeat:0,play00:true});
 await opponent.waitForFunction(()=>document.querySelector('img[data-game-card-id="private-0"]')?.src.includes('/card-back.svg'),null,{timeout:60000});
 const id=randomUUID(),throwPayload={seat:0,expiresAt:Date.now()+10000,throws:[{sides:6,rolls:[4],x:1300,y:1450,rotation:0}]};
 await action('THROW_TRAY',throwPayload,a,id);
 await action('THROW_TRAY',throwPayload,a,id);
 assert.equal((await req('sync',b)).state.objects.filter(o=>o.id===id+'-throw-0').length,1,'duplicate command did not duplicate throws');
 console.log('PASS: real two-player browser UI, all three hidden backs, no front asset requests before play, exposed face on play, back on return, durable rearrangement/drawer, duplicate throw suppressed');
}finally{await browser?.close();relay.kill('SIGTERM');web.kill('SIGTERM');await rm(data,{recursive:true,force:true});}
