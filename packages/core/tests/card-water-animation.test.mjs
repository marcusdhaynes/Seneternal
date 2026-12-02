import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {inflateSync} from 'node:zlib';
test('native animated water has 200 changing 40ms frames, infinite loop and a continuous seam',()=>{
 const dir=mkdtempSync(join(tmpdir(),'card-water-'));
 try{
 const file=join(dir,'water.png');
 execFileSync(process.execPath,[new URL('../../../apps/web/scripts/generate-card-water.mjs',import.meta.url).pathname,file],{timeout:120000});
 const png=readFileSync(file);let at=8,count=0;const frames=[];
 while(at<png.length){const size=png.readUInt32BE(at),type=png.toString('ascii',at+4,at+8),body=png.subarray(at+8,at+8+size);at+=12+size;
 if(type==='acTL'){assert.equal(body.readUInt32BE(0),200);assert.equal(body.readUInt32BE(4),0);}
 if(type==='fcTL'){count++;assert.equal(body.readUInt16BE(20),1);assert.equal(body.readUInt16BE(22),25);}
 if(type==='IDAT'||type==='fdAT')frames.push(inflateSync(type==='fdAT'?body.subarray(4):body));
 }
 assert.equal(count,200);assert.equal(frames.length,200);
 const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/a.length;};
 for(let i=0;i<20;i++)assert.ok(diff(frames[i*10],frames[i*10+1])>.2,'moving pair '+i);
 assert.ok(diff(frames[199],frames[0])<diff(frames[100],frames[0]));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
