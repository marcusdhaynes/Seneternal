import {useEffect,useRef} from 'react';
import {WATER_WAVES,WATER_DEPTH,REFRACTION_INDEX,refractWaterSlope,waterColor,waterDelta} from '../lib/waterCaustics';

// Project actual refracted rays from a moving water surface. Additive energy
// accumulation creates caustic folds naturally; no cellular noise or CSS pulses.
// A single shared renderer serves every visible card.
const W=192,H=270,ASPECT=H/W;
const targets=new Map<HTMLCanvasElement,CanvasRenderingContext2D>();
type WaterRenderer={draw:(t:number)=>void;gpu:boolean};
let source:HTMLCanvasElement|null=null,renderer:WaterRenderer|null=null,raf=0,last=0,elapsed=0,lastDraw=-Infinity;
const number=(n:number)=>Number.isInteger(n)?n+'.0':String(n);
const waves=WATER_WAVES.map(([x,y,w,a,s,p])=>'wave(slope,height,p,vec2('+number(x)+','+number(y)+'),'+[w,a,s,p].map(number).join(',')+',time);').join('\n');
const rayVertex=`
precision highp float;
attribute vec2 p;
uniform float time;
uniform float aspect;
void wave(inout vec2 slope,inout float height,vec2 position,vec2 direction,float wavelength,float amplitude,float speed,float phase,float t){
 vec2 k=direction*6.28318530718/wavelength;
 float theta=dot(k,position)-speed*t+phase;
 height+=amplitude*sin(theta);slope+=amplitude*k*cos(theta);
}
void main(){
 vec2 slope=vec2(0.);float height=0.;
 ${waves}
 vec3 ray=refract(vec3(0.,0.,-1.),normalize(vec3(-slope,1.)),${REFRACTION_INDEX});
 vec2 q=p+ray.xy*((${WATER_DEPTH}+height)/max(.15,-ray.z));
 gl_Position=vec4(q/vec2(1.,aspect)*2.-1.,0.,1.);
 gl_PointSize=3.5;
}`;
const rayFragment=`precision mediump float;void main(){
 vec2 r=gl_PointCoord*2.-1.;
 float weight=exp(-3.6*dot(r,r))*(1.-smoothstep(.72,1.,length(r)));
 gl_FragColor=vec4(vec3(.087*weight),1.);
}`;
const screenVertex='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const screenFragment=`precision mediump float;varying vec2 uv;uniform sampler2D density;uniform vec2 pixel;
void main(){
 float d=texture2D(density,uv).r*.55;
 d+=(texture2D(density,uv+vec2(pixel.x,0.)).r+texture2D(density,uv-vec2(pixel.x,0.)).r+texture2D(density,uv+vec2(0.,pixel.y)).r+texture2D(density,uv-vec2(0.,pixel.y)).r)*.1125;
 float glow=1.-exp(-d*2.);float ridge=pow(smoothstep(.13,.73,d),1.6);
 gl_FragColor=vec4(vec3(.009,.004,.018)+glow*vec3(.075,.021,.17)+ridge*vec3(.20,.075,.32),1.);
}`;
function grid(rate:number){
 const points:number[]=[];const pad=.15,step=1/rate;
 for(let y=-pad;y<=ASPECT+pad;y+=step)for(let x=-pad;x<=1+pad;x+=step)points.push(x,y);
 return new Float32Array(points);
}
function gpu(canvas:HTMLCanvasElement):WaterRenderer|null{
 const gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!gl)return null;
 const program=(vertex:string,fragment:string)=>{
  const p=gl.createProgram();if(!p)return null;
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
   const s=gl.createShader(type);if(!s)return null;
   gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}
   gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);return gl.getProgramParameter(p,gl.LINK_STATUS)?p:null;
 };
 const rays=program(rayVertex,rayFragment),screen=program(screenVertex,screenFragment);
 const rayBuf=gl.createBuffer(),screenBuf=gl.createBuffer(),tex=gl.createTexture(),fbo=gl.createFramebuffer();
 if(!rays||!screen||!rayBuf||!screenBuf||!tex||!fbo)return null;
 const points=grid(225);
 gl.bindBuffer(gl.ARRAY_BUFFER,rayBuf);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,screenBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
 const rayPos=gl.getAttribLocation(rays,'p'),screenPos=gl.getAttribLocation(screen,'p');
 const timeLoc=gl.getUniformLocation(rays,'time'),aspectLoc=gl.getUniformLocation(rays,'aspect');
 const densityLoc=gl.getUniformLocation(screen,'density'),pixelLoc=gl.getUniformLocation(screen,'pixel');
 const bind=(p:WebGLProgram,b:WebGLBuffer,a:number)=>{gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);};
 return {gpu:true,draw(t){
  gl.viewport(0,0,W,H);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  bind(rays,rayBuf,rayPos);gl.uniform1f(timeLoc,t);gl.uniform1f(aspectLoc,ASPECT);gl.drawArrays(gl.POINTS,0,points.length/2);
  gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  bind(screen,screenBuf,screenPos);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(densityLoc,0);gl.uniform2f(pixelLoc,1/W,1/H);gl.drawArrays(gl.TRIANGLES,0,3);
 }};
}
function cpu(canvas:HTMLCanvasElement):WaterRenderer|null{
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const points=grid(184),n=points.length/2,pixels=ctx.createImageData(W,H),density=new Float32Array(W*H);
 // Precompute spatial phases, leaving only two trigonometric operations per
 // wave per frame. This fallback uses the same refraction and forward splats.
 const phases=WATER_WAVES.map(([dx,dy,w,a,s,p])=>{
  const kx=dx*2*Math.PI/w,ky=dy*2*Math.PI/w,ss=new Float32Array(n),cc=new Float32Array(n);
  for(let i=0;i<n;i++){const phase=kx*points[i*2]+ky*points[i*2+1]+p;ss[i]=a*Math.sin(phase);cc[i]=a*Math.cos(phase);}
  return {kx,ky,s,ss,cc};
 });
 return {gpu:false,draw(t){
  density.fill(0);
  const times=phases.map(p=>({c:Math.cos(p.s*t),s:Math.sin(p.s*t)}));
  const splat=(x:number,y:number,weight:number)=>{if(x>=0&&x<W&&y>=0&&y<H)density[y*W+x]+=weight;};
  for(let i=0;i<n;i++){
   let height=0,sx=0,sy=0;
   for(let j=0;j<phases.length;j++){const p=phases[j],q=times[j],c=p.cc[i]*q.c+p.ss[i]*q.s;height+=p.ss[i]*q.c-p.cc[i]*q.s;sx+=p.kx*c;sy+=p.ky*c;}
   const [x,y]=refractWaterSlope(points[i*2],points[i*2+1],height,sx,sy);
   const u=x*W-.5,v=H-y*W-.5,ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy;
   splat(ix,iy,(1-fx)*(1-fy)*.36);splat(ix+1,iy,fx*(1-fy)*.36);splat(ix,iy+1,(1-fx)*fy*.36);splat(ix+1,iy+1,fx*fy*.36);
  }
  const d=pixels.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,k=i*4;
   const light=density[i]*.44+.14*(density[y*W+Math.max(0,x-1)]+density[y*W+Math.min(W-1,x+1)]+density[Math.max(0,y-1)*W+x]+density[Math.min(H-1,y+1)*W+x]);
   const [r,g,b]=waterColor(light);d[k]=r;d[k+1]=g;d[k+2]=b;d[k+3]=255;
  }
  ctx.putImageData(pixels,0,0);
 }};
}
function canvasSource(){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
function fallback(){
 source=canvasSource();renderer=cpu(source);renderer?.draw(elapsed);lastDraw=elapsed;
}
function init(){
 if(source)return;
 source=canvasSource();try{renderer=gpu(source);}catch{renderer=null;}
 if(!renderer){fallback();return;}
 source.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},{once:true});
 renderer.draw(elapsed);lastDraw=elapsed;
}
function tick(now:number){
 raf=0;if(!targets.size){last=0;return;}
 if(last)elapsed+=waterDelta(now-last);last=now;
 // GPU follows the display refresh; CPU uses an approximately 30 fps budget.
 if(renderer&&(renderer.gpu||elapsed-lastDraw>=.028)){
  renderer.draw(elapsed);lastDraw=elapsed;
  if(source)for(const ctx of targets.values())ctx.drawImage(source,0,0,W,H);
 }
 raf=requestAnimationFrame(tick);
}
export function CardFluid(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext('2d');if(!canvas||!ctx)return;
  init();const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible=true;
  const remove=()=>{targets.delete(canvas);if(!targets.size&&raf){cancelAnimationFrame(raf);raf=0;last=0;}};
  const sync=()=>{remove();if(!visible)return;if(source)ctx.drawImage(source,0,0,W,H);if(!media.matches){targets.set(canvas,ctx);if(!raf)raf=requestAnimationFrame(tick);}};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();});observer.observe(canvas);
  media.addEventListener('change',sync);sync();
  return()=>{observer.disconnect();media.removeEventListener('change',sync);remove();};
 },[]);
 return <canvas ref={ref} className="sl-fluid-canvas" width={W} height={H} aria-hidden="true"/>;
}
