import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createGame,tcgMatCells,tcgMatWorld,BOARD_CENTER,viewerTableRotation} from '../packages/core/src/index.ts';
const port=5291,base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser,page;
const imageRequests=[];
const imageServer=createServer((req,res)=>{imageRequests.push(req.headers['sec-fetch-mode']);res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'no-store'});res.end('<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" rx="12" fill="#ef9e42"/></svg>');});
try{
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 const g=createGame('tcg','local',false),cells=tcgMatCells(0),a=cells.find(c=>c.row===1&&c.column===1),b=cells.find(c=>c.row===2&&c.column===1);
 await new Promise((resolve,reject)=>{imageServer.once('error',reject);imageServer.listen(0,'127.0.0.1',resolve);});
 const image='http://127.0.0.1:'+imageServer.address().port+'/layer-test.svg';
 const card=(id,pos,scale,order,carrierId)=>({id,kind:'card',name:id,x:pos.x,y:pos.y,rotation:0,faceUp:true,color:'#872211',zone:'TABLE',owner:'local',order,matSeat:0,faceUrl:image,backUrl:image,scale,carrierId});
 for(let i=0;i<40;i++)g.objects.push(card('pile-'+i,a,1,i,i?'pile-'+(i-1):undefined));
 g.objects.push(card('half-stacked',{x:a.x+15.5,y:a.y+22},.5,50),card('half-loose',b,.5,51));
 const carry={x:b.x+100,y:b.y};
 g.objects.push(card('carry-base',carry,1,52),card('carry-mini',{x:carry.x+10,y:carry.y+10},.5,53));
 const c=cells.find(c=>c.row===1&&c.column===2);
 for(let i=0;i<20;i++)g.objects.push(card('accessory-pile-'+i,c,1,60+i,i?'accessory-pile-'+(i-1):undefined));
 g.objects.push({id:'carried-coin',kind:'token',name:'Carried coin',tokenCoin:true,tokenSign:1,value:10,color:'#28c4bb',x:c.x-30,y:c.y,rotation:0,faceUp:true,zone:'TABLE',order:100,matSeat:0},
 {id:'carried-die',kind:'die',name:'D06',description:'Placed die',throwDice:true,throwRolls:[1],throwTotal:1,throwQuantity:1,throwExpiresAt:Date.now()+600000,sides:6,value:1,color:'#b9c6b9',x:c.x+15,y:c.y,rotation:0,faceUp:true,zone:'TABLE',order:101,matSeat:0});
 // Unrelated, oversized independent-origin card under the local score
 // globe, plus another unoccluded card for the masking regression.
 g.playerScores={0:{value:17,unit:1,x:-200,y:0,overheadX:-200,overheadY:0}};
 g.objects.push(card('score-overlap',tcgMatWorld(-200,0,0),2.8,110));
 await page.addInitScript(g=>{localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'native-layer-check',title:'Native layer check',updated:Date.now(),initial:g,game:g,history:[],seat:0}));localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));},g);
 await page.goto(base);
 // At software DPR the first canvas layout can keep changing during
 // Playwright's actionability stability samples. Wait for real scene
 // readiness and a genuinely exposed, enabled button before mouse input.
 const cameraSelector='button[aria-label^="Camera:"][aria-label$="Switch camera view"]';
 const clickCamera=async()=>{
   const point=await page.waitForFunction(selector=>{
     const host=document.querySelector('.pixi-host'),button=document.querySelector(selector);
     if(!host?.dataset.sceneReady||!host.querySelector('canvas')||!button||button.disabled)return null;
     const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     if(!r.width||!r.height||x<0||y<0||x>=innerWidth||y>=innerHeight)return null;
     const hit=document.elementFromPoint(x,y);
     if(!hit||!button.contains(hit))return null;
     return {x,y,label:button.getAttribute('aria-label'),pressed:button.getAttribute('aria-pressed')};
   },cameraSelector,{timeout:180000,polling:250});
   const at=await point.jsonValue();await point.dispose();
   await page.mouse.click(at.x,at.y);
   await page.waitForFunction(({selector,pressed})=>document.querySelector(selector)?.getAttribute('aria-pressed')!==pressed,{selector:cameraSelector,pressed:at.pressed},{timeout:60000,polling:150});
 };
 await clickCamera();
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
 await page.waitForFunction(()=>[...document.querySelectorAll('.seneternal-coin-above-card[data-native-fallback-above="true"]')].some(el=>getComputedStyle(el).visibility==='visible'),null,{timeout:30000});
 const fallback=await page.evaluate(()=>({art:document.querySelector('img[data-game-card-id="accessory-pile-19"]')?.dataset.nativeArt,coins:[...document.querySelectorAll('.seneternal-coin-above-card[data-native-fallback-above="true"]')].map(el=>({visible:getComputedStyle(el).visibility,height:el.style.getPropertyValue('--coin-native-height')}))}));
 assert.ok(imageRequests.includes('cors')&&imageRequests.includes('no-cors'),'Real independent origin received both CORS and DOM image requests');
 assert.notEqual(fallback.art,'true','cross-origin image should remain HTML artwork');assert.ok(fallback.coins.some(c=>c.visible==='visible'&&Number.parseFloat(c.height)>0),'Coin face above CORS card must remain rendered at native height');
 console.log('PASS CORS artwork fallback preserves visible coin over partially overlapping card',fallback);

 // Verify the rendered pixels, not only the visibility flag: hide only the
 // synthetic coin overlay briefly and compare its intersection with the card.
 const overlap=await page.evaluate(()=>{const coin=[...document.querySelectorAll('.seneternal-coin-above-card[data-native-fallback-above="true"]')].find(el=>getComputedStyle(el).visibility==='visible'),card=document.querySelector('img[data-game-card-id="accessory-pile-19"]');if(!coin||!card)return null;const a=coin.getBoundingClientRect(),b=card.getBoundingClientRect(),x=Math.ceil(Math.max(a.left,b.left,0)),y=Math.ceil(Math.max(a.top,b.top,0)),right=Math.floor(Math.min(a.right,b.right,innerWidth)),bottom=Math.floor(Math.min(a.bottom,b.bottom,innerHeight));if(right-x<2||bottom-y<2)return null;coin.dataset.coinPixelProbe='true';return {x,y,width:right-x,height:bottom-y};});
 assert.ok(overlap,'Projected coin and artwork must visibly overlap');
 const visiblePixels=(await page.screenshot({clip:overlap,animations:'disabled'})).toString('base64');
 const hiddenStyle=await page.addStyleTag({content:'[data-coin-pixel-probe="true"]{visibility:hidden!important;opacity:0!important}'});
 let hiddenPixels;try{hiddenPixels=(await page.screenshot({clip:overlap,animations:'disabled'})).toString('base64');}finally{await hiddenStyle.evaluate(el=>el.remove());}
 const pixelDifference=await page.evaluate(async({visiblePixels,hiddenPixels})=>{const decode=async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,img.width,img.height).data;};const [a,b]=await Promise.all([decode(visiblePixels),decode(hiddenPixels)]);let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45)changed++;return {changed,pixels:a.length/4};},{visiblePixels,hiddenPixels});
 assert.ok(pixelDifference.changed>=Math.max(2,pixelDifference.pixels*.02),'Coin overlay must change actual pixels inside card overlap: '+JSON.stringify(pixelDifference));
 console.log('PASS coin artwork overlap actual rendered pixels',pixelDifference);


 // The globe has a physical shader silhouette, but external CORS card
 // artwork lives on the upper HTML layer. Verify the actual exposed globe
 // pixels against the old masked-by-card behavior in this real browser.
 await page.waitForFunction(()=>{const n=document.querySelector('img[data-game-card-id="score-overlap"]');return n?.naturalWidth>0&&n.dataset.nativeArt!=='true'&&!n.style.maskImage&&document.querySelector('.seneternal-score-foreground')},null,{timeout:60000,polling:200});
 const scoreProbe=await page.evaluate(async()=>{
  const {scoreOcclusionFrame}=await import('/src/lib/scoreCardOcclusion.ts');
  const host=document.querySelector('.pixi-host'),card=document.querySelector('img[data-game-card-id="score-overlap"]'),r=card.getBoundingClientRect(),hr=host.getBoundingClientRect();
  for(const p of scoreOcclusionFrame(host)?.polygons??[]){if(p.points.length!==48)continue;
   const b=p.bounds,center={x:hr.left+(b.left+b.right)/2,y:hr.top+(b.top+b.bottom)/2},radius=(b.right-b.left)/2;
   const x=Math.ceil(Math.max(center.x-radius*.6,r.left,0)),y=Math.ceil(Math.max(center.y-radius*.6,r.top,0)),right=Math.floor(Math.min(center.x+radius*.6,r.right,innerWidth)),bottom=Math.floor(Math.min(center.y+radius*.6,r.bottom,innerHeight));
   if(right-x>3&&bottom-y>3)return {x,y,width:right-x,height:bottom-y};
  }return null;
 });
 assert.ok(scoreProbe,'Score globe must overlap the independent artwork at real on-screen pixels');
 const exposedScore=(await page.screenshot({clip:scoreProbe,animations:'disabled'})).toString('base64');
 const suppressScoreMask=await page.addStyleTag({content:'.seneternal-score-foreground{visibility:hidden!important}'});
 let coveredScore;try{coveredScore=(await page.screenshot({clip:scoreProbe,animations:'disabled'})).toString('base64');}finally{await suppressScoreMask.evaluate(el=>el.remove());}
 const scoreDifference=await page.evaluate(async({exposedScore,coveredScore})=>{const decode=async data=>{const n=new Image();n.src='data:image/png;base64,'+data;await n.decode();const c=document.createElement('canvas');c.width=n.width;c.height=n.height;const x=c.getContext('2d');x.drawImage(n,0,0);return x.getImageData(0,0,n.width,n.height).data;};const [a,b]=await Promise.all([decode(exposedScore),decode(coveredScore)]);let changed=0,orangeBehind=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45)changed++;if(Math.abs(b[i]-239)+Math.abs(b[i+1]-158)+Math.abs(b[i+2]-66)<35)orangeBehind++;}return {changed,orangeBehind,pixels:a.length/4};},{exposedScore,coveredScore});
 assert.ok(scoreDifference.orangeBehind>4,'Disabling foreground must reveal real intact orange art below (not native placeholder): '+JSON.stringify(scoreDifference));
 assert.ok(scoreDifference.changed>=Math.max(4,scoreDifference.pixels*.05),'Foreground globe must reveal actual pixels over HTML card art: '+JSON.stringify(scoreDifference));
 console.log('PASS native score globe over independent-origin card actual pixels',scoreDifference);
 if(process.env.SENETERNAL_LAYER_SCREENSHOT)await page.screenshot({path:process.env.SENETERNAL_LAYER_SCREENSHOT});
 // A new overhead-only game isolates real pointer pickup from the free
 // camera's teardown/settling frame. Keep the native/CORS checks above
 // unchanged; a fresh browser context is the ordinary app entry point.
 await page.close();
 page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 await page.route('**/layer-test.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="248" height="352"><rect width="248" height="352" rx="12" fill="#ef9e42"/></svg>'}));
 const carryGame=createGame('tcg','local',false);
 const hand=cells.find(c=>c.row===3&&c.column===1);
 carryGame.objects=[card('carry-base',carry,1,0),card('carry-mini',{x:carry.x+10,y:carry.y+10},.5,1),{...card('carry-hand',hand,1,2),zone:'HAND'}];
 await page.addInitScript(g=>{
   localStorage.setItem('seneternal.last-play-session.v1',JSON.stringify({id:'pointer-carry-check',title:'Pointer carry check',updated:Date.now(),initial:g,game:g,history:[],seat:0}));
   localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card',startupCamera:'overhead'}));
   localStorage.setItem('seneternal.hand.hold.view','true');
   localStorage.setItem('seneternal.hand.play00','false');
   localStorage.setItem('seneternal.selection.auto','false');
 },carryGame);
 await page.goto(base);
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.sceneReady==='0'&&h.dataset.cameraTransform&&!h.dataset.nativePresented&&document.querySelector('button[aria-label^="Camera:"]')?.getAttribute('aria-pressed')==='false'&&document.querySelector('img[data-game-card-id="carry-base"]')?.naturalWidth>0},null,{timeout:120000,polling:250});
 const focus=page.locator('.seneternal-view-choice button[title="Me"]');
 const clickFocus=async()=>{await focus.waitFor({state:'visible',timeout:60000});const r=await focus.boundingBox();assert.ok(r);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);};
 if(await focus.getAttribute('aria-expanded')!=='true'){await clickFocus();await page.waitForFunction(()=>document.querySelector('.focus-current')?.getAttribute('aria-expanded')==='true',null,{timeout:60000});}
 await clickFocus();await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.tableView==='self',null,{timeout:60000});
 const pair=async()=>page.evaluate(()=>{
  const r=id=>document.querySelector('img[data-game-card-id="'+id+'"]')?.getBoundingClientRect();
  const a=r('carry-base'),b=r('carry-mini');if(!a||!b||a.width<=0||b.width<=0)return null;
  return {a:{x:a.x+a.width/2,y:a.y+a.height/2,w:a.width,h:a.height},b:{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}};
 });
 await page.waitForFunction(()=>{const h=document.querySelector('.pixi-host');return h?.dataset.tableView==='self'&&!h.dataset.nativePresented&&['carry-base','carry-mini'].every(id=>{const n=document.querySelector('img[data-game-card-id="'+id+'"]'),r=n?.getBoundingClientRect();return n?.complete&&n.naturalWidth>0&&r.width>=(id==='carry-base'?45:20)&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;});},null,{timeout:120000,polling:250});
 // Sample the actual image rectangles across two animation frames. The
 // view metadata may update before the visual camera transition finishes.
 await page.waitForFunction(()=>{
   const a=document.querySelector('img[data-game-card-id="carry-base"]')?.getBoundingClientRect();
   if(!a)return false;
   const value=[a.x,a.y,a.width,a.height].map(n=>n.toFixed(1)).join(',');
   if(window.__carryGeometry===value)return true;
   window.__carryGeometry=value;return false;
 },null,{timeout:60000,polling:200});
 const initial=await pair();assert.ok(initial);
 const point=await page.evaluate(()=>{const a=document.querySelector('img[data-game-card-id="carry-base"]').getBoundingClientRect(),b=document.querySelector('img[data-game-card-id="carry-mini"]').getBoundingClientRect();for(const x of [a.left+a.width*.24,a.right-a.width*.24])for(const y of [a.top+a.height*.24,a.bottom-a.height*.24])if(!(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)&&document.elementFromPoint(x,y)?.tagName==='CANVAS')return{x,y};return null;});
 assert.ok(point,'Expected exposed big card canvas hit target');
 await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x-35,point.y+4,{steps:6});
 await page.waitForFunction(()=>document.querySelector('.pixi-host')?.dataset.draggingCardId==='carry-base',null,{timeout:15000,polling:100});
 await page.waitForFunction(({x,id})=>{const r=document.querySelector('img[data-game-card-id="'+id+'"]')?.getBoundingClientRect();return r&&Math.abs(r.x+r.width/2-x)>15;},{x:initial.a.x,id:'carry-base'},{timeout:15000,polling:100});
 const during=await pair();assert.ok(during);
 assert.ok(Math.abs((during.b.x-during.a.x)-(initial.b.x-initial.a.x))<2&&Math.abs((during.b.y-during.a.y)-(initial.b.y-initial.a.y))<2,'Mini-card must follow before pointer release: '+JSON.stringify({initial,during}));
 await page.mouse.up();
 await page.waitForFunction(()=>{const game=JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')||'{}').game;return game?.objects.find(o=>o.id==='carry-mini')?.carrierId==='carry-base';},null,{timeout:30000,polling:100});
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('seneternal.last-play-session.v1')).game);
 const main=state.objects.find(o=>o.id==='carry-base'),mini=state.objects.find(o=>o.id==='carry-mini');
 assert.ok(Math.abs(main.x-carry.x)>1||Math.abs(main.y-carry.y)>1);
 assert.ok(Math.abs(mini.x-main.x-10)<.01&&Math.abs(mini.y-main.y-10)<.01,'Committed carrier offset preserved');
 console.log('PASS actual pointer drag carries mini-card before release and after authoritative persistence');
 // Persisting storage can precede the React/Pixi scene rebuild. The actual
 // receiver subscribes in that scene effect; wait for the exact committed
 // scene and stable artwork before starting a new synthetic peer gesture.
 const authoritative={seq:state.seq,center:BOARD_CENTER,rotation:viewerTableRotation(0),positions:[main,mini].map(({id,x,y})=>({id,x,y}))};
 // Compare actual artwork to the exact committed world coordinates under
 // the camera's real board rotation and translated/scale projection.
 // Stable but still optimistic DOM geometry is not proof of commitment.
 const expectedPair=async()=>page.evaluate(({center,rotation,positions})=>{
  const h=document.querySelector('.pixi-host'),canvas=h?.querySelector('canvas:not(.seneternal-static-dice-3d)'),r=canvas?.getBoundingClientRect();
  if(!h?.dataset.cameraTransform||!r)return null;
  const [tx,ty,sx,sy]=h.dataset.cameraTransform.split(',').map(Number),cos=Math.cos(rotation),sin=Math.sin(rotation),px=r.width/h.clientWidth,py=r.height/h.clientHeight;
  const projected=positions.map(({x,y})=>({x:r.left+(tx+sx*(center+(x-center)*cos-(y-center)*sin))*px,y:r.top+(ty+sy*(center+(x-center)*sin+(y-center)*cos))*py}));
  return {a:projected[0],b:projected[1]};
 },authoritative);
 await page.waitForFunction(({seq,center,rotation,positions})=>{
  const h=document.querySelector('.pixi-host'),canvas=h?.querySelector('canvas:not(.seneternal-static-dice-3d)'),r=canvas?.getBoundingClientRect();
  if(h?.dataset.sceneReady!==String(seq)||h.dataset.draggingCardId||!r||!h.dataset.cameraTransform)return false;
  const [tx,ty,sx,sy]=h.dataset.cameraTransform.split(',').map(Number),cos=Math.cos(rotation),sin=Math.sin(rotation),px=r.width/h.clientWidth,py=r.height/h.clientHeight;
  return positions.every(({id,x,y})=>{
   const a=document.querySelector('img[data-game-card-id="'+id+'"]')?.getBoundingClientRect();
   const expectedX=r.left+(tx+sx*(center+(x-center)*cos-(y-center)*sin))*px,expectedY=r.top+(ty+sy*(center+(x-center)*sin+(y-center)*cos))*py;
   return a&&a.width>=(id==='carry-base'?45:20)&&Math.hypot(a.x+a.width/2-expectedX,a.y+a.height/2-expectedY)<2;
  });
 },authoritative,{timeout:60000,polling:200});
 const expected=await expectedPair();assert.ok(expected);
 console.log('Authoritative carry model and projected centers',JSON.stringify({authoritative,expected}));
 const settled=await pair();assert.ok(settled);
 assert.ok(Math.hypot(settled.a.x-expected.a.x,settled.a.y-expected.a.y)<2&&Math.hypot(settled.b.x-expected.b.x,settled.b.y-expected.b.y)<2,'Local artwork must match the committed world coordinates before peer gesture');
 // A normal held remote drag emits repeated, increasing-sequence previews,
 // not an isolated packet which can expire during one software-GPU frame.
 // Observe both real artwork rectangles in the same frame while the
 // gesture remains active, then dispatch a real stop and verify recovery.
 const remote=await page.evaluate(async({room,x,y,settled})=>{
  const {MOTION_EVENT}=await import('/src/lib/liveMotion.ts');
  let seq=0,frames=0;
  const send=(kind='drag')=>window.dispatchEvent(new CustomEvent(MOTION_EVENT,{detail:{room,motions:[{actor:'synthetic-peer',id:'carry-preview',seq:++seq,kind,...(kind==='drag'?{items:[{id:'carry-base',x,y}]}:{})}]}}));
  const read=()=>{const a=document.querySelector('img[data-game-card-id="carry-base"]')?.getBoundingClientRect(),b=document.querySelector('img[data-game-card-id="carry-mini"]')?.getBoundingClientRect();return a&&b?{a:{x:a.x+a.width/2,y:a.y+a.height/2},b:{x:b.x+b.width/2,y:b.y+b.height/2}}:null;};
  send();
  const heartbeat=setInterval(()=>send(),150);
  try{
   const deadline=performance.now()+45000;
   while(performance.now()<deadline){
    await new Promise(resolve=>requestAnimationFrame(resolve));frames++;
    const actual=read();
    if(actual&&Math.abs(actual.a.x-settled.a.x)>10)return {...actual,frames,seq};
   }
   return {failure:'No actual artwork movement during held remote gesture',frames,seq,actual:read()};
  }finally{
   clearInterval(heartbeat);send('stop');
   // The stop handler must restore from authoritative state immediately,
   // regardless of software-renderer ticker stalls. Record geometry at
   // the actual stop dispatch as well as later visible frame recovery.
   window.__carryStopEvidence={restored:read(),settled,camera:document.querySelector('.pixi-host')?.dataset.cameraTransform};
  }
 },{room:state.roomId,x:main.x+80,y:main.y,settled});
 assert.ok(!remote.failure,JSON.stringify(remote));
 assert.ok(Math.abs((remote.b.x-remote.a.x)-(settled.b.x-settled.a.x))<2&&Math.abs((remote.b.y-remote.a.y)-(settled.b.y-settled.a.y))<2,'Remote preview preserves mini-card offset: '+JSON.stringify({settled,remote}));
 const stopEvidence=await page.evaluate(()=>window.__carryStopEvidence);
 console.log('Remote carry stop evidence',JSON.stringify(stopEvidence));
 await page.waitForFunction(({a,b})=>{
  const p=id=>{const r=document.querySelector('img[data-game-card-id="'+id+'"]')?.getBoundingClientRect();return r?{x:r.x+r.width/2,y:r.y+r.height/2}:null;};
  const main=p('carry-base'),mini=p('carry-mini');
  return main&&mini&&Math.hypot(main.x-a.x,main.y-a.y)<2&&Math.hypot(mini.x-b.x,mini.y-b.y)<2;
 },expected,{timeout:30000,polling:100});
 console.log('PASS actual browser remote motion receiver renders inherited mini-card preview and exact stop recovery',JSON.stringify({frames:remote.frames,packets:remote.seq}));

}catch(error){
 if(page){
  const diagnostics=await page.evaluate(()=>{
   const host=document.querySelector('.pixi-host'),button=document.querySelector('button[aria-label^="Camera:"]'),r=button?.getBoundingClientRect();
   return {carryStopEvidence:window.__carryStopEvidence,ready:document.readyState,host:host?{...host.dataset}:null,camera:button?{label:button.getAttribute('aria-label'),disabled:button.disabled,rect:r.toJSON(),hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.outerHTML.slice(0,450)}:null,images:[...document.querySelectorAll('img[data-game-card-id]')].map(n=>({id:n.dataset.gameCardId,complete:n.complete,width:n.naturalWidth,native:n.dataset.nativeArt,height:n.dataset.nativeHeight})),body:document.body.innerText.slice(0,1000)};
  }).catch(e=>({diagnostic:String(e)}));
  console.error('Native layer browser diagnostics',JSON.stringify(diagnostics));
  await page.screenshot({path:process.env.SENETERNAL_LAYER_FAILURE_SCREENSHOT||'/tmp/seneternal-layer-failure.png',timeout:15000}).catch(()=>{});
 }
 throw error;
}finally{await browser?.close();vite.kill();if(imageServer.listening)await new Promise(resolve=>imageServer.close(resolve));}
