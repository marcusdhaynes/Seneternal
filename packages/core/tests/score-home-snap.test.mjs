import test from 'node:test';
import assert from 'node:assert/strict';
import {isScoreHomeDrop} from '../../../apps/web/src/lib/scoreOrbDimensions.ts';
test('score docking captures nearby drops across zooms and releases outside the magnet',()=>{
 const home={x:0,y:-217};
 for(const scale of [.15,.4,.8,1,1.5,3]){
  const project=p=>({x:p.x*scale,y:p.y*scale*.75});
  assert.ok(isScoreHomeDrop(home,home,project));
  assert.ok(isScoreHomeDrop({x:30,y:-217},home,project));
  assert.ok(isScoreHomeDrop({x:0,y:-187},home,project));
  assert.equal(isScoreHomeDrop({x:150,y:-217},home,project,true),false);
  assert.equal(isScoreHomeDrop({x:0,y:-100},home,project,true),false);
 }
 const project=p=>({x:p.x*.5,y:p.y*.5});
 assert.ok(isScoreHomeDrop({x:76,y:-217},home,project));
 assert.equal(isScoreHomeDrop({x:100,y:-217},home,project),false);
 assert.ok(isScoreHomeDrop({x:100,y:-217},home,project,true));
 assert.equal(isScoreHomeDrop({x:76,y:-217},home,p=>({x:p.x*2,y:p.y*2})),false);
});
