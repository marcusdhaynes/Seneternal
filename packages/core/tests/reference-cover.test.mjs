import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url));
test('actual approved reference is bundled with a verified WebP blob',()=>{
 const data=read('assets/book/cover-reference.webp');
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.equal(data.readUInt32LE(4)+8,data.length);
 const sha=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
 assert.equal(sha,'f7940d76cf59f8604d0ad1fc43cad2cc549c534b');
});
test('approved artwork replaces procedural front decorations while preserving physical book and local high-res option',()=>{
 const book=read('components/Book3D.ts').toString(),pseudo=read('components/Pseudo3DBook.ts').toString();
 const art=read('lib/bookCoverArtwork.ts').toString(),app=read('App.tsx').toString();
 assert.match(book,/new THREE.Texture\(reference\)/);
 assert.match(book,/map:foiling,toneMapped:false/);
 assert.match(book,/if\(!reference\)for\(const y of \[-1.20,1.20\]\)/);
 assert.match(book,/referenceCoverFallback\(reference\)/);
 assert.match(book,/leafCount=reference\?44:24/);
 assert.match(pseudo,/book.hitArea=new Rectangle\(-width\*\.56,-height\*\.54,width\*1\.12,height\*1\.08\)/);
 assert.match(pseudo,/bookCoverTextures\.set\(design,\{revision,texture\}\)/);
 assert.match(art,/localStorage.setItem\(KEY,custom\)/);
 assert.match(app,/installBookCoverArtwork\(file\)/);
 assert.match(read('components/TableCanvas.tsx').toString(),/customFloorPattern,bookDesign,bookCoverRevision,bookDock/);
});
