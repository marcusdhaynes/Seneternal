// Actual checked-in local relay + exact RoomConnection (both clients synthetic); no production host.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import WebSocket from 'ws';
import {RoomConnection} from '../apps/web/src/lib/network.ts';
import {applyCommand} from '../packages/core/src/index.ts';
const original={fetch:globalThis.fetch,WebSocket:globalThis.WebSocket,window:globalThis.window};
const temp=await mkdtemp(join(tmpdir(),'seneternal-local-cadence-'));
const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(r=>listener.close(r));
const root='http://127.0.0.1:'+port,url='ws://127.0.0.1:'+port;let phase='boot',frames=[],sockets=[],clients=[],server;
const wait=async(fn,ms=10000)=>{const end=Date.now()+ms;do{try{const v=await fn();if(v)return v}catch{}await sleep(30)}while(Date.now()<end);throw Error('timeout')};
globalThis.window={setTimeout,clearTimeout,setInterval,clearInterval,dispatchEvent:()=>true};
globalThis.fetch=async(u,o)=>{assert.equal(new URL(u).origin,root,'Nonlocal request prohibited');return original.fetch(u,o)};
class TrackedWS extends WebSocket {
 constructor(address){assert.equal(address,url);super(address);sockets.push(this);this.on('message',raw=>frames.push({phase,direction:'receive',bytes:raw.length,type:JSON.parse(String(raw)).type}));this.on('ping',raw=>frames.push({phase,direction:'ping',bytes:raw.length,type:'ping'}));}
 send(raw,...rest){frames.push({phase,direction:'send',bytes:Buffer.byteLength(raw),type:JSON.parse(String(raw)).type});return super.send(raw,...rest)}
}
globalThis.WebSocket=TrackedWS;
function connect(id,create){
 const v={id:'local_'+id,seat:null,state:null,errors:[],status:[]};const token=(id==='a'?'a':'b').repeat(64);
 v.c=new RoomConnection(url,'local_cadence','sandbox',v.id,0,id,token,{
  onState:s=>v.state=s,onEvent:e=>{v.state=applyCommand(v.state,e)},onPlayers:p=>{if(v.state)v.state={...v.state,players:p}},onStatus:s=>v.status.push(s),onError:e=>v.errors.push(e),onJoined:seat=>v.seat=seat
 },create);clients.push(v);return v;
}
function report(name){const f=frames.filter(x=>x.phase===name);let v={phase:name,applicationSend:f.filter(x=>x.direction==='send').length,applicationReceive:f.filter(x=>x.direction==='receive').length,pings:f.filter(x=>x.direction==='ping').length,payloadBytes:f.reduce((n,x)=>n+x.bytes,0)};console.log('LOCAL_WS '+JSON.stringify(v));return v;}
try{
 server=spawn(process.execPath,['--import','tsx','apps/server/src/index.ts'],{env:{...process.env,PORT:String(port),SENETERNAL_DATA_DIR:temp,RIOT_API_KEY:''},stdio:'ignore'});
 await wait(async()=>(await original.fetch(root+'/health')).ok);
 phase='join';const a=connect('a',true);await wait(()=>a.state&&a.seat===0);const b=connect('b',false);await wait(()=>a.state?.players.length===2&&b.state?.players.length===2&&b.seat===1);
 phase='idle_two_online_6s';await sleep(6000);let idle=report(phase);assert.equal(idle.applicationSend,0);assert.equal(idle.applicationReceive,0);
 phase='moves';a.c.send({id:'local-move-a',actor:a.id,type:'NEXT_TURN',payload:{}});await wait(()=>a.state?.seq===1&&b.state?.seq===1);b.c.send({id:'local-move-b',actor:b.id,type:'NEXT_TURN',payload:{}});await wait(()=>a.state?.seq===2&&b.state?.seq===2);assert.equal(a.state.turnSeat,b.state.turnSeat);report(phase);
 phase='disconnect_rejoin';b.c.close();await wait(()=>a.state?.players.find(p=>p.id===b.id)?.online===false);a.c.send({id:'local-move-away',actor:a.id,type:'NEXT_TURN',payload:{}});await wait(()=>a.state?.seq===3);
 const revived=connect('b',false);await wait(()=>revived.state?.seq===3&&revived.seat===1);assert.equal(revived.state.turnSeat,a.state.turnSeat);
 const disk=await wait(async()=>{const v=JSON.parse(await readFile(join(temp,'local_cadence.json'),'utf8'));return v?.state?.seq===3?v:null;});assert.equal(disk.state.players.length,2);report(phase);
 phase='closed_2s';a.c.close();revived.c.close();await sleep(2000);const closed=report(phase);assert.equal(closed.applicationSend,0);
 console.log('PASS actual loopback WS relay exact client two seats, idle no application frames for 6s (30s server ping not reached), shared turns and persisted reconnect. Payload only; no internet data claims.');
}finally{
 for(let c of clients)c.c.close();for(let s of sockets)s.terminate();server?.kill('SIGTERM');await sleep(100);await rm(temp,{recursive:true,force:true});
 globalThis.fetch=original.fetch;globalThis.WebSocket=original.WebSocket;globalThis.window=original.window;
}
