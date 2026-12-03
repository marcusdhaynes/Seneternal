import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../../../apps/web/src/'+p,import.meta.url),'utf8');
test('exclusive card/radial selector belongs only to Controls & Player',()=>{
 const app=src('App.tsx');const general=app.slice(app.indexOf("{settingsPage==='general'&&<>"),app.indexOf("{settingsPage==='session'&&"));
 assert.match(general,/aria-label="Control Style"/);assert.match(general,/aria-checked=\{tableControlPrefs.controlMode===mode\}/);assert.equal((app.match(/aria-label="Control Style"/g)||[]).length,1);
 assert.match(app,/changeControlMode=.*setUserMenu\(false\);setChatOpen\(false\);setRosterOpen\(false\)/);
});
test('card tabs, reveal eye and movable HUD cannot render in radial mode; every radial variant is excluded in card mode',()=>{
 const app=src('App.tsx'),canvas=src('components/TableCanvas.tsx');
 assert.match(app,/controlMode==='card'&&<div className="seneternal-card-mode-hud"/);
 assert.match(app,/controlMode==='card'\?' seneternal-movable-chat'/);
 assert.match(canvas,/controlMode==='card'&&!readonly&&selected&&/);
 assert.match(canvas,/controlMode==='card'&&!remoteReveal&&onRevealCards&&<button/);
 assert.match(canvas,/wheelMode==='docked'&&tableControlPrefs.controlMode==='radial'/);
 assert.match(canvas,/controlMode==='radial'&&state.kind==='tcg'&&!readonly&&seat>=0/);
 assert.match(canvas,/controlMode!=='radial'\|\|wheelMode!=='hold'/);
 assert.match(canvas,/controlMode==='card'\)\{for\(const node of \[eyeHitTarget.current,castleHitTarget.current\]\)/);
});
test('no detached Play 00 action strip in either mode and tabs require a live selected card',()=>{
 const canvas=src('components/TableCanvas.tsx');
 assert.doesNotMatch(canvas,/seneternal-play00-actions|play00ToolbarRef/);
 assert.match(canvas,/key=\{item.id\} data-card-id=\{item.id\} ref=\{cardControlsNode\}/);
 assert.match(canvas,/className="seneternal-card-tabs" style=\{\{visibility:'hidden'/);
 assert.match(canvas,/controlMode!=='card'\|\|!activeId\|\|overlay.dataset.cardId!==activeId\|\|!activePiece\|\|activePiece.destroyed\|\|!activePiece.parent/);
 assert.match(canvas,/activePiece.toGlobal\(new Point\(0,0\)\)/);
});
