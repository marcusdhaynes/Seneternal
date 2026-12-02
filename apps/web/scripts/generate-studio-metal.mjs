import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
// Bake seamless metal microstructure once at build time; no live SVG filters,
// canvas, animation or expensive per-element surface simulation.
const N=512,TAU=Math.PI*2;
const materials=[
 // name, base sRGB, horizontal/vertical brush strength, roughness, patina, seed
 ['titanium',[39,35,51],.72,.19,.27,.09,194],
 ['gunmetal',[21,25,38],.23,.78,.39,.13,483],
 ['amethyst',[57,35,73],.85,.15,.25,.08,672],
 ['obsidian',[24,19,35],.34,.35,.16,.04,951],
 ['champagne',[141,108,65],.83,.14,.23,.18,317],
 ['bronze',[79,49,40],.50,.29,.36,.31,815]
];
const dir=process.argv[2]||fileURLToPath(new URL('../src/assets/metal/',import.meta.url));mkdirSync(dir,{recursive:true});
const table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
function chunk(tag,data){const type=Buffer.from(tag);let c=0xffffffff;for(const b of type)c=table[(c^b)&255]^(c>>>8);for(const b of data)c=table[(c^b)&255]^(c>>>8);return Buffer.concat([u32(data.length),type,data,u32((c^0xffffffff)>>>0)]);}
function png(rgb){const head=Buffer.alloc(13);head.writeUInt32BE(N,0);head.writeUInt32BE(N,4);head[8]=8;head[9]=2;const rows=Buffer.alloc((N*3+1)*N);for(let y=0;y<N;y++){const p=y*(N*3+1);rows[p]=1;for(let i=0;i<N*3;i++)rows[p+1+i]=(rgb[y*N*3+i]-(i>=3?rgb[y*N*3+i-3]:0)+256)&255;}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows,{level:8})),chunk('IEND',Buffer.alloc(0))]);}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function bake([name,base,brushX,brushY,rough,patina,seed]){
 let state=seed;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const grids=new Map();
 function noise(x,y,nx,ny){const key=nx+':'+ny;let g=grids.get(key);if(!g){g=Float32Array.from({length:nx*ny},()=>rand()*2-1);grids.set(key,g);}const u=((x/N*nx)%nx+nx)%nx,v=((y/N*ny)%ny+ny)%ny,ix=Math.floor(u),iy=Math.floor(v);let fx=u-ix,fy=v-iy;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);const at=(a,b)=>g[(b%ny)*nx+a%nx];return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;}
 const height=new Float32Array(N*N),oxidation=new Float32Array(N*N);
 // Multiscale, directional machining marks and irregular micro-scratches.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;const horizontal=.60*noise(x,y,7,256)+.25*noise(x,y,21,128)+.15*noise(x,y,3,64),vertical=.63*noise(x,y,256,7)+.24*noise(x,y,128,21)+.13*noise(x,y,64,3);const micro=noise(x,y,256,256),fine=noise(x,y,128,128);height[i]=brushX*horizontal+brushY*vertical+.12*micro+.11*fine;oxidation[i]=.57*noise(x,y,7,9)+.30*noise(x,y,24,20)+.13*noise(x,y,64,64);}
 const rgb=Buffer.alloc(N*N*3);
 const at=(x,y)=>height[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;
  const dx=(at(x+1,y)-at(x-1,y))*.60,dy=(at(x,y+1)-at(x,y-1))*.60;
  const nz=1/Math.sqrt(1+dx*dx+dy*dy),nx=-dx*nz,ny=-dy*nz;
  // Reflected broad softbox highlights, with anisotropic roughness rather
  // than a diffuse stone bump effect. Different alloys have distinct polish.
  const dot=clamp(nx*.25+ny*(-.36)+nz*.899,0,1);
  const spec=Math.pow(dot,5+18*(1-rough)),grazing=Math.pow(1-nz,2);
  const softbox=.5+.5*Math.cos(TAU*(y/N+(name==='gunmetal'?x/N*.0:0))+.7);
  const reflect=.68+.30*softbox+.25*spec+.15*grazing;
  const ox=oxidation[i]*patina,grain=height[i]*.16;
  for(let c=0;c<3;c++)rgb[i*3+c]=clamp(Math.round(base[c]*(reflect+grain-ox)+spec*(name==='champagne'?14:7)+(rand()-.5)*2.2),0,255);
 }
 writeFileSync(join(dir,name+'.png'),png(rgb));
}
for(const m of materials)bake(m);
console.log('Baked six complementary seamless metal surfaces.');
