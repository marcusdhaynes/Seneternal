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

 // Use the real static Three die and production CSS. Prove painted pixels
 // on the same exact region with/without hover; then mount actual popup
 // classes WITHOUT another render call, reproducing a stale hover frame.
 const probe=await page.evaluate(async()=>{
   // The lightweight controls fixture otherwise loads only its own CSS.
   await import('/src/styles.css');
   document.body.replaceChildren();document.body.style.margin='0';
   const host=document.createElement('div');host.className='pixi-host';
   Object.assign(host.style,{position:'absolute',left:'110px',top:'55px',width:'850px',height:'620px'});
   document.body.append(host);Object.assign(host.dataset,{tableView:'versus',lockedBattle:'true'});
   const canvas=document.createElement('canvas');host.append(canvas);
   const {createStaticDice3D}=await import('/src/lib/Dice3DStatic.ts');
   const {setTableProjection,makeLockedBattleProjection}=await import('/src/lib/tableCameraProjection.ts');
   setTableProjection(host,makeLockedBattleProjection(850,620,true));
   const p={destroyed:false,visible:true,parent:null,children:[],toGlobal(at){return {x:550+at.x,y:340+at.y};}};
   const renderer=createStaticDice3D(host,canvas,()=>({width:850,height:620}));
   renderer.setEntries([{id:'popup-probe-d6',piece:p,sides:6,source:true,quantity:1}]);
   renderer.setEmphasis('popup-probe-d6',true);
   const preview=document.querySelector('.seneternal-dice-hover-top-layer');
   const bounds=preview.getBoundingClientRect(),x=Math.round(bounds.left+bounds.width/2),y=Math.round(bounds.top+bounds.height/2);
   const paper=document.createElement('div');Object.assign(paper.style,{position:'fixed',left:x-50+'px',top:y-50+'px',width:'100px',height:'100px',zIndex:'87',background:'#3d8f59'});
   host.appendChild(paper);
   window.__popupDiceProbe={host,renderer,setTableProjection,x,y,preview};
   return {x,y,bounds:bounds.toJSON(),parent:preview.parentElement.className,host:preview.parentElement.parentElement===host,computed:getComputedStyle(preview).transform};
 });
 assert.equal(probe.parent,'seneternal-dice-hover-stage');
 assert.equal(probe.host,true,'Hover canvas must remain in the isolated table, not body');
 assert.equal(probe.computed,'none','Hover canvas must not inherit the table perspective');
 const clip={x:probe.x-30,y:probe.y-30,width:60,height:60};
 const capture=async()=> (await page.screenshot({clip,animations:'disabled'})).toString('base64');
 const difference=async(a,b)=>page.evaluate(async({a,b})=>{
   const decode=async data=>{const n=new Image();n.src='data:image/png;base64,'+data;await n.decode();const c=document.createElement('canvas');c.width=n.width;c.height=n.height;const ctx=c.getContext('2d');ctx.drawImage(n,0,0);return ctx.getImageData(0,0,c.width,c.height).data;};
   const [x,y]=await Promise.all([decode(a),decode(b)]);let changed=0;
   for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>24)changed++;
   return changed;
 },{a,b});
 const withoutHover=async()=>{const style=await page.addStyleTag({content:'.seneternal-dice-hover-stage{display:none!important}'});try{return await capture();}finally{await style.evaluate(n=>n.remove());}};
 const withoutDice=async()=>{const style=await page.addStyleTag({content:'.seneternal-dice-hover-stage,.seneternal-static-dice-3d,.seneternal-dice-3d-layer{visibility:hidden!important}'});try{return await capture();}finally{await style.evaluate(n=>n.remove());}};
 const hoverPixels=await difference(await capture(),await withoutHover());
 assert.ok(hoverPixels>=30,'Actual enlarged die must visibly overlay the tabletop/card artwork: '+hoverPixels);
 const resultsUI=[];
 for(const [name,className,role,body] of [
   ['hold zoom','seneternal-full-card-peek','dialog',false],
   ['book/settings','reader-backdrop','dialog',true],
   ['generic dialog','fixture-generic-popup','dialog',false],
   ['gold size popup','seneternal-gold-size-popover','',false],
   ['open player menu','player-hub is-open','',false],
   ['card gesture popup','tcg-card-gesture-layer','dialog',false],
   ['radial popup','seneternal-radial-overlay','dialog',false],
   ['coin radial popup','seneternal-coin-radial-layer','',false],
   ['coin editor','seneternal-coin-editor','',false],
   ['dice error popup','seneternal-dice-engine-error','alert',false],
   ['ordinary screen control','fixture-screen-control','',false]
 ]){
   const evidence=await page.evaluate(({className,role,body,name})=>{
     const {host,x,y,preview}=window.__popupDiceProbe;
     const popup=document.createElement('div');popup.className=className;
     if(role)popup.setAttribute('role',role);
     Object.assign(popup.style,{position:'fixed',inset:'auto',left:x-50+'px',top:y-50+'px',width:'100px',height:'100px',
       zIndex:name==='ordinary screen control'?'110':'100',background:'#7d2a91',pointerEvents:'auto',padding:'0',display:'grid',placeItems:'center',transform:'none',transition:'none',border:'0'});
     // These classes have real production stacking rules; don't manufacture
     // a higher z-index in the test for lower-z popup regressions.
     if(['card gesture popup','radial popup','coin radial popup','coin editor','dice error popup'].includes(name))popup.style.zIndex='';
     const button=document.createElement('button');button.textContent='Foreground';Object.assign(button.style,{width:'100px',height:'100px',border:'0',background:'#7d2a91',color:'white'});
     popup.appendChild(button);(body?document.body:host).appendChild(popup);
     window.__popupDiceProbe.popup=popup;
     return {clickable:document.elementFromPoint(x,y)===button,hidden:getComputedStyle(preview.parentElement).display==='none',hit:document.elementFromPoint(x,y)?.className??null,rect:button.getBoundingClientRect().toJSON()};
   },{name,className,role,body});
   assert.equal(evidence.clickable,true,name+' must win pointer hit testing: '+JSON.stringify(evidence));
   if(name!=='ordinary screen control')assert.equal(evidence.hidden,true,name+' must suppress an already rendered hover without another Three frame');
   else assert.equal(evidence.hidden,false,'An ordinary higher-z control uses structural ordering, not blanket hover suppression');
   const obscured=await difference(await capture(),await withoutHover());
   assert.equal(obscured,0,name+' must not contain any altered pixels from the hovering die');
   const physicalObscured=await difference(await capture(),await withoutDice());
   assert.equal(physicalObscured,0,name+' must not contain any pixels from canonical or flying dice');
   resultsUI.push({name,changed:obscured,physicalChanged:physicalObscured,...evidence});
   await page.evaluate(()=>{window.__popupDiceProbe.popup.remove();});
 }
 const resumed=await difference(await capture(),await withoutHover());
 assert.ok(resumed>=30,'Hover preview must resume normally after closing popups');
 console.log('PASS real WebGL hover above card art and below all foreground popup pixels/hit targets',JSON.stringify({hoverPixels,resumed,resultsUI}));
 await page.evaluate(()=>{const {renderer,host,setTableProjection}=window.__popupDiceProbe;renderer.destroy();setTableProjection(host,null);delete window.__popupDiceProbe;});

}finally{await browser?.close();vite.kill();}
