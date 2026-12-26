// Deliberate POST-deployment qualification only: actual managed relay, synthetic room/identities.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {tabletopDragPositions,tcgMatCells} from '../packages/core/src/index.ts';
const endpoint=process.env.SENETERNAL_CARRY_RELAY;
if(!endpoint)throw Error('Set SENETERNAL_CARRY_RELAY to the verified Seneternal Edge endpoint');
const room='table-'+randomBytes(8).toString('hex');
const mk=()=>({actor:'player_'+randomUUID(),token:randomBytes(32).toString('hex')});
const a=mk(),b=mk();
async function call(path,player,extra={},status=200){
 const response=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://seneternal.com'},body:JSON.stringify({room,kind:'tcg',seat:0,name:'Carry test',...player,...extra}),signal:AbortSignal.timeout(25000)});
 const data=await response.json();assert.equal(response.status,status,JSON.stringify(data).slice(0,250));return data;
}
const act=(type,payload,player=a,id=randomUUID(),status=200)=>call('command',player,{command:{id,type,payload,actor:player.actor}},status);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.01,JSON.stringify({actual:a,expected:b}));
try{
 const owner=await call('join',a,{create:true});await call('join',b);
 const seat=owner.seat??0,cell=tcgMatCells(seat).find(c=>c.row===1&&c.column===1),destination=tcgMatCells(seat).find(c=>c.row===2&&c.column===1);
 const card=(id,x,y,scale,order)=>({id,kind:'card',name:id,x,y,matSeat:seat,faceUp:true,zone:'TABLE',rotation:0,color:'#ab9876',order,scale});
 await act('ADD_MANY',{objects:[card('carry-base',cell.x,cell.y,1,1),card('carry-mini',cell.x+10,cell.y+10,.5,2)]});
 const motion={id:randomUUID(),seq:1,kind:'drag',items:[{id:'carry-base',x:destination.x,y:destination.y}]};
 await call('motion',a,{motion});
 const other=await call('sync',b),packet=other.motions.find(m=>m.id===motion.id);
 assert.deepEqual(packet.items,motion.items);
 const preview=tabletopDragPositions(other.state.objects,packet.items);
 const projected=preview.find(o=>o.id==='carry-mini');
 assert.ok(projected);near(projected.x,destination.x+10);near(projected.y,destination.y+10);
 await call('motion',a,{motion:{id:motion.id,seq:2,kind:'stop'}});
 await act('MOVE',{id:'carry-base',x:destination.x,y:destination.y,snapMergedSeat:seat,freePlacement:true});
 const finished=(await call('sync',b)).state;
 const base=finished.objects.find(o=>o.id==='carry-base'),mini=finished.objects.find(o=>o.id==='carry-mini');
 assert.equal(mini.carrierId,base.id);near(mini.x-base.x,10);near(mini.y-base.y,10);
 // Opponent cannot send its own root movement for another player's card.
 await call('motion',b,{motion:{...motion,id:randomUUID()}});
 assert.ok(!(await call('sync',a)).motions.some(m=>m.actor===b.actor&&m.items?.some(o=>o.id===base.id)));
 console.log('PASS managed relay two-player public root drag, derived mini-card preview, authoritative relative offset, foreign root rejection');
}finally{await Promise.allSettled([call('leave',a),call('leave',b)]);}
