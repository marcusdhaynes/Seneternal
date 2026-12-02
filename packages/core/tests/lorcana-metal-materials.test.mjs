import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
test('six distinct baked metal materials are valid 2048px indexed PNGs',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lorcana-metal-'));
 try{
  execFileSync(process.execPath,[new URL('../../../apps/web/scripts/generate-studio-metal.mjs',import.meta.url).pathname,dir],{timeout:180000});
  const hashes=new Set();
  for(const name of ['titanium','gunmetal','amethyst','obsidian','champagne','bronze']){
   const image=readFileSync(join(dir,name+'.png'));
   assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');
   assert.equal(image.readUInt32BE(16),2048);assert.equal(image.readUInt32BE(20),2048);
   assert.equal(image[25],3);assert.ok(image.length>10000);
   hashes.add(createHash('sha256').update(image).digest('hex'));
  }
  assert.equal(hashes.size,6);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
