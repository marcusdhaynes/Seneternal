import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=5294,base='http://127.0.0.1:'+port;
const vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(base+'/test-fixtures/controls.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:600,height:650}});
 await page.goto(base+'/test-fixtures/controls.html');
 const evidence=await page.evaluate(async()=>{
  const {createDrawerBody}=await import('/src/components/RealisticSideDrawer.ts');
  const {drawerFaceFootprint,drawerFaceCornerRadius}=await import('/src/lib/drawerBodyGeometry.ts');
  const samples=[];
  for(const finish of ['walnut','carved','maple','ebony','mahogany']){
   const sprite=createDrawerBody(0,0,62,330,finish),b=sprite.getLocalBounds().rectangle;
   const frame=drawerFaceFootprint(b,sprite.scale.x,sprite.scale.y),radius=drawerFaceCornerRadius(sprite.scale.x);
   const canvas=sprite.texture.source.resource,ctx=canvas.getContext('2d');
   const pixel=(x,y)=>Array.from(ctx.getImageData(Math.round(x),Math.round(y),1,1).data);
   const oldLeft=b.x+b.width*.025,midY=b.y+b.height/2;
   // The formerly exposed plane is in a non-opaque shadow region; the
   // corrected wooden slab begins at the actual decorated face.
   const outside=pixel(oldLeft,midY),face=pixel(frame.x+radius/2,midY);
   const corner=pixel(frame.x+radius/10,frame.y+radius/10),interior=pixel(frame.x+radius,frame.y+radius);
   samples.push({finish,xShift:(frame.x-oldLeft)*sprite.scale.x,outside,face,corner,interior});
   if(finish==='walnut'){document.body.replaceChildren();document.body.style.cssText='margin:0;background:#235b40;display:grid;place-items:center;height:100vh';canvas.style.cssText='width:172px;height:708px;max-height:96vh;object-fit:contain';document.body.appendChild(canvas);}
  }
  return samples;
 });
 for(const s of evidence){assert.ok(s.xShift>3,JSON.stringify(s));assert.ok(s.outside[3]<200,JSON.stringify(s));assert.equal(s.face[3],255,JSON.stringify(s));assert.ok(s.corner[3]<230,JSON.stringify(s));assert.equal(s.interior[3],255,JSON.stringify(s));}
 console.log('PASS actual drawer canvas pixels and corrected solid footprint across 5 finishes:',JSON.stringify(evidence));
 if(process.env.SENETERNAL_DRAWER_SCREENSHOT)await page.screenshot({path:process.env.SENETERNAL_DRAWER_SCREENSHOT});
}finally{await browser?.close();vite.kill();}
