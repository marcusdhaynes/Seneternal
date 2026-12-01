import {useEffect,useRef} from 'react';
/* One animated fluid texture for the entire gallery, not one GPU per card.
 * Advect coherent domain-warped noise through a curl-like vector field.
 * Time changes the texture geometry only; no opacity or brightness flashing. */
const W=144,H=202;
const targets=new Set<HTMLCanvasElement>();
let source:HTMLCanvasElement|null=null,render:((t:number)=>void)|null=null,raf=0,last=-1,epoch=-1;
const vertex='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragment=`
precision highp float;
uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(.8,-.6,.6,.8);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p*2.03+vec2(7.3,3.1);a*=.5;}return v;}
// Caustics: animated refracted wave normals focus a continuous web of
// light along the nearest-cell boundaries. No brightness or opacity pulses.
vec2 site(vec2 id,float t){
 float phase=hash(id)*6.2831853;
 return vec2(.5)+.30*vec2(sin(phase+t*.74),cos(phase*1.37+t*.61));
}
float caustic(vec2 p,float t){
 vec2 cell=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 g=vec2(float(x),float(y));vec2 v=g+site(cell+g,t)-f;
  float d=dot(v,v);if(d<a){b=a;a=d;}else if(d<b){b=d;}
 }
 return pow(1.-smoothstep(.015,.18,sqrt(b)-sqrt(a)),2.);
}
void main(){
 vec2 p=gl_FragCoord.xy/vec2(144.,202.)*vec2(4.0,5.6);
 float t=time*.42;
 vec2 drift=vec2(t*.38,-t*.25);
 vec2 q=vec2(fbm(p*.65+drift*.45),fbm(p*.65+vec2(5.2,1.3)-drift*.4));
 vec2 r=vec2(fbm(p+3.4*q+vec2(1.7,9.2)+vec2(-t*.43,t*.24)),fbm(p+3.4*q+vec2(8.3,2.8)+vec2(t*.28,t*.38)));
 float f=fbm(p+4.2*r+drift*.3);
 vec2 warped=p+1.25*r+vec2(.35*sin(p.y*1.9+t),.32*cos(p.x*1.5-t*.83));
 float c=caustic(warped+drift,t)+.44*caustic(warped*1.63-drift*.7,t*.83);
 vec3 col=mix(vec3(.012,.006,.025),vec3(.055,.024,.12),smoothstep(.18,.84,f));
 col+=c*vec3(.19,.075,.35);
 gl_FragColor=vec4(col,1.);
}`;
function shader(canvas:HTMLCanvasElement){
 const gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)return null;
 const compile=(type:number,code:string)=>{const s=gl.createShader(type);if(!s)return null;gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s;};
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();if(!vs||!fs||!program)return null;
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);const time=gl.getUniformLocation(program,'time');
 return (t:number)=>{gl.viewport(0,0,W,H);gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3);};
}
function fallback(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d');if(!ctx)return null;const pixels=ctx.createImageData(W,H);
 return (time:number)=>{const t=time*.42,d=pixels.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const u=x/W*4+t*.38,v=y/H*5.6-t*.25;
   const a=u+.42*Math.sin(v*1.9+t),b=v+.4*Math.cos(u*1.5-t*.83);
   let first=Infinity,second=Infinity;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const cx=Math.floor(a)+i,cy=Math.floor(b)+j,phase=Math.sin(cx*127.1+cy*311.7)*43758.5453;
    const angle=(phase-Math.floor(phase))*Math.PI*2;
    const dx=cx+.5+.3*Math.sin(angle+t*.74)-a,dy=cy+.5+.3*Math.cos(angle*1.37+t*.61)-b;
    const dist=dx*dx+dy*dy;if(dist<first){second=first;first=dist;}else if(dist<second)second=dist;
   }
   const r=Math.pow(Math.max(0,1-(Math.sqrt(second)-Math.sqrt(first))/.18),2),k=(y*W+x)*4;
   d[k]=5+49*r;d[k+1]=2+19*r;d[k+2]=10+90*r;d[k+3]=255;
  }ctx.putImageData(pixels,0,0);};
}
function init(){
 if(source)return;source=document.createElement('canvas');source.width=W;source.height=H;
 try{render=shader(source);}catch{render=null;}
 if(!render){source=document.createElement('canvas');source.width=W;source.height=H;render=fallback(source);}
}
function tick(now:number){
 raf=0;if(!targets.size)return;
 if(epoch<0)epoch=now;
 if(now-last>=32){last=now;render?.((now-epoch)/1000);if(source)for(const canvas of targets){canvas.getContext('2d')?.drawImage(source,0,0,W,H);}}
 raf=requestAnimationFrame(tick);
}
export function CardFluid(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  init();
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const add=()=>{if(media.matches){render?.(0);if(source)canvas.getContext('2d')?.drawImage(source,0,0,W,H);return;}if(source&&last>=0)canvas.getContext('2d')?.drawImage(source,0,0,W,H);targets.add(canvas);if(!raf)raf=requestAnimationFrame(tick);};
  const remove=()=>{targets.delete(canvas);if(!targets.size&&raf){cancelAnimationFrame(raf);raf=0;}};
  let visible=true;
  const sync=()=>{remove();if(visible)add();};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();});observer.observe(canvas);
  media.addEventListener('change',sync);add();
  return()=>{observer.disconnect();media.removeEventListener('change',sync);remove();};
 },[]);
 return <canvas ref={ref} className="sl-fluid-canvas" width={W} height={H} aria-hidden="true"/>;
}
