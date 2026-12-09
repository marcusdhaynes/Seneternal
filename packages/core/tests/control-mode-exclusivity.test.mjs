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
 assert.match(app,/controlMode==='card'\?' seneternal-movable-chat seneternal-unified-dock'/);
 assert.match(canvas,/controlMode==='card'&&!readonly&&selected&&/);
 assert.match(canvas,/cardTabsFor\(own\)\.filter\(\(\[,action\]\)=>action!=='reveal'\|\|!!onRevealCards\)/);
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

test('card mode uses one shared dock for account, focus, chat and persistent voice controls',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 assert.match(app,/controlMode==='radial'&&<div className="seneternal-multiplayer-dock"/);
 const dock=app.slice(app.indexOf('&&<section ref={chatPanel}'),app.indexOf("&&<button className=\"seneternal-chat-notice\""));
 for(const name of ['seneternal-unified-dock','seneternal-dock-account','seneternal-view-choice','seneternal-chat-toolstrip','<RoomVoice','seneternal-dock-content'])assert.ok(dock.includes(name),name+' belongs to the unified dock');
 assert.equal((app.match(/<RoomVoice /g)||[]).length,1);
 assert.equal((app.match(/className=\{\'seneternal-view-choice\'/g)||[]).length,1);
 assert.match(css,/\.seneternal-unified-dock\.seneternal-movable-chat\{\s*display:flex;flex-wrap:wrap/);
 assert.match(css,/\.seneternal-unified-dock \.seneternal-card-mode-hud\{\s*position:static;display:flex/);
 assert.match(app,/observer\.observe\(node\)/);
});

test('held hand supports both drag directions without per-move React renders or rounded release positions',()=>{
 const app=src('App.tsx'),canvas=src('components/TableCanvas.tsx'),css=src('styles.css');
 assert.match(canvas,/Math.max\(8000,selectionOptions.current.deselectMs\)/);
 assert.match(canvas,/cardDropDestination\(event.clientX,event.clientY,'table'\)/);
 assert.match(canvas,/cardDropDestination\(e.clientX,e.clientY,'hand'\)/);
 assert.match(canvas,/handGesture.current\?\.pointerId===event.pointerId/);
 assert.match(canvas,/claimCardPointer\(pointerId\)/);
 assert.match(canvas,/releaseCardPointer\(d.pointerId\)/);
 assert.match(canvas,/callbacks.current.onMoveToHand\(ids\)/);
 assert.match(app,/action:'send-to',destination:'HAND',matSeat:seat,ids/);
 assert.match(canvas,/heldGhostNode.current.style.transform='translate3d\(/);
 assert.match(canvas,/callbacks.current.onMove\(id,world.x,world.y\)/);
 assert.match(css,/will-change:transform;transition:none/);
});

test('dock places Settings after Chat and focus expands only on demand',()=>{
 const app=src('App.tsx'),css=src('styles.css');
 const strip=app.slice(app.indexOf('className="seneternal-card-mode-hud"'),app.indexOf("controlMode==='radial'&&<header>"));
 assert.ok(strip.indexOf('seneternal-dock-account')<strip.indexOf('seneternal-view-choice'));
 assert.ok(strip.indexOf('seneternal-view-choice')<strip.indexOf('seneternal-chat-toolstrip'));
 assert.ok(strip.indexOf('seneternal-chat-toolstrip')<strip.indexOf('seneternal-dock-settings'));
 assert.equal((strip.match(/className="seneternal-dock-settings"/g)||[]).length,1);
 assert.match(strip,/seneternal-dock-settings[^\n]*setSettingsPage\('general'\);setBook\('settings'\)/);
 assert.match(src('components/TableCanvas.tsx'),/if\(tableSettingsGears.has\(node\)\)\{node.visible=false;node.renderable=false;node.eventMode='none'/);
 assert.doesNotMatch(strip,/Add \/ Remove Players|Mute Audio|<RoomVoice/);
 assert.match(strip,/disabled=\{hidden\}/);
 assert.match(strip,/\(\['me','single','multiple'\] as const\)\.map\(kind=>/);
 assert.doesNotMatch(strip,/\.filter\(k=>k!==/);
 assert.match(strip,/setViewRequest\(\{kind,serial:Date.now\(\)\}\);setFocusExpanded\(false\)/);
 assert.match(css,/width:calc\(3 \* var\(--dock-segment\)\)/);
 assert.match(css,/transition:width \.24s/);
 assert.match(app,/aria-expanded=\{rosterOpen\} onClick=\{\(\)=>setRosterOpen\(v=>!v\)\}/);
 assert.match(app,/className="seneternal-dock-voice" hidden=/);
});
test('voice mute affects only the chosen peer and survives peer recreation',()=>{
 const voice=src('components/RoomVoice.tsx');
 assert.match(voice,/const peer=peers.current.get\(id\);if\(peer\)peer.audio.muted=latest.current.muted\|\|next.has\(id\)/);
 assert.match(voice,/audio.muted=latest.current.muted\|\|mutedPeers.current.has\(id\)/);
 assert.match(voice,/onClick=\{\(\)=>togglePeerMute\(id\)\}/);
 assert.match(voice,/className="seneternal-voice-player"/);
});

test('voice header counts the local participant and the microphone button controls joining and mute',()=>{
 const voice=src('components/RoomVoice.tsx'),css=src('styles.css');
 assert.match(voice,/\{enabled\?count\+1:0\} Connected/);
 assert.match(voice,/className="seneternal-voice-heading"/);
 assert.match(voice,/if\(active.current\)\{setMicMuted\(v=>!v\);return;\}/);
 assert.match(voice,/enabled&&!micMuted\?' mic-on':' mic-off'/);
 assert.doesNotMatch(voice,/aria-label="Enable Audio"/);
 assert.match(css,/\.seneternal-mic-toggle\.mic-on\{/);
 assert.match(css,/\.seneternal-mic-toggle\.mic-off\{/);
});
test('self monitoring uses local cloned tracks and releases them on disable and disconnect',()=>{
 const voice=src('components/RoomVoice.tsx');
 assert.match(voice,/clone=t.clone\(\);clone.enabled=true/);
 assert.match(voice,/audio.srcObject=local;audio.volume=.65/);
 assert.match(voice,/current.stream.getTracks\(\).forEach\(t=>t.stop\(\)\)/);
 assert.match(voice,/stopMonitor\(\);setMonitoring\(false\)/);
 assert.match(voice,/role="switch" aria-checked=\{monitoring\}/);
 assert.match(voice,/for\(const t of stream.current!.getAudioTracks\(\)\)pc.addTrack/);
});
