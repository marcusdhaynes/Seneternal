import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
// High-resolution, seamless material bake. Each alloy has independent
// anisotropic roughness, machining direction, scratch wear and patina.
const ANDROID=process.env.TAURI_ENV_PLATFORM==='android'||(process.env.TAURI_ENV_TARGET_TRIPLE||'').includes('android');
// Android APK embeds these textures: bake at 1024 there (web/desktop keep 2048).
const N=ANDROID?1024:2048;const S=N/2048;
const materials=[
 // alloy, reference tint, direction, roughness, polish, patina, seed
 ['titanium',[60,56,72],0,.32,.64,.06,194],
 ['gunmetal',[35,41,53],1,.48,.45,.10,483],
 ['amethyst',[76,48,94],0,.22,.82,.04,672],
 ['obsidian',[35,30,45],2,.19,.86,.035,951],
 ['champagne',[175,132,76],0,.24,.82,.12,317],
 ['bronze',[112,72,49],2,.39,.57,.27,815]
];
const outputDirectory=process.argv[2]||fileURLToPath(new URL('../src/assets/metal/',import.meta.url));mkdirSync(outputDirectory,{recursive:true});
const table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
function chunk(tag,data){const type=Buffer.from(tag);let c=0xffffffff;for(const b of type)c=table[(c^b)&255]^(c>>>8);for(const b of data)c=table[(c^b)&255]^(c>>>8);return Buffer.concat([u32(data.length),type,data,u32((c^0xffffffff)>>>0)]);}

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>t*t*(3-2*t);
// Palette preserves 256 distinct luminance levels per alloy, minimizing
// download cost without reducing the spatial resolution or scratch detail.
function png(indices,base){
 const head=Buffer.alloc(13);head.writeUInt32BE(N,0);head.writeUInt32BE(N,4);head[8]=8;head[9]=3;
 const palette=Buffer.alloc(768);
 for(let i=0;i<256;i++){
  const l=i/255,reflection=Math.pow(l,1.25),white=Math.pow(l,5)*.32;
  for(let c=0;c<3;c++)palette[i*3+c]=clamp(Math.round(base[c]*(.27+1.48*reflection)+255*white),0,255);
 }
 const rows=Buffer.alloc((N+1)*N);
 for(let y=0;y<N;y++){const row=y*(N+1);rows[row]=1;for(let x=0;x<N;x++)rows[row+1+x]=(indices[y*N+x]-(x?indices[y*N+x-1]:0)+256)&255;}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('PLTE',palette),chunk('IDAT',deflateSync(rows,{level:6})),chunk('IEND',Buffer.alloc(0))]);
}
function bake([name,base,dir,rough,polish,patina,seed]){
 let state=seed;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const height=new Float32Array(N*N),oxidation=new Float32Array(N*N),wear=new Float32Array(N*N);
 // Periodic bilinear interpolation of independent multiscale manufacturing maps.
 function field(target,gx,gy,strength){
  const g=Float32Array.from({length:gx*gy},()=>rand()*2-1);
  const ix=new Uint16Array(N),nx=new Uint16Array(N),fx=new Float32Array(N);
  for(let x=0;x<N;x++){const u=x*gx/N,i=Math.floor(u);ix[x]=i;nx[x]=(i+1)%gx;fx[x]=smooth(u-i);}
  for(let y=0;y<N;y++){const v=y*gy/N,i=Math.floor(v),f=smooth(v-i),a=i*gx,b=((i+1)%gy)*gx;
   for(let x=0;x<N;x++){const j=ix[x],k=nx[x],t=fx[x];target[y*N+x]+=strength*((g[a+j]+(g[a+k]-g[a+j])*t)*(1-f)+(g[b+j]+(g[b+k]-g[b+j])*t)*f);}
  }
 }
 const brush=(gx,gy,a)=>field(height,dir===1?gy:gx,dir===1?gx:gy,a);
 brush(11,1024*S,dir===2?.22:.59);brush(31,512*S,.25);brush(5,256*S,.14);brush(81,1536*S,.09);
 if(dir===2){field(height,1024*S,19,.24);field(height,512*S,43,.14);}
 field(height,1024*S,1024*S,.075);field(height,256*S,256*S,.055);
 field(oxidation,9,11,.56);field(oxidation,37,41,.31);field(oxidation,128*S,128*S,.13);
 // Fine irregular elongated micro-scratches, faded ends and subpixel edges.
 for(let i=0;i<18000*S*S;i++){
  const x=rand()*N,y=rand()*N,length=(5+Math.pow(rand(),2)*175)*S,depth=(.07+rand()*.26)*(rand()<.72?-1:1);
  const angle=(dir===1?Math.PI/2:dir===2?rand()*Math.PI:0)+(rand()-.5)*.08;
  const vx=Math.cos(angle),vy=Math.sin(angle);
  for(let j=0;j<length;j++){
   const sx=x+vx*j,sy=y+vy*j,ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
   const d=depth*Math.sin(Math.PI*j/length);
   for(let a=0;a<2;a++)for(let b=0;b<2;b++){
    const k=((iy+b)&(N-1))*N+((ix+a)&(N-1)),w=(a?fx:1-fx)*(b?fy:1-fy);
    height[k]+=d*w;wear[k]+=Math.abs(d)*w;
   }
  }
 }
 // Convert the measured surface slopes to reflected viewing rays. Model
 // extended studio lights with broad anisotropic lobes (not diffuse noise).
 const pixels=Buffer.alloc(N*N),strength=.72;
 const at=(x,y)=>height[(y&(N-1))*N+(x&(N-1))];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,dx=(at(x+1,y)-at(x-1,y))*strength,dy=(at(x,y+1)-at(x,y-1))*strength;
  const nz=1/Math.sqrt(1+dx*dx+dy*dy),rx=-2*dx*nz*nz,ry=-2*dy*nz*nz;
  const ax=dir===1?ry:rx,ay=dir===1?rx:ry;
  const narrow=.13+rough*.22,wide=.70+rough*.55;
  const softbox=Math.exp(-((ax-.06)*(ax-.06)/(wide*wide)+(ay+.16)*(ay+.16)/(narrow*narrow)));
  const rim=Math.exp(-((ax+.12)*(ax+.12)/.48+(ay-.36)*(ay-.36)/.06));
  const fine=height[i]*.085,oxide=oxidation[i]*patina*.34;
  const l=.31+polish*.23*softbox+.18*rim+fine-oxide+Math.min(.13,wear[i]*.48)+(rand()-.5)*.013;
  pixels[i]=clamp(Math.round(l*255),0,255);
 }
 writeFileSync(join(outputDirectory,name+'.png'),png(pixels,base));
}
for(const m of materials)bake(m);
console.log('Baked six distinct '+N+' x '+N+' physically shaded metal surfaces.');
