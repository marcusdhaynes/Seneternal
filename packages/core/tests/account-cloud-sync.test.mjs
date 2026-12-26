import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyCommand,tcgMatCells} from '../src/index.ts';
import {AccountCloud,cloudFingerprint,readCloudRecords,recordKey,roomKey,cloudResume,setCloudResume,reconcileRecord} from '../../../apps/web/src/lib/accountCloud.ts';
import {accountStorage} from '../../../apps/web/src/lib/accountStorage.ts';

function storage(){
 const data=new Map();
 return {get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),clear:()=>data.clear()};
}
const eventWindow=new EventTarget();Object.assign(eventWindow,{setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval});globalThis.window=eventWindow;globalThis.document=new EventTarget();
function install(store){Object.defineProperty(globalThis,'localStorage',{value:store,configurable:true});}
function server(){
 const data=new Map();
 return {data,account:{signedIn:true,authenticatedToken:async()=> 'verified-account',request:async(path,b,token)=>{
  assert.equal(path,'/functions/v1/seneternal-account-sync');assert.equal(token,'verified-account');
  if(b.action==='manifest')return {records:[...data.values()].map(({value,...meta})=>({...meta,deleted:value===null}))};
  if(b.action==='read')return {record:structuredClone(data.get(b.key)??null)};
  if(b.action==='write'){
   const old=data.get(b.key);if((old?.revision??'0')!==b.revision)return {conflict:true};
   const revision=String(Number(b.revision)+1);data.set(b.key,{key:b.key,value:structuredClone(b.value),revision,updatedAt:new Date().toISOString()});return {ok:true,revision};
  }
  throw Error('Unsupported test action');
 }}};
}
const saveKey='seneternal.last-play-session.v1';
const saved=(id,game,history=[])=>JSON.parse(JSON.stringify({id,title:'Lorcana',updated:Date.now(),game,initial:createGame('tcg','local',false),history,redoStack:[],receipt:[],seat:0}));
function engine(account,updates=[]){return new AccountCloud(account,{capture:readCloudRecords,onUpdate:(value,first,foreground,forks)=>updates.push({value,forks}),status:()=>{}});}
test('full game and resume pointer cross devices; concurrent game edits are never overwritten',async()=>{
 const a=storage(),b=storage(),service=server();
 install(a);
 const cell=tcgMatCells(0).find(c=>c.row===3&&c.column===1);
 let game=createGame('tcg','local',false);
 const card={id:'card-cross-device',kind:'card',name:'Lorcana Test',x:cell.x,y:cell.y,rotation:90,faceUp:false,color:'#8fbdc1',zone:'HAND',owner:'local',order:0,matSeat:0};
 const add={id:'move-1',actor:'local',type:'ADD',payload:{object:card}};
 game=applyCommand(game,add);
 const original=saved('same-game',game,[{...add,seq:game.seq,at:123}]);
 accountStorage.setItem(saveKey,JSON.stringify(original));
 accountStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify({controlMode:'card'}));
 accountStorage.setItem('seneternal.deck-workspace.v1',JSON.stringify([{id:'my-deck',name:'Lorcana Deck',entries:[]}]));
 setCloudResume({kind:'game',id:'same-game'});
 const engineA=engine(service.account);await engineA.flush();
 assert.deepEqual(service.data.get('game/same-game').value,original);
 install(b);const changes=[];const engineB=engine(service.account,changes);await engineB.flush();
 const pulled=readCloudRecords().get('game/same-game');
 assert.deepEqual(pulled,original);assert.deepEqual(cloudResume(),{kind:'game',id:'same-game'});
 assert.equal(readCloudRecords().get('deck/my-deck').name,'Lorcana Deck');
 assert.equal(accountStorage.getItem('seneternal.table-control-prefs.v1'),JSON.stringify({controlMode:'card'}));
 // Device A advances the original game while B makes an independent edit.
 install(a);const turn={id:'move-2',actor:'local',type:'FLIP',payload:{id:card.id}};
 const newer=saved('same-game',applyCommand(game,turn),[...original.history,{...turn,seq:2,at:456}]);
 accountStorage.setItem(saveKey,JSON.stringify(newer));await engineA.flush();
 install(b);const rotate={id:'move-3',actor:'local',type:'ROTATE',payload:{id:card.id,rotation:180}};
 const local=saved('same-game',applyCommand(game,rotate),[...original.history,{...rotate,seq:2,at:789}]);
 // Deliberately alter an authoritative state field to model a divergent move.
 local.game.objects[0].rotation=180;
 accountStorage.setItem(saveKey,JSON.stringify(local));
 await engineB.flush();
 const fork=[...service.data.values()].find(row=>row.key.startsWith('game/')&&row.key!=='game/same-game');
 assert.ok(fork,'Divergent local game must be recovered under its own ID');
 assert.equal(fork.value.game.objects[0].rotation,180);
 assert.deepEqual(service.data.get('game/same-game').value,newer);
 assert.ok(changes.some(c=>c.forks.has('game/same-game')));
 engineA.stop();engineB.stop();
});
test('canonical hash ignores timestamps, not game changes; stale revisions are detected',async()=>{
 assert.equal(await cloudFingerprint('game/x',{updated:1,game:{seq:1,a:2}}),await cloudFingerprint('game/x',{game:{a:2,seq:1},updated:9}));
 assert.notEqual(await cloudFingerprint('game/x',{game:{seq:1}}),await cloudFingerprint('game/x',{game:{seq:2}}));
 assert.equal(reconcileRecord('old','2',{revision:'1',hash:'old'}),'pull');
 assert.equal(reconcileRecord('local-edit','2',{revision:'1',hash:'old'}),'compare');
 assert.equal(reconcileRecord('local-edit','1',{revision:'1',hash:'old'}),'push');
 assert.equal(roomKey({room:'lorcana-room',endpoint:'wss://example.com'}),recordKey('room','wss://example.com|lorcana-room'));
});

test('confirmed game and room removal becomes an account tombstone without deleting other saves or other account records',async()=>{
 const {forgetOwnSave}=await import('../../../apps/web/src/lib/accountCloud.ts');
 const a=storage(),b=storage(),service=server();install(a);
 const one=saved('one',createGame('tcg','local',false)),two=saved('two',createGame('tcg','local',false));
 const room={room:'table-123',endpoint:'wss://relay.example.com',seat:5,updated:1};
 const other={room:'table-456',endpoint:'wss://relay.example.com',seat:2,updated:2};
 accountStorage.setItem('seneternal.recent.v1',JSON.stringify([one,two]));
 accountStorage.setItem(saveKey,JSON.stringify(one));
 accountStorage.setItem('seneternal.rewind-play-session.v1',JSON.stringify(one));
 accountStorage.setItem('seneternal.online-rooms.v1',JSON.stringify([room,other]));
 setCloudResume({kind:'game',id:'one'});
 const ea=engine(service.account);await ea.flush();
 install(b);const eb=engine(service.account);await eb.flush();
 install(a);
 forgetOwnSave(recordKey('game','one'));forgetOwnSave(roomKey(room));
 assert.equal(accountStorage.getItem(saveKey),null);
 assert.equal(accountStorage.getItem('seneternal.rewind-play-session.v1'),null);
 assert.equal(cloudResume(),null);
 assert.equal(readCloudRecords().get('game/one'),null);
 await ea.flush();
 assert.equal(service.data.get('game/one').value,null);assert.equal(service.data.get(roomKey(room)).value,null);
 assert.deepEqual(service.data.get('game/two').value,two);assert.deepEqual(service.data.get(roomKey(other)).value,other);
 install(b);await eb.flush();
 assert.equal(readCloudRecords().get('game/one'),null);assert.equal(readCloudRecords().get(roomKey(room)),null);
 assert.equal(cloudResume(),null);
 assert.deepEqual(readCloudRecords().get('game/two'),two);
 ea.stop();eb.stop();
});
