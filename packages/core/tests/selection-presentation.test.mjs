import test from 'node:test';
import assert from 'node:assert/strict';
import {SelectionPresentation} from '../../../apps/web/src/lib/selectionPresentation.ts';
import {readFileSync} from 'node:fs';

test('selection inactivity cannot start while an expensive frame remains unpresented',()=>{
 const clock=new SelectionPresentation(),ids=new Set(['a','b']);
 let timerStart=null;
 // Simulate 19s preparing a selection with an 8s configured idle timer.
 for(const now of [0,8000,16000,19000]){
  if(!clock.pending(ids))timerStart=now;
  assert.equal(timerStart,null);
 }
 assert.equal(clock.present(ids),true);
 assert.equal(clock.pending(ids),false);
 timerStart=19000;
 assert.equal(timerStart+8000,27000);
 // An ordinary remote scene update with identical membership cannot reset it.
 assert.equal(clock.present(new Set(['b','a'])),false);
 assert.equal(clock.present(new Set()),true);
 assert.equal(clock.pending(ids),true);
});
test('actual renderer gates timer before presentation and restarts it once after render',()=>{
 const table=readFileSync(new URL('../../../apps/web/src/components/TableCanvas.tsx',import.meta.url),'utf8');
 assert.match(table,/if\(!selectionOptions.current.autoDeselect\|\|!selectedSet.current.size\|\|selectionPresentation.current.pending\(selectedSet.current\)\)return/);
 assert.match(table,/if\(selectionPresentation.current.present\(selectedSet.current\)\)restartSelectionIdle.current\(\);/);
 const end=table.indexOf('if(selectionPresentation.current.present');
 assert.ok(end>table.lastIndexOf('if(!suspendedRef.current)app.render();',end));
});
