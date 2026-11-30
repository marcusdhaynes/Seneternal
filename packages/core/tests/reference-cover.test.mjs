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
test('the default cover uses continuous physical materials, modeled hardware and a matching fallback',()=>{
 const book=read('components/Book3D.ts').toString(),pseudo=read('components/Pseudo3DBook.ts').toString();
 const art=read('lib/bookCoverArtwork.ts').toString(),app=read('App.tsx').toString();
 assert.match(book,/design==='dragon'&&hasCustomBookCover\(\)/);
 assert.doesNotMatch(book,/new THREE.Texture\(reference\)/);
 assert.doesNotMatch(book,/referenceCoverFallback/);
 assert.match(book,/new THREE.ShapeGeometry\(shape,16\)/);
 assert.match(book,/uv.setXY\(i,pos.getX\(i\)\/BOARD_W\+\.5,pos.getY\(i\)\/BOARD_H\+\.5\)/);
 assert.match(book,/mesh\(surface,face,0,0,\.3232\)/);
 assert.match(book,/new THREE.MeshPhysicalMaterial\(\{map:coverMap,bumpMap,bumpScale:\.022,metalnessMap/);
 assert.match(book,/drawFoilStencil\(mask.ctx,style\)/);
 assert.match(book,/new THREE.ExtrudeGeometry\(plate,/);
 assert.match(book,/new THREE.TubeGeometry/);
 assert.match(book,/new THREE.SphereGeometry\(\.026/);
 assert.match(book,/for\(let i=0;i<52;i\+\+\)/);
 assert.match(book,/renderFallback\(themes\[design\],surfaces\)/);
 assert.match(pseudo,/book.hitArea=new Rectangle\(-width\*\.56,-height\*\.54,width\*1\.12,height\*1\.08\)/);
 assert.match(pseudo,/bookCoverTextures\.set\(design,\{revision,texture\}\)/);
 assert.match(art,/localStorage.setItem\(KEY,custom\)/);
 assert.match(app,/installBookCoverArtwork\(file\)/);
 assert.match(read('components/TableCanvas.tsx').toString(),/customFloorPattern,bookDesign,bookCoverRevision,bookDock/);
});

test('spine and brass corners follow the shared hardcover dimensions',()=>{
 const book=read('components/Book3D.ts').toString();
 assert.match(book,/roundedCover\(BOARD_W,BOARD_H,BOARD_RADIUS\)/);
 assert.match(book,/const half=BOARD_H\/2,cap=BOARD_RADIUS/);
 assert.match(book,/new THREE.LatheGeometry\(spineProfile,48\)/);
 assert.match(book,/spine.scale.z=SPINE_DEPTH\/SPINE_RADIUS/);
 assert.match(book,/const inset=GUARD_INSET,arc=BOARD_RADIUS/);
 assert.match(book,/plate.quadraticCurveTo\(inset,inset,arc,inset\)/);
 assert.match(book,/new THREE.LineCurve3\(outerLip\[i-1\],outerLip\[i\]\)/);
 assert.doesNotMatch(book,/ridge.scale.set\(-sx\*\.85/);
 assert.match(book,/rounded\(x-38,y,63,h,24\)/);
});

test('approved top-down folio replaces the entire default sprite, not just an overlay',()=>{
 const book=read('components/Book3D.ts').toString(),folio=read('components/ApprovedClosedFolio.ts').toString();
 assert.match(book,/if\(design==='dragon'&&!custom\)return paintApprovedFolio\(makeLeather\(themes\[design\]\)\)/);
 assert.match(folio,/canvas.width=1800;canvas.height=2376/);
 assert.match(folio,/rnd\(X,Y,BW,BH,R\);g.clip\(\)/);
 assert.match(folio,/lettering\('SENETERNAL'/);
 assert.match(folio,/lettering\('THE TABLETOP'/);
 assert.match(folio,/lettering\('COMPANION'/);
 assert.match(folio,/for\(let i=0;i<8;i\+\+\)/);
 assert.match(folio,/g.createPattern\(leather,'repeat'\)/);
 assert.doesNotMatch(folio,/drawImage\(/);
});
