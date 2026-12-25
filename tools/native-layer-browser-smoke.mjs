import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {createGame,tcgMatCells} from '../packages/core/src/index.ts';
const port=5291,base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 const g=createGame('tcg','local',false),cells=tcgMatCells(0),a=cells.find(c=>c.row===1&&c.column===1),b=cells.find(c=>c.row===2&&c.column===1);
 const image=base+'/layer-test.svg';
 await page.route('**/layer-test.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" rx="12" fill="#ef9e42"/></svg>'}));
 const card=(id,pos,scale,order,carrierId)=>({id,kind:'card',name:id,x:pos.x,y:pos.y,rotation:0,faceUp:true,color:'#872211',zone:'TABLE',owner:'local',order,matSeat:0,faceUrl:image,backUrl:image,scale,carrierId});
 for(let i=0;i<40;i++)g.objects.push(card('pile-'+i,a,1,i,i?'pile-'+(i-1):undefined));
 g.objects.push(card('half-stacked',{x:a.x+15.5,y:a.y+22},.5,50,'pile-39'),card('half-loose',b,.5,51));
 const c=cells.find(c=>c.row===1&&c.column===2);
 for(let i=0;i<20;i++)g.objects.push(card('accessory-pile-'+i,c,1,60+i,i?'accessory-pile-'+(i-1):undefined));
 g.objects.push({id:'carried-coin',kind:'token',name:'Carried coin',tokenCoin:true,tokenSign:1,value:10,color:'#f6aa44',x:c.x-15,y:c.y,rotation:0,faceUp:true,zone:'TABLE',order:100,matSeat:0,carrierId:'accessory-pile-19'},
 {id:'carried-die',kind:'die',name:'D06',description:'Placed die',throwDice:true,throwRolls:[1],throwTotal:1,throwQuantity:1,throwExpiresAt:Date.now()+600000,sides:6,value:1,color:'#b9c6b9',x:c.x+15,y:c.y,rotation:0,faceUp:true,zone:'TABLE',order:101,matSeat:0,carrierId:'accessory-pile-19'});
 await page.addInitScript(g=>{localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'native-layer-check',title:'Native layer check',updated:Date.now(),initial:g,game:g,history:[],seat:0}));localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));},g);
 await page.goto(base);
 await page.getByRole('button',{name:/Camera: .*Switch camera view/}).click({timeout:120000});
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.nativeScene==='ready'&&h?.dataset.nativePresented==='true'&&JSON.parse(h.dataset.nativeAssets||'{}').missing===0&&['half-loose','half-stacked','pile-39'].every(id=>Number(document.querySelector('img[data-game-card-id="'+id+'"]')?.dataset.nativeHeight)>0)},null,{timeout:180000,polling:200});
 const heights=await page.evaluate(()=>Object.fromEntries(['half-loose','half-stacked','pile-39'].map(id=>[id,Number(document.querySelector('img[data-game-card-id="'+id+'"]').dataset.nativeHeight)])));
 assert.ok(heights['half-stacked']>heights['pile-39'],'The smaller card must rest visibly on the pile rather than inside it: '+JSON.stringify(heights));
 assert.ok(heights['half-loose']/heights['pile-39']>.15,'Half card must sit above playmat at its unscaled physical base: '+JSON.stringify(heights));
 console.log('PASS actual native renderer physical card heights:',JSON.stringify(heights));
 const evidence=await page.evaluate(async()=>{
  const {inspectNativeAsset}=await import('/src/lib/NativeTableScene.ts'),{inspectStaticDie}=await import('/src/lib/Dice3DStatic.ts');
  const h=document.querySelector('.pixi-host');
  return {pile:inspectNativeAsset(h,'object:accessory-pile-19'),coin:inspectNativeAsset(h,'object:carried-coin'),die:inspectStaticDie(h,'carried-die')};
 });
 assert.ok(evidence.pile&&evidence.coin&&evidence.die?.visible,'All three physical objects must render: '+JSON.stringify(evidence));
 assert.ok(evidence.coin.base>=evidence.pile.top && evidence.coin.top>evidence.coin.base,'Coin rests above actual pile surface: '+JSON.stringify(evidence));
 assert.ok(evidence.die.z-evidence.die.radius>=evidence.pile.top,'Placed die rests above actual pile surface: '+JSON.stringify(evidence));
 console.log('PASS actual native carried coin/die heights:',JSON.stringify(evidence));
 if(process.env.SENETERNAL_LAYER_SCREENSHOT)await page.screenshot({path:process.env.SENETERNAL_LAYER_SCREENSHOT});
}finally{await browser?.close();vite.kill();}
