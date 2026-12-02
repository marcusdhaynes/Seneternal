import test from 'node:test';import assert from 'node:assert/strict';
import {defaultRelay,isLegacyRelay,DEFAULT_RELAY,RoomConnection} from '../../../apps/web/src/lib/network.ts';
for(const endpoint of ['wss://seneternal-multiplayer.onrender.com','https://seneternal-multiplayer.onrender.com/','wss://seneternal-multiplayer.onrender.com/','',null,undefined])test('replace stale relay '+endpoint,()=>assert.equal(defaultRelay(endpoint),DEFAULT_RELAY));
test('legacy relay identification is exact',()=>{assert.equal(isLegacyRelay('https://seneternal-multiplayer.onrender.com.evil.test'),false);assert.equal(isLegacyRelay('https://seneternal-multiplayer.onrender.com/'),true)});
test('managed client uses HTTPS without constructing a WebSocket and sends the full function path',async()=>{
 const originalFetch=globalThis.fetch,originalWindow=globalThis.window,originalWebSocket=globalThis.WebSocket;
 let connection,received;const requests=[];
 try{
  globalThis.window={setTimeout,clearTimeout};
  globalThis.WebSocket=class{constructor(){throw Error('WebSockets must not be used')}};
  globalThis.fetch=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return new Response(JSON.stringify({type:'joined',room:'table-1234567890abcdef',seat:0,state:{seq:0,players:[],objects:[]},revision:1}),{status:200})};
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('join not confirmed')),1000);connection=new RoomConnection(DEFAULT_RELAY,'table-1234567890abcdef','sandbox','player_a',0,'A','a'.repeat(64),{onJoined:()=>{},onState:s=>{received=s;clearTimeout(timer);resolve()},onStatus:()=>{},onPlayers:()=>{},onError:reject,onEvent:()=>{}},true)});
  assert.equal(requests[0].url,'https://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer/join');
  assert.equal(requests[0].body.create,true);assert.equal(received.seq,0);
 }finally{connection?.close();globalThis.fetch=originalFetch;globalThis.window=originalWindow;globalThis.WebSocket=originalWebSocket;}
});
