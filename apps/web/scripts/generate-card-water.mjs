import {deflateSync} from 'node:zlib';
import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
// Periodic wave refraction baked into a lossless animated PNG. No browser GPU or JS clock required.
const ANDROID=process.env.TAURI_ENV_PLATFORM==='android'||(process.env.TAURI_ENV_TARGET_TRIPLE||'').includes('android');
const W=128,H=180,FPS=ANDROID?12:25,SECONDS=8,FRAMES=FPS*SECONDS,DEPTH=.55,ETA=1/1.333;
const WAVES=[[.970,.243,.43,.010,3,.25],[-.342,.940,.32,.008,4,1.7],[.707,-.707,.24,.0048,5,4],[.196,.981,.18,.0026,6,2.2],[-.866,-.5,.55,.010,2,5.1],[.906,.423,.13,.0014,7,3.4]];
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
function chunk(type,data){const tag=Buffer.from(type);let c=0xffffffff;for(const b of tag)c=crcTable[(c^b)&255]^(c>>>8);for(const b of data)c=crcTable[(c^b)&255]^(c>>>8);return Buffer.concat([u32(data.length),tag,data,u32((c^0xffffffff)>>>0)]);}
const px=[],py=[],step=1/190;for(let y=-.16;y<=H/W+.16;y+=step)for(let x=-.16;x<=1+.16;x+=step){px.push(x);py.push(y);}
const n=px.length;
const waves=WAVES.map(([dx,dy,w,a,harmonic,phase])=>{const kx=dx*2*Math.PI/w,ky=dy*2*Math.PI/w,s=new Float32Array(n),c=new Float32Array(n);for(let i=0;i<n;i++){const q=kx*px[i]+ky*py[i]+phase;s[i]=a*Math.sin(q);c[i]=a*Math.cos(q);}return {kx,ky,harmonic,s,c};});
const density=new Float32Array(W*H),raw=Buffer.alloc((W+1)*H);
function frame(f){density.fill(0);const t=2*Math.PI*f/FRAMES,phase=waves.map(w=>[Math.cos(w.harmonic*t),Math.sin(w.harmonic*t)]);
 for(let i=0;i<n;i++){let h=0,sx=0,sy=0;for(let j=0;j<waves.length;j++){const w=waves[j],[c,s]=phase[j],q=w.c[i]*c+w.s[i]*s;h+=w.s[i]*c-w.c[i]*s;sx+=w.kx*q;sy+=w.ky*q;}const nz=1/Math.sqrt(1+sx*sx+sy*sy),k=-ETA*nz+Math.sqrt(1-ETA*ETA*(1-nz*nz)),travel=(DEPTH+h)/(ETA+k*nz),x=(px[i]+k*sx*nz*travel)*W-.5,y=H-(py[i]+k*sy*nz*travel)*W-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;if(ix<0||ix>=W-1||iy<0||iy>=H-1)continue;const at=iy*W+ix;density[at]+=(1-fx)*(1-fy)*.29;density[at+1]+=fx*(1-fy)*.29;density[at+W]+=(1-fx)*fy*.29;density[at+W+1]+=fx*fy*.29;}
 for(let y=0;y<H;y++){raw[y*(W+1)]=0;for(let x=0;x<W;x++){const i=y*W+x,d=density[i]*.52+.12*(density[y*W+Math.max(0,x-1)]+density[y*W+Math.min(W-1,x+1)]+density[Math.max(0,y-1)*W+x]+density[Math.min(H-1,y+1)*W+x]);raw[y*(W+1)+1+x]=Math.round(63*Math.min(1,Math.max(0,(d-.12)/1.1)));}}return deflateSync(raw,{level:6});}
const header=Buffer.alloc(13);header.writeUInt32BE(W,0);header.writeUInt32BE(H,4);header[8]=8;header[9]=3;
const palette=Buffer.alloc(192);for(let i=0;i<64;i++){const d=i/63,g=1-Math.exp(-d*2.3),r=Math.pow(d,1.5);palette[i*3]=Math.round(3+14*g+48*r);palette[i*3+1]=Math.round(1+5*g+17*r);palette[i*3+2]=Math.round(7+30*g+79*r);}
const parts=[Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('PLTE',palette),chunk('acTL',Buffer.concat([u32(FRAMES),u32(0)]))];let seq=0;
for(let f=0;f<FRAMES;f++){const ctl=Buffer.alloc(26);ctl.writeUInt32BE(seq++,0);ctl.writeUInt32BE(W,4);ctl.writeUInt32BE(H,8);ctl.writeUInt16BE(1,20);ctl.writeUInt16BE(FPS,22);parts.push(chunk('fcTL',ctl));const data=frame(f);parts.push(f===0?chunk('IDAT',data):chunk('fdAT',Buffer.concat([u32(seq++),data])));}
parts.push(chunk('IEND',Buffer.alloc(0)));const file=process.argv[2]||new URL('../public/card-water-v3.png',import.meta.url);if(typeof file==='string')mkdirSync(dirname(file),{recursive:true});writeFileSync(file,Buffer.concat(parts));console.log('Generated '+FRAMES+' animated water frames ('+Math.round(parts.reduce((n,p)=>n+p.length,0)/1024)+' KiB)');
