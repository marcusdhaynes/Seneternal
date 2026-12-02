import test from 'node:test';
import assert from 'node:assert/strict';
import {drawerInnerWell,isBookWithinDrawer,isBookCenterWithinDrawer,bookOpenPoseX,bookSavedOffset,tableBookHome,rightBookDock,nearRightBookDock,normalizeBookFreeScale,BOOK_FREE_SCALES} from
  '../../../apps/web/src/lib/bookDrawerPlacement.ts';

test('a book centered in the open drawer belongs to that drawer',()=>{
  const well=drawerInnerWell(250,49,62,290);
  assert.equal(isBookWithinDrawer(250,158.5,44*1.06,44/0.76*1.06,well),true);
});
test('a book resting on the playmat cannot inherit drawer movement',()=>{
  const well=drawerInnerWell(250,49,62,290);
  assert.equal(isBookWithinDrawer(120,100,46,60,well),false);
});
test('the same book moves in lockstep with its drawer',()=>{
  const well=drawerInnerWell(250,49,62,290);
  const shift=-67;
  assert.equal(isBookWithinDrawer(250+shift,158.5,46,60,well,shift),true);
  assert.equal(bookOpenPoseX(250+shift,shift),250);
});
test('a partially outside book does not snap into a drawer',()=>{
  const well=drawerInnerWell(250,49,62,290);
  assert.equal(isBookWithinDrawer(300,158,46,60,well),false);
});
test('left and right drawers use the same fit rules',()=>{
  const left=drawerInnerWell(-250,49,62,290);
  assert.equal(isBookWithinDrawer(-250,150,46,60,left),true);
  assert.equal(isBookWithinDrawer(250,150,46,60,left),false);
});

test('saved offset does not apply the previous book offset twice',()=>{
  const baseRight=250,oldOffset=-24;
  const start=baseRight+oldOffset;
  const drop=start-40;
  const saved=bookSavedOffset(oldOffset,drop,start);
  assert.equal(saved,-64);
  assert.equal(baseRight+saved,drop);
});
test('drop in opposite drawer persists its open-pose coordinate',()=>{
  const baseRight=250,oldOffset=10,leftDrop=-250;
  const saved=bookSavedOffset(oldOffset,leftDrop,baseRight+oldOffset);
  assert.equal(baseRight+saved,leftDrop);
});

test('right-drawer book snap is available as soon as the book center is within the walls',()=>{
  const right=drawerInnerWell(320,42,62,294);
  assert.equal(isBookCenterWithinDrawer(320,151,right),true);
  assert.equal(isBookCenterWithinDrawer(320-32,151,right),true);
  assert.equal(isBookCenterWithinDrawer(320-45,151,right),false);
  assert.equal(isBookCenterWithinDrawer(200,151,right),false);
});
test('right-drawer snap resets previous free offset to the home coordinate',()=>{
  const right=drawerInnerWell(320,42,62,294);
  const originalBaseX=320,previousOffsetX=-110;
  const start=originalBaseX+previousOffsetX;
  const saved=bookSavedOffset(previousOffsetX,right.x,start);
  assert.equal(originalBaseX+saved,right.x);
});

test('widened right-drawer book fits and spans the top-row coin pair',()=>{
  const well=drawerInnerWell(320,49,62,290);
  const width=62-8,height=width/.76;
  const y=194-height*.44-10;
  assert.equal(isBookWithinDrawer(320,y,width*1.06,height*1.06,well),true);
  assert.ok(width>=2*15+2*(16*1.08*.9*.72)-.5);
});


test('default Seneternal book is always on exposed tabletop felt',()=>{
  const matWidth=586,matHeight=388,bookWidth=54,bookHeight=54/.76;
  const home=tableBookHome(matWidth,matHeight,bookWidth,bookHeight);
  assert.ok(home.x-bookWidth/2>matWidth/2,
    'book sits outside the playmat card pockets');
  assert.ok(home.y+bookHeight/2<-matHeight/2,
    'book sits in the upper felt, above the two box openings');
  const drawer=drawerInnerWell(matWidth/2+62/2+3,49,62,290);
  assert.equal(isBookWithinDrawer(home.x,home.y,bookWidth,bookHeight,drawer),false,
    'closing the right drawer cannot hide the default book');
  assert.equal(isBookWithinDrawer(home.x,home.y,bookWidth,bookHeight,
    drawerInnerWell(-(matWidth/2+62/2+3),49,62,290)),false,
    'closing the left drawer cannot hide the default book');
});

test('right drawer centers the compact book between final label and bottom liner',()=>{
 const d=rightBookDock(320,-96,194,62,-96+68+3*39+19+7.5);
 assert.equal(d.x,320);assert.equal(d.y-d.top,d.bottom-d.y);
 assert.ok(d.height*1.06<=d.bottom-d.top-4+1e-8);
 assert.ok(d.width*1.06<=d.wellWidth-4+1e-8);
 assert.equal(nearRightBookDock(320,d.y,d),true);
 assert.equal(nearRightBookDock(320,d.top-25,d),false);
 assert.equal(nearRightBookDock(320,d.y,d,-50),false);
 assert.equal(nearRightBookDock(-320,d.y,d),false);
});
test('free scale supports exactly five sizes and defaults to double',()=>{
 assert.deepEqual(BOOK_FREE_SCALES,[1,1.5,2,2.5,3]);
 for(const n of BOOK_FREE_SCALES)assert.equal(normalizeBookFreeScale(String(n)),n);
 for(const n of [null,undefined,0,4,'invalid'])assert.equal(normalizeBookFreeScale(n),2);
});

test('docked book follows drawer and free book uses scaled collision bounds',async()=>{
 const {readFileSync}=await import('node:fs');
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const table=src('components/TableCanvas.tsx'),app=src('App.tsx');
 assert.match(table,/drawer.addChild\(book\);resizeTo\(1\);book.position.set\(slot.x,slot.y\)/);
 assert.match(table,/resizeTo\(freeScale\)/);
 assert.match(table,/Math.max\(book.scale.x,targetScale\)/);
 assert.match(table,/getSolidContacts\(mat,halfWidth\*scale,halfHeight\*scale\)/);
 assert.match(table,/node.hitArea instanceof Rectangle/);
 assert.match(table,/onMove\(\{x:0,y:0\},deckbox\?'right':'left'\)/);
 assert.match(app,/setBookOffset\(point\);setBookDock\(dock\)/);
 assert.match(app,/aria-label="Book size outside drawer"/);
});

test('both drawer accessories share drag and collision behavior, but only the book scales',async()=>{
 const {readFileSync}=await import('node:fs');
 const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
 const table=src('components/TableCanvas.tsx'),app=src('App.tsx');
 assert.match(app,/return \{dock:'left',offset:\{x:0,y:0\}\}/);
 assert.match(table,/getSolidContacts,bookDock,bookFreeScale,seatDrawers.get\(-1\)/);
 assert.match(table,/getSolidContacts,saved.dock,1,drawerGroup,true/);
 assert.match(table,/deckbox\?\(_scale:number\)=>book.scale.set\(1\)/);
 assert.match(table,/visibleBookColliders\(board,1,1,book,mat\)/);
 assert.match(app,/onOpenDeckbuilder=\{intent=>/);assert.match(app,/if\(intent==='hold'\)\{setDeckboxGame\(null\);setStudioInitialGame\(tcg\);setTcgStudioOpen\(true\)/);assert.match(app,/setDeckboxGame\(tcg\)/);
});
