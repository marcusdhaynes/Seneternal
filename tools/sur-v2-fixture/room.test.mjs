import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,ctx,next){return next(specifier==='@seneternal/core'?new URL('../../packages/core/src/index.ts',import.meta.url).href:specifier,ctx)}});
const {RoomConnection,DEFAULT_RELAY}=await import('../../apps/web/src/lib/network.ts');
const {createGame,applyCommand}=await import('../../packages/core/src/index.ts');
const settle=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
test('exact RoomConnection: two actors, wake/fast fallback, solo throttle, close cancels poll',async()=>{
 let time=50000,id=0;const timers=new Map(),sockets=[],requests=[],states=new Map();
 const old={window:globalThis.window,fetch:globalThis.fetch,WebSocket:globalThis.WebSocket,now:Date.now};
 const schedule=(fn,delay,repeat=false)=>{timers.set(++id,{fn,at:time+delay,delay,repeat});return id;};
 globalThis.window={setTimeout:schedule,clearTimeout:n=>timers.delete(n),setInterval:(fn,delay)=>schedule(fn,delay,true),clearInterval:n=>timers.delete(n),dispatchEvent:()=>{}};
 Date.now=()=>time;
 class Socket {static OPEN=1;readyState=1;constructor(){sockets.push(this);}send(){}close(){this.onclose?.();}emit(event,payload){this.onmessage?.({data:JSON.stringify({topic:'realtime:synthetic',event,payload,ref:'1'})});}}
 globalThis.WebSocket=Socket;
 const advance=async dt=>{const end=time+dt;while(true){let item=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!item||item[1].at>end)break;const [n,t]=item;time=t.at;if(t.repeat)t.at+=t.delay;else timers.delete(n);t.fn();await settle();}time=end;await settle();};
 let authoritative=createGame('sandbox','synthetic',false),revision=0;const accepted=new Set();let stalled=false,aborted=false;
 const notify=()=>{for(const s of sockets)s.emit('broadcast',{event:'wake'});};
 globalThis.fetch=async(url,opts)=>{
  const path=new URL(url).pathname.split('/').at(-1),b=JSON.parse(opts.body);
  requests.push({actor:b.actor,path,at:time,heartbeat:b.heartbeat});
  if(path==='join'){if(!authoritative.players.some(p=>p.id===b.actor)){authoritative.players.push({id:b.actor,seat:b.seat,online:true,name:b.name});revision++;}notify();}
  if(path==='command'){authoritative=applyCommand(authoritative,b.command);accepted.add(b.command.id);revision++;notify();}
  if(path==='sync'&&stalled){return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>{aborted=true;reject(new Error('aborted'));},{once:true}));}
  const full=path!=='sync'||revision!==b.since||b.heartbeat;
  return {ok:true,json:async()=>({type:path==='join'?'joined':'snapshot',room:'synthetic',seat:b.seat,revision,accepted:[...accepted],...(full?{state:structuredClone(authoritative)}:{}),motions:[],wakeTopic:'synthetic',wakeKey:'synthetic-no-credential'})};
 };
 const make=(actor,seat)=>new RoomConnection(DEFAULT_RELAY,'synthetic','sandbox',actor,seat,actor,'0'.repeat(64),{onState:s=>states.set(actor,s),onStatus(){},onError(){},onEvent(){},onPlayers(){}},true);
 const count=a=>requests.filter(r=>r.actor===a&&r.path==='sync').length;
 try{
  const a=make('actor-a',0);await settle();sockets[0].emit('phx_reply',{status:'ok'});
  await advance(750);const solo=count('actor-a');await advance(1999);assert.equal(count('actor-a'),solo);await advance(1);assert.equal(count('actor-a'),solo+1);
  const b=make('actor-b',1);await settle();sockets[1].emit('phx_reply',{status:'ok'});await advance(0);
  assert.equal(states.get('actor-a').players.length,2);assert.equal(states.get('actor-b').players.length,2);
  const c=count('actor-a');await advance(249);assert.equal(count('actor-a'),c);await advance(1);assert.equal(count('actor-a'),c+1);
  const before=states.get('actor-a').seq;
  a.send({id:'move-1',actor:'actor-a',type:'NEXT_TURN',payload:{},at:time});await settle();await advance(0);
  assert.equal(states.get('actor-b').seq,before+1);assert.equal(states.get('actor-b').seq,states.get('actor-a').seq);
  sockets[0].close();await advance(0);const d=count('actor-a');await advance(124);assert.equal(count('actor-a'),d);await advance(1);assert.equal(count('actor-a'),d+1);
  stalled=true;await advance(125);const e=count('actor-a');a.close();await settle();assert.equal(aborted,true);await advance(6000);assert.equal(count('actor-a'),e);b.close();
 }finally{Object.assign(globalThis,{window:old.window,fetch:old.fetch,WebSocket:old.WebSocket});Date.now=old.now;}
});
