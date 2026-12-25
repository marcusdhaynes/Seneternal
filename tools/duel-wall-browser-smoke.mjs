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
}finally{await browser?.close();vite.kill();}
