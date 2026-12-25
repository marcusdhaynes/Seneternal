import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyCommand,createGame,projectForActor,tcgMatCells} from '../src/index.ts';

test('new TCG pickup tables start with zero cards, while test fixtures remain available',()=>{
  const live=createGame('tcg','pickup-room',false);
  assert.deepEqual(live.objects,[]);
  assert.ok(createGame('tcg').objects.length>0);
});

test('multiplayer deck upload inserts only the owners cards at their saved seat',()=>{
  let state=createGame('tcg','pickup-room',false);
  state={...state,players:[
    {id:'player_a',seat:2,name:'A',online:true},
    {id:'player_b',seat:5,name:'B',online:true}
  ]};
  const cell=tcgMatCells(2).find(c=>c.column===2&&c.row===1);
  const raw=Array.from({length:12},(_,i)=>({
    id:'a-'+i,kind:'card',name:'Private '+i,x:cell.x,y:cell.y,matSeat:2,
    faceUrl:'https://example.org/cards/'+i+'.png',faceUp:false,
    zone:'DECK',color:'#aabbee',rotation:0,order:i
  }));
  const command={id:'upload-1',actor:'player_a',type:'ADD_MANY',payload:{objects:raw}};
  state=applyCommand(state,command);
  assert.equal(state.objects.length,12);
  assert.ok(state.objects.every(o=>o.owner==='player_a'&&o.matSeat===2));
  assert.equal(projectForActor(state,'player_b').objects[0].name,'Face-down card');
  assert.equal(projectForActor(state,'player_b').objects[0].faceUrl,undefined);
  assert.equal(projectForActor(state,'player_a').objects[0].name,'Face-down card');
  assert.throws(()=>applyCommand(state,{...command,id:'upload-2'}),/Duplicate deck card ID/);
  assert.throws(()=>applyCommand(state,{...command,id:'upload-3',actor:'player_b'}),/Invalid deck card or seat/);
});

test('opponent receives every hidden back, public hand rearrangement, no front fields or log names',()=>{
  let state={...createGame('tcg','hands',false),players:[
    {id:'player_a',seat:0,name:'A',online:true},{id:'player_b',seat:1,name:'B',online:true}
  ]};
  const hand=tcgMatCells(0).find(c=>c.row===3&&c.column===1);
  const cards=Array.from({length:5},(_,i)=>({
    id:'opaque-'+i,kind:'card',name:'SECRET_FACE_'+i,description:'SECRET_RULE_'+i,
    x:hand.x,y:hand.y,matSeat:0,faceUrl:'https://example.org/SECRET_FRONT_'+i,
    frameUrls:['https://example.org/SECRET_FRAME_'+i],backUrl:'https://example.org/card-back.png',
    faceUp:true,zone:'HAND',color:'#f12345',rotation:0,order:i,counters:9
  }));
  const action=(type,payload,actor='player_a')=>state=applyCommand(state,{id:type+state.seq,actor,type,payload});
  action('ADD_MANY',{objects:cards});
  const own=projectForActor(state,'player_a'),other=projectForActor(state,'player_b');
  assert.equal(own.objects[0].name,'SECRET_FACE_0');
  assert.equal(other.objects.length,5);
  assert.equal(new Set(other.objects.map(o=>o.x+','+o.y)).size,5,'all five backs occupy distinct visual positions');
  assert.ok(!JSON.stringify(other).includes('SECRET_'),'private card metadata cannot appear anywhere in projected state');
  assert.ok(other.objects.every(o=>!o.faceUp&&o.backUrl===cards[0].backUrl&&!o.description&&!o.frameUrls&&!o.counters));
  const target=other.objects[0];
  assert.throws(()=>action('SET_HAND_LAYOUT',{items:[{id:target.id,anchor:.9}]},'player_b'),/Invalid private hand placement/);
  action('SET_HAND_LAYOUT',{items:[{id:target.id,anchor:1}]});
  assert.notDeepEqual(projectForActor(state,'player_b').objects.find(o=>o.id===target.id),target);
  action('ROTATE',{id:target.id,degrees:45});
  assert.ok(!JSON.stringify(projectForActor(state,'player_b')).includes('SECRET_'));
  action('SET_DRAWER_STATE',{left:true,right:false});
  assert.deepEqual(projectForActor(state,'player_b').drawerClosed.player_a,{left:true,right:false});
  assert.throws(()=>action('SET_DRAWER_STATE',{left:'true',right:false}),/Invalid drawer state/);
  const play=tcgMatCells(0).find(c=>c.row===2&&c.column===1);
  action('MOVE',{id:target.id,x:play.x,y:play.y,snapMergedSeat:0,play00:true});
  assert.equal(projectForActor(state,'player_b').objects.find(o=>o.id===target.id).name,'SECRET_FACE_0');
  action('FLIP',{id:target.id});
  assert.ok(!JSON.stringify(projectForActor(state,'player_b')).includes('SECRET_'));
  action('SET_ZONE',{id:target.id,zone:'HAND',matSeat:0,play00:true});
  assert.ok(!JSON.stringify(projectForActor(state,'player_b')).includes('SECRET_'));
});
