import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {wovenFeltPixels} from '../../../apps/web/src/lib/wovenFelt.ts';
test('native felt has enough local contrast for fine detail without high-contrast seams',()=>{
  const n=512,p=wovenFeltPixels(n,[23,78,56]);
  const at=(x,y)=>p[(y*n+x)*4+1];
  let gradient=0,h=0,v=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    gradient+=Math.abs(at(x,y)-at((x+1)%n,y))+Math.abs(at(x,y)-at(x,(y+1)%n));
  }
  for(let i=0;i<n;i++){
    h+=Math.abs(at(0,i)-at(n-1,i));v+=Math.abs(at(i,0)-at(i,n-1));
  }
  const average=gradient/(2*n*n);
  assert.ok(average>3.8&&average<6);
  assert.ok(h/n<average+2&&v/n<average+2);
});
test('table and floor use denser felt repeats while hardwood stays unchanged',()=>{
  const source=(file)=>readFileSync(new URL('../../../apps/web/src/'+file,import.meta.url),'utf8');
  const table=source('components/TableCanvas.tsx');
  assert.match(table,/id==='gray-felt-tile'\?240:/);
  assert.match(table,/id==='emerald-felt-tile'\?320:/);
  assert.match(table,/id\.includes\('felt'\)\?240:720/);
  assert.match(table,/some\(wood=>id\.includes\(wood\)\)\?910:/);
  const detail=source('lib/materialDetail.ts');
  assert.match(detail,/ctx\.drawImage\(albedo,0,0,size,size\)/);
  assert.match(detail,/wovenFeltPixels\(detailSize,\[128,128,128\],hashSeed\(seedText\)\)/);
  assert.match(detail,/ctx\.putImageData\(data,0,0\)/);
});
