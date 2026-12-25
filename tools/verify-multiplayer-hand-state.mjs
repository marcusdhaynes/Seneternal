// Deliberate post-deployment smoke against the app-scoped managed relay.
// Creates an isolated synthetic room, two test players, and no real accounts.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {tcgMatCells} from '../packages/core/src/index.ts';
const endpoint=process.env.SENETERNAL_HAND_RELAY;
if(!endpoint)throw Error('Set SENETERNAL_HAND_RELAY to the verified Seneternal Edge endpoint');
const room='table-'+randomBytes(8).toString('hex'),a={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')},b={actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')};
async function call(path,player,extra={},status=200){
 const response=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://seneternal.com'},body:JSON.stringify({room,kind:'tcg',seat:0,name:'Hand test',...player,...extra}),signal:AbortSignal.timeout(25000)});
 const data=await response.json();assert.equal(response.status,status,JSON.stringify(data).slice(0,250));return data;
}
const act=(type,payload,player=a,id=randomUUID(),status=200)=>call('command',player,{command:{id,type,payload,actor:player.actor}},status);
try{
 await call('join',a,{create:true});await call('join',b);
 const hand=tcgMatCells(0).find(c=>c.row===3&&c.column===1);
 const cards=Array.from({length:4},(_,i)=>({id:'test-card-'+i,kind:'card',name:'PRIVATE_FACE_'+i,description:'PRIVATE_RULE_'+i,x:hand.x,y:hand.y,matSeat:0,faceUrl:'https://example.org/PRIVATE_FRONT_'+i,frameUrls:['https://example.org/PRIVATE_FRAME_'+i],backUrl:'https://example.org/card-back.png',faceUp:true,zone:'HAND',rotation:0,color:'#f12345',order:i}));
 await act('ADD_MANY',{objects:cards});
 const own=await call('sync',a),opponent=await call('sync',b);
 const object=(state,id)=>state.objects.find(o=>o.id===id);
 assert.equal(object(own.state,cards[0].id).name,cards[0].name);
 assert.equal(new Set(opponent.state.objects.map(o=>o.x+','+o.y)).size,4);
 assert.ok(!JSON.stringify(opponent).includes('PRIVATE_'));
 const first=object(opponent.state,cards[0].id);
 await act('SET_HAND_LAYOUT',{items:[{id:first.id,anchor:1}]});
 assert.notDeepEqual(object((await call('sync',b)).state,first.id),first);
 await act('SET_HAND_LAYOUT',{items:[{id:first.id,anchor:0}]},b,randomUUID(),400);
 const motion={id:randomUUID(),seq:1,kind:'drag',items:[{id:first.id,x:1700,y:1900,faceUrl:'PRIVATE_ATTACK'}]};
 const before=(await call('sync',b)).revision;
 await call('motion',a,{motion});
 const drag=(await call('sync',b,{since:before})).motions.find(m=>m.actor===a.actor);
 assert.deepEqual(drag.items,[{id:first.id,x:1700,y:1900}]);
 await call('motion',b,{motion:{...motion,id:randomUUID()}});
 assert.ok(!(await call('sync',a)).motions.some(m=>m.items?.some(item=>item.id===first.id)));
 await call('motion',a,{motion:{id:motion.id,seq:2,kind:'stop'}});
 assert.equal((await call('sync',b)).motions.find(m=>m.actor===a.actor).kind,'stop');
 const drawerID=randomUUID(),d1=await act('SET_DRAWER_STATE',{left:true,right:false},a,drawerID);
 const d2=await act('SET_DRAWER_STATE',{left:true,right:false},a,drawerID);
 assert.equal(d2.state.seq,d1.state.seq);
 assert.deepEqual((await call('sync',b)).state.drawerClosed[a.actor],{left:true,right:false});
 await act('SET_DRAWER_STATE',{left:false,right:false});
 assert.deepEqual((await call('sync',b)).state.drawerClosed[a.actor],{left:false,right:false});
 const play=tcgMatCells(0).find(c=>c.row===2&&c.column===1);
 await act('MOVE',{id:first.id,x:play.x,y:play.y,snapMergedSeat:0,play00:true});
 assert.equal(object((await call('sync',b)).state,first.id).name,cards[0].name);
 await act('SET_ZONE',{id:first.id,zone:'HAND',matSeat:0,play00:true});
 assert.ok(!JSON.stringify(await call('sync',b)).includes('PRIVATE_'));
 const throwID=randomUUID(),throwPayload={seat:0,expiresAt:Date.now()+10000,throws:[{sides:6,rolls:[3],x:1300,y:1450,rotation:0}]};
 await act('THROW_TRAY',throwPayload,a,throwID);await act('THROW_TRAY',throwPayload,a,throwID);
 const thrown=(await call('sync',b)).state.objects.filter(o=>o.id===throwID+'-throw-0');
 assert.equal(thrown.length,1);assert.equal(thrown[0].throwTotal,3);
 await act('REROLL_DIE',{id:thrown[0].id,rolls:[5],x:1300,y:1450,rotation:0,expiresAt:Date.now()+10000});
 assert.equal(object((await call('sync',b)).state,thrown[0].id).throwTotal,5);
 const coinMotion=randomUUID(),coinPacket={id:coinMotion,seq:1,kind:'dice',dice:[{sides:2,frame:[0,1200,1400,45,0,0,0,1]}]};
 await call('motion',a,{motion:coinPacket});
 assert.equal((await call('sync',b)).motions.find(m=>m.actor===a.actor).id,coinMotion);
 const coinID=randomUUID();
 await Promise.all([
   act('TOKEN_PLACE',{value:10,sign:1,x:1300,y:1450,seat:0,coinText:'10',color:'#a12b34',motionId:coinMotion},a,coinID),
   call('motion',a,{motion:{...coinPacket,seq:2}})
 ]);
 let landed=await call('sync',b);
 assert.equal(object(landed.state,coinID+'-coin').throwMotionId,coinMotion);
 assert.equal(object(landed.state,coinID+'-coin').coinText,'10');
 assert.equal(object(landed.state,coinID+'-coin').color,'#a12b34');
 assert.ok(!landed.motions.some(m=>m.id===coinMotion));
 await call('motion',a,{motion:{...coinPacket,seq:2}});
 assert.ok(!(await call('sync',b)).motions.some(m=>m.id===coinMotion),'late coin frame must not resurrect a tossed token');
 const placedMotion=randomUUID(),placedPacket={id:placedMotion,seq:1,kind:'drag',items:[{id:coinID+'-coin',x:1500,y:1550}]};
 await call('motion',a,{motion:placedPacket});
 assert.equal((await call('sync',b)).motions.find(m=>m.actor===a.actor).id,placedMotion);
 await Promise.all([
   act('MOVE',{id:coinID+'-coin',x:1500,y:1550,motionId:placedMotion}),
   call('motion',a,{motion:{...placedPacket,seq:2}})
 ]);
 landed=await call('sync',b);
 assert.equal(object(landed.state,coinID+'-coin').throwMotionId,placedMotion);
 assert.ok(!landed.motions.some(m=>m.id===placedMotion));
 await call('motion',a,{motion:{...placedPacket,seq:2}});
 assert.ok(!(await call('sync',b)).motions.some(m=>m.id===placedMotion),'late placed-coin frame must not resurrect its trajectory');
 console.log('PASS: managed HTTPS two-player hidden hand fan, private-field filtering, arrangement ownership, live hand drag and stop, drawer close/open, deduplication, card play/return, throw and reroll');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}
