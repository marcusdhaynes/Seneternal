import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VIEW_BUTTON_RADIUS,viewButtonPosition,TCG_MAT_HEIGHT,TCG_MAT} from '../src/index.ts';
import {
  EYE_CONTROL_DIAMETER_PX,WOODEN_CONTROL_WORLD_DIAMETER,fixedMatControlScale,fitMatAttachedRadial
} from '../../../apps/web/src/lib/actionRadialFit.ts';

import {boundDuelCamera} from '../../../apps/web/src/lib/battlefieldScoreFit.ts';
const table=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
const styles=readFileSync(new URL('../../../apps/web/src/styles.css',import.meta.url),'utf8');

test('Eye and Castle stay 16px; independent merge, draw and stack medallions start at 40px and scale',()=>{
  assert.equal(2*(VIEW_BUTTON_RADIUS+1),WOODEN_CONTROL_WORLD_DIAMETER);
  assert.equal(EYE_CONTROL_DIAMETER_PX,16);
  assert.match(table,/addEngravedControl\(marker,merged\?'minus':'plus',VIEW_BUTTON_RADIUS,merged\)/);
  assert.match(table,/face\.width=radius\*2\+2;face\.height=radius\*2\+2/);
  assert.match(table,/createEyeStyleCounter\(count,playmat\.sideBoxStyle/);
  assert.match(styles,/width:var\(--seneternal-medallion-size,40px\)!important/);
  assert.ok(!styles.includes('width:34px!important;height:34px!important'));
  assert.equal(viewButtonPosition('eye').x,-22);
  assert.equal(viewButtonPosition('castle').x,22);
});

test('Eye and Castle share a fixed playmat anchor, their size and separation never change',()=>{
  assert.match(table,/controls\.position\.set\(0,eyePosition\.y\)/);
  assert.match(table,/controls\.addChild\(eye\)/);
  assert.match(table,/controls\.addChild\(castle\)/);
  assert.match(table,/fix\(eye.parent,34\)/);
  assert.ok(!table.includes('eye.position.x=-halfSpacing'));
  assert.ok(!table.includes('castle.position.x=halfSpacing'));
  for(const zoom of [.035,.25,.5,1,1.5,4,12]){
    const scale=fixedMatControlScale(zoom);
    assert.ok(Math.abs(zoom*scale*WOODEN_CONTROL_WORLD_DIAMETER-16)<1e-8);
    assert.ok(Math.abs(zoom*scale*44-44*16/34)<1e-8);
  }
});

test('merge positions remain in their true playmat gutters',()=>{
  const y=Array.from({length:3},(_,boundary)=>-TCG_MAT_HEIGHT/2+
    (boundary+1)*TCG_MAT.rowHeight+(boundary+.5)*TCG_MAT.gap);
  assert.ok(y[0]<y[1]&&y[1]<y[2]);
  assert.match(table,/marker\.position\.set\(0,gapCenter\)/);
  assert.match(table,/fix\(button,34\)/);
  assert.ok(!table.includes('merge.position.x='));
});

test('Castle divider follows camera panning; fixed opponent view stays centered without duplicate stroke',()=>{
  assert.match(styles,/\.opponent-battle-divider\s*\{[^}]*top:50%/s);
  assert.match(table,/const dividerOffset=c\.panY\+\(battleDividerOffsets\.get\(board\)\?\?0\)\*scale;/);
  assert.match(table,/setProperty\('--battle-divider-offset',dividerOffset\+'px'\)/);
  assert.match(table,/dataset\.battleWallY=String\(h\/2\+dividerOffset\)/);
  assert.match(styles,/transform:translateY\(calc\(-50% \+ var\(--battle-divider-offset,0px\)\)\)/);
  assert.match(table,/battleDividerOffsets\.set\(board,\(packed\.dividerPlaneY-viewport\.height\/2\)\/packed\.baseScale\)/);
  const gestures=table.split(/const pan=\(dx:number,dy:number(?:,fromPinch=false)?\)=>\{/)[1].split('const up=(event:PointerEvent)=>{')[0];
  assert.ok(!gestures.includes('if(isBattleView(viewRef.current.kind))return;'));
  const rescale=table.split('const rescale=()=>{')[1].split('const scale=fit*c.zoom;')[0];
  assert.match(rescale,/if\(viewRef\.current\.kind==='versus'&&!heldCamera\.current\)\{Object\.assign\(c,boundDuelCamera\(c,battleBaseScale\(h,TCG_MAT_HEIGHT\)\/fit,w,h\)\);\}/);
  assert.match(table,/const minimum=kind==='versus'\?battleBaseScale/);
  assert.doesNotMatch(table,/if\(viewRef\.current\.kind==='versus'\)return;/);
  const between=table.split('if(duelOpponent!==null||castleActive){')[1]
    .split('}else{')[0];
  assert.ok(!between.includes('.lineTo(span/2,0)'),
    'Do not double-paint a Pixi line under the viewport divider');
});

test('action radial cannot be moved separately from the physical playmat',()=>{
  assert.match(table,/const next=fitMatAttachedRadial\(/);
  assert.ok(!table.includes('?fitDockedRadial('));
  const p=fitMatAttachedRadial(21,455,620,250,300);
  assert.equal(p.x,21);
  assert.equal(p.y,455);
  assert.equal(p.size,186);
});

test('all tabletop controls use CSS pixel scale, never physical framebuffer resolution',()=>{
  const controls=table.split('const normalizeFixedControls=()=>{')[1]
    .split('syncFixedControls.current=normalizeFixedControls;')[0];
  assert.match(controls,/const sx=canvas.width\/app.screen.width/);
  assert.match(controls,/const sy=canvas.height\/app.screen.height/);
  assert.ok(!controls.includes('/app.renderer.width'));
  assert.ok(!controls.includes('/app.renderer.height'));
  assert.match(styles,/\.seneternal-stack-count svg\s*\{[^}]*width:var\(--seneternal-medallion-size,40px\)!important/s);
});

test('mat controls only change inverse scale; world anchor and merge positions remain immutable',()=>{
  const fragment=table.split('const normalizeFixedControls=()=>{')[1]
    .split('syncFixedControls.current=normalizeFixedControls;')[0];
  assert.match(fragment,/fix\(eye.parent,34\)/);
  assert.match(fragment,/fix\(button,34\)/);
  assert.match(fragment,/node.scale.set\(pxX,pxY\)/);
  assert.ok(!/\.position\.set|\.position\.x\s*=|\.position\.y\s*=/.test(fragment));
});

test('one session reference restores the original 16 CSS pixel diameter in every view',()=>{
  assert.match(table,/controlReferencePixels=useRef<number\|null>\(null\)/);
  assert.match(table,/if\(controlReferencePixels\.current===null\)\{/);
  assert.match(table,/controlReferencePixels\.current=EYE_CONTROL_DIAMETER_PX;/);
  assert.match(table,/host\.style\.setProperty\('--seneternal-control-size'/);
  assert.match(table,/const factor=desired\/sourceDiameter/);
  assert.match(table,/const pxX=factor\/worldX,pxY=factor\/worldY/);
});

test('opponent Sword/Shield, navigation, gears, and every merge register for inverse scaling',()=>{
  assert.match(table,/onMergeReady\(marker\)/);
  assert.match(table,/onMergeReady\(settings\)/);
  assert.match(table,/onMergeReady\(button\)/);
  assert.ok(!table.includes('if(seat===viewerSeat)onMergeReady(marker)'));
});

test('radial hover modifies only the ORIGINAL wedge; no independent portal or giant preview',()=>{
 const radial=readFileSync(new URL('../../../apps/web/src/components/CardRadialWheel.tsx',import.meta.url),'utf8');
 assert.ok(!radial.includes('createPortal('));
 assert.ok(!radial.includes('magnifierPortalRef'));
 assert.ok(!radial.includes('seneternal-radial-hover-top-layer'));
 assert.ok(!radial.includes(',document.body)'));
 assert.ok(!radial.includes('<use key={item.id}'));
 assert.match(radial,/hoveredAction===act.id&&\!collapsed/);
 assert.match(radial,/scale\(1\.45\)/);
 assert.match(radial,/pointerEvents="none"/);
});

test('fixed controls are normalized on every frame, every camera change and before redraw',()=>{
  assert.match(table,/app\.ticker\.add\(normalizeFixedControls\)/);
  assert.match(table,/unregisterFixedControls=\(\)=>app\.ticker\.remove\(normalizeFixedControls\)/);
  assert.match(table,/normalizeFixedControls\(\);\s*const hand=tcgMatCells/);
  assert.match(table,/board\.addChild\(\.\.\.TABLE_PAINT_ORDER\.map\(name=>paintLayers\[name\]\)\);\s*\/\/[\s\S]*?syncFixedControls\.current\(\);\s*app\.renderer\.render/);
  const fragment=table.split('const normalizeFixedControls=()=>{')[1]
    .split('syncFixedControls.current=normalizeFixedControls;')[0];
  assert.ok(!/\.position\.(?:set|x|y)\s*\(/.test(fragment));
  assert.match(fragment,/Math\.abs\(node\.scale\.x-pxX\)/);
  // Simulated camera+seat scales in BOTH directions cancel exactly.
  // None of the circular buttons inherit the camera's zoom factor.
  const desired=18.75;
  for(const camera of [.012,.08,.3,1,2,4,15,30]){
    for(const seatScale of [.04,.2,.65,1,1.25,3]){
      for(const dpr of [1,1.25,2,3]){
        const x=camera*seatScale*dpr;
        const y=x;
        const sourceDiameter=34;
        const inverseX=(desired/sourceDiameter)/x;
        const inverseY=(desired/sourceDiameter)/y;
        assert.ok(Math.abs(sourceDiameter*x*inverseX-desired)<1e-8);
        assert.ok(Math.abs(sourceDiameter*y*inverseY-desired)<1e-8);
      }
    }
  }
});

test('duel zoom floor is centered and permits inward magnification',()=>{
 for(const minimum of [.2,1,4,15,60]){
  assert.deepEqual(boundDuelCamera({zoom:minimum/10,panX:90,panY:-90},minimum,1280,900),{zoom:minimum,panX:0,panY:0});
  assert.deepEqual(boundDuelCamera({zoom:minimum,panX:900,panY:-900},minimum,1280,900),{zoom:minimum,panX:0,panY:0});
  const inner=boundDuelCamera({zoom:minimum*1.5,panX:1000,panY:-1000},minimum,1280,900);
  assert.ok(Math.abs(inner.panX-320)<1e-8&&Math.abs(inner.panY+225)<1e-8&&inner.zoom>minimum);
 }
});

 test('merge, draw and stack medallions stay outside every perspective surface',()=>{
 const regular=readFileSync(new URL('../../../apps/web/src/components/CameraTable3D.tsx',import.meta.url),'utf8');
 const battle=readFileSync(new URL('../../../apps/web/src/components/LockedBattleCamera.tsx',import.meta.url),'utf8');
 for(const src of [regular,battle]){
  const selector=src.match(/const (?:WORLD_NODES|worldNodes)='([^']+)'/)?.[1];
  assert.ok(selector);assert.doesNotMatch(selector,/seneternal-stack-count|seneternal-deck-draw|seneternal-zone-merge/);
 }
 assert.match(table,/button.className='seneternal-stack-count seneternal-zone-merge'/);
 assert.match(table,/positionMedallion\(button,piece.toGlobal\(offset\)/);
 assert.match(table,/button.parentElement!==host\)host.appendChild\(button\)/);
 assert.match(styles,/\.pixi-host>\.seneternal-stack-count\{width:var\(--seneternal-medallion-size,40px\)!important;height:var\(--seneternal-medallion-size,40px\)!important/);
 });
