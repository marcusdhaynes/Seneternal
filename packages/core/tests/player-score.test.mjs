import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCommand,validateCommand,replay,projectForActor,TCG_MAT_HEIGHT,TCG_MAT_WIDTH,clampOverheadScorePosition,tcgMatWorld,tcgMatLocal} from '../src/index.ts';
const command=(id,actor,payload)=>({id,actor,type:'PLAYER_SCORE',payload});
test('score changes, unit, placement and replay are shared by seat',()=>{
 const initial={...createGame('tcg','scores',false),players:[{id:'a',seat:0,name:'A',online:true},{id:'b',seat:11,name:'B',online:true}]};
 const events=[command('unit','a',{seat:0,action:'unit',unit:7}),command('up','a',{seat:0,action:'adjust',direction:1}),command('up2','a',{seat:0,action:'adjust',direction:1}),command('down','a',{seat:0,action:'adjust',direction:-1}),command('move','a',{seat:0,action:'move',x:0,y:-TCG_MAT_HEIGHT/2-38}),command('other','b',{seat:11,action:'adjust',direction:-1})];
 const result=events.reduce(applyCommand,initial);
 assert.deepEqual(result.playerScores[0],{value:7,unit:7,x:0,y:-TCG_MAT_HEIGHT/2-38});
 assert.deepEqual(result.playerScores[11],{value:-1,unit:1});
 assert.deepEqual(replay(initial,events),result);
 assert.deepEqual(projectForActor(result,'b').playerScores,result.playerScores);
 assert.ok(validateCommand(result,command('wrong','b',{seat:0,action:'adjust',direction:1})));
 assert.ok(validateCommand(result,command('badunit','a',{seat:0,action:'unit',unit:-1})));
 assert.ok(validateCommand(result,command('badmove','a',{seat:0,action:'move',x:99999,y:0})));
 assert.ok(validateCommand(result,command('badseat','a',{seat:12,action:'adjust',direction:1})));
 assert.equal(initial.playerScores,undefined);
});

test('reset clears score and increment, preserves placement and uses one for blank increments',()=>{
 const initial={...createGame('tcg','reset-score',false),players:[{id:'a',seat:0,name:'A',online:true},{id:'b',seat:1,name:'B',online:true}]};
 const events=[command('unit','a',{seat:0,action:'unit',unit:2000}),command('up','a',{seat:0,action:'adjust',direction:1}),command('move','a',{seat:0,action:'move',x:20,y:0}),command('reset','a',{seat:0,action:'reset'})];
 const result=events.reduce(applyCommand,initial);
 assert.deepEqual(result.playerScores[0],{value:0,unit:0,x:20,y:0});
 assert.deepEqual(replay(initial,events),result);
 assert.ok(validateCommand(result,command('unauthorized','b',{seat:0,action:'reset'})));
 assert.equal(validateCommand(result,command('blank','a',{seat:0,action:'unit',unit:0})),null);
 const next=applyCommand(result,command('plus','a',{seat:0,action:'adjust',direction:1}));
 assert.equal(next.playerScores[0].value,1);assert.equal(next.playerScores[0].unit,0);
});

test('counter can move outside its own mat, then return to its original top-center anchor',()=>{
 const initial={...createGame('tcg','free-score',false),players:[{id:'a',seat:0,name:'A',online:true}]};
 const outside=command('free','a',{seat:0,action:'move',x:500,y:0});
 assert.equal(validateCommand(initial,outside),null);
 const moved=applyCommand(initial,outside);
 assert.equal(moved.playerScores[0].x,500);
 const home=command('home','a',{seat:0,action:'move',x:0,y:-TCG_MAT_HEIGHT/2-23});
 assert.deepEqual(applyCommand(moved,home).playerScores[0],{value:0,unit:1,x:0,y:-TCG_MAT_HEIGHT/2-23});
 assert.ok(validateCommand(initial,command('outside','a',{seat:0,action:'move',x:99999,y:0})));
});

test('independent score positions per view preserve score, replay and remote projection',()=>{
 const initial={...createGame('tcg','score-views',false),players:[{id:'a',seat:0,name:'A',online:true},{id:'b',seat:6,name:'B',online:true}]};
 const events=[command('battle','a',{seat:0,action:'move',view:'battle',x:100,y:0}),command('top','a',{seat:0,action:'move',view:'overhead',x:-90,y:-30}),command('increase','a',{seat:0,action:'adjust',direction:1})];
 let result=initial;
 for(const event of events){assert.equal(validateCommand(result,event),null);result=applyCommand(result,event);}
 assert.deepEqual(result.playerScores[0],{value:1,unit:1,x:100,y:0,overheadX:-90,overheadY:-30});
 assert.deepEqual(replay(initial,events),result);
 assert.deepEqual(projectForActor(result,'b').playerScores,result.playerScores);
 const saved=JSON.parse(JSON.stringify(result));
 assert.deepEqual(saved.playerScores,result.playerScores);
 assert.ok(validateCommand(saved,command('wrong','b',{seat:0,action:'move',view:'overhead',x:0,y:0})));
 assert.ok(validateCommand(saved,command('bad','a',{seat:0,action:'move',view:'overhead',x:500,y:0})));
 assert.ok(validateCommand(saved,command('badview','a',{seat:0,action:'move',view:'other',x:0,y:0})));
 const home=command('home','a',{seat:0,action:'move',view:'overhead',x:0,y:-TCG_MAT_HEIGHT/2-23});
 assert.equal(validateCommand(saved,home),null);
 assert.deepEqual(applyCommand(saved,home).playerScores[0],{value:1,unit:1,x:100,y:0,overheadX:0,overheadY:-TCG_MAT_HEIGHT/2-23});
});

test('overhead counter footprint cannot overlap another seat mat',()=>{
 for(let seat=0;seat<12;seat++)for(const x of [-999,-100,0,100,999])for(const y of [-999,-50,0,50,999]){
  const center=clampOverheadScorePosition({x,y});
  for(const dx of [-71,71])for(const dy of [-40,40]){
   const w=tcgMatWorld(center.x+dx,center.y+dy,seat);
   for(let other=0;other<12;other++)if(seat!==other){
    const p=tcgMatLocal(w.x,w.y,other);
    assert.ok(Math.abs(p.x)>=TCG_MAT_WIDTH/2||Math.abs(p.y)>=TCG_MAT_HEIGHT/2);
   }
  }
 }
});
