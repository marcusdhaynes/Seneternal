import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
const port=5187,base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(base+'/test-fixtures/controls.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.goto(base+'/test-fixtures/controls.html');
 const results=await page.evaluate(async()=>{
  document.body.replaceChildren();document.body.style.margin='0';
  const host=document.createElement('div');Object.assign(host.style,{position:'relative',width:'800px',height:'600px',overflow:'hidden'});
  Object.assign(host.dataset,{tableView:'versus',battleWallY:'300',battleWallZoom:'1'});
  document.body.append(host);
  const {duelThrowWall}=await import('/src/lib/duelThrowWall.ts');
  const {normalizeTableControlPrefs}=await import('/src/lib/tableControlPrefs.ts');
  const prefsKey='seneternal.table-control-prefs.v1';
  const {roll3DDice}=await import('/src/lib/Dice3D.ts');
  const {tossCoin3D}=await import('/src/lib/Coin3D.ts');
  const {DEFAULT_COIN_APPEARANCE}=await import('/src/components/CoinArt.ts');
  const report=[];
  for(const [side,enabled] of [[-1,true],[1,true],[1,false]]){
   localStorage.setItem(prefsKey,JSON.stringify({stopThrowsAtWall:enabled}));
   const wall=duelThrowWall(host,normalizeTableControlPrefs(JSON.parse(localStorage.getItem(prefsKey))).stopThrowsAtWall),y=300+side*90,frames=[];
   let stop=()=>{};
   const dice=await new Promise((resolve,reject)=>{
    stop=roll3DDice({host,width:800,height:600,sources:[{sides:6,quantity:1,x:400,y}],aimX:0,aimY:-side*220,durationMs:40,throwDistance:enabled?200:70,trays:[],obstacles:[],books:[],throwWall:wall,onFlightFrame:(ms,items)=>frames.push(...items),done:resolve,onError:reject});
   });stop();
   report.push({kind:'dice',side,enabled,minimum:Math.min(...frames.map(f=>(f.y-300)*side)),samples:frames.length,landing:(dice[0].y-300)*side});
   const coin=await new Promise((resolve,reject)=>{
    stop=tossCoin3D({host,width:800,height:600,x:400,y,radius:15,deltaX:0,deltaY:-side*220,durationMs:40,throwDistance:enabled?200:70,value:1,color:'#d8b979',appearance:DEFAULT_COIN_APPEARANCE,books:[],solids:[],throwWall:wall,onLand:resolve,onError:reject});
   });stop();
   report.push({kind:'coin',side,enabled,landing:(coin.y-300)*side});
  }
  return report;
 });
 for(const r of results){if(r.enabled){assert.ok(r.landing>8,JSON.stringify(r));if(r.kind==='dice'){assert.ok(r.samples>=5);assert.ok(r.minimum>8,JSON.stringify(r));}}else if(r.kind==='dice'){assert.ok(r.minimum<0,JSON.stringify(r));}else{assert.ok(r.landing<0,JSON.stringify(r));}}
 console.log('PASS real WebGL dice and coin tests:',JSON.stringify(results));
 // Use the same native drawer renderer as the app, with an offset viewport
 // and the locked perspective camera which used to lose the projected anchor.
 const hover=await page.evaluate(async()=>{
   document.body.replaceChildren();
   const host=document.createElement('div');host.className='pixi-host';Object.assign(host.style,{position:'absolute',left:'110px',top:'55px',width:'850px',height:'620px'});
   document.body.append(host);Object.assign(host.dataset,{tableView:'versus',lockedBattle:'true'});
   const canvas=document.createElement('canvas');Object.assign(canvas.style,{width:'850px',height:'620px'});host.append(canvas);
   const {createStaticDice3D,inspectStaticDie}=await import('/src/lib/Dice3DStatic.ts');
   const {setTableProjection,makeLockedBattleProjection}=await import('/src/lib/tableCameraProjection.ts');
   const p={destroyed:false,visible:true,parent:null,children:[],toGlobal(at){return {x:pos.x+at.x,y:pos.y+at.y};}};
   const pos={x:690,y:360};
   setTableProjection(host,makeLockedBattleProjection(850,620,true));
   const renderer=createStaticDice3D(host,canvas,()=>({width:850,height:620}));
   try{
     renderer.setEntries([{id:'fixture-d6',piece:p,sides:6,source:true,quantity:1}]);renderer.setEmphasis('fixture-d6',true);
     const read=()=>{const live=inspectStaticDie(host,'fixture-d6'),r=document.querySelector('.seneternal-dice-hover-top-layer').getBoundingClientRect();return {screenX:live.screenX,screenY:live.screenY,x:r.left+r.width/2,y:r.top+r.height/2,width:r.width};};
     const first=read();pos.x-=100;pos.y+=30;renderer.sync(true);const moved=read();
     return [first,moved];
   }finally{renderer.destroy();setTableProjection(host,null);}
 });
 for(const v of hover){assert.ok(v.width>=112&&Math.hypot(v.screenX-v.x,v.screenY-v.y)<1,'Hover must align to actual painted native die: '+JSON.stringify(v));}
 assert.ok(Math.hypot(hover[0].x-hover[1].x,hover[0].y-hover[1].y)>10,'Hover follows moving die');
 console.log('PASS actual locked-perspective dice hover overlay remains centered across motion',JSON.stringify(hover));

}finally{await browser?.close();vite.kill();}
