import test from 'node:test';
import assert from 'node:assert/strict';
import {STARLIGHT_TEMPLATES,starlightTemplate,starlightFrame} from '../../../apps/web/src/lib/starlightTemplates.ts';
test('select printed templates by card type including songs',()=>{
 for(const type of ['Character','Action','Item','Location','Action / Song']){
  const expected=type.includes('Song')?'song':type.toLowerCase();
  assert.equal(starlightTemplate({game:'lorcana',type,types:[type]}),expected);
 }
});
test('location has independent move, willpower and lore placement and right-side cost',()=>{
 const loc=STARLIGHT_TEMPLATES.location;
 assert.ok(loc.movement[0]<loc.name[0]);assert.ok(loc.cost[0]>70);assert.ok(loc.stats[0]>70);
 assert.equal(STARLIGHT_TEMPLATES.action.stats,undefined);
});
test('all template coordinates stay inside image bounds',()=>{
 for(const layout of Object.values(STARLIGHT_TEMPLATES))for(const [x,y,w,h] of Object.values(layout)){
  assert.ok(x>=0&&y>=0&&x+w<=100&&y+h<=100);
 }
});
test('registered frame matches object-fit contain for portrait and landscape images',()=>{
 const portrait=starlightFrame(300,420,5/7);
 for(const [key,value] of Object.entries({left:0,top:0,width:300,height:420}))assert.ok(Math.abs(portrait[key]-value)<1e-8);
 const landscape=starlightFrame(300,420,7/5);
 assert.equal(landscape.width,300);assert.ok(Math.abs(landscape.top-(420-300/(7/5))/2)<1e-8);
});
