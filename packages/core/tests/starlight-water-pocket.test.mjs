import test from 'node:test';
import assert from 'node:assert/strict';
import {costWaterPocket,STARLIGHT_TEMPLATES,starlightFrame,costBadgeFrame} from '../../../apps/web/src/lib/starlightTemplates.ts';
for(const kind of ['character','action','song','item','location','other'])for(const aspect of [5/7,7/5,.69,0]){
 test('round water buffer follows '+kind+' aspect '+aspect,()=>{
  const p=costWaterPocket(kind,aspect),ratio=aspect|| (kind==='location'?7/5:5/7),f=starlightFrame(100,140,ratio);
  const rotate=kind==='location'&&aspect>0&&aspect<1;
  const local=rotate?{left:0,top:0,width:f.height,height:f.width}:f;
  const b=costBadgeFrame(local,STARLIGHT_TEMPLATES[kind].cost);
  const x=rotate?f.left+f.width-(b.top+b.size/2):b.left+b.size/2;
  const y=rotate?f.top+b.left+b.size/2:b.top+b.size/2;
  assert.ok(Math.abs(p.x-x)<1e-8);
  assert.ok(Math.abs(p.y*1.4-y)<1e-8);
  assert.ok(Math.abs(p.inner-b.size/2-2.5)<1e-8);
  assert.ok(Math.abs(p.outer-p.inner-4)<1e-8);
 });
}
