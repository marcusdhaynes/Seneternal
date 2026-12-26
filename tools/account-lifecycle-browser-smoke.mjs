import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFile,rm} from 'node:fs/promises';
import {chromium} from 'playwright';
const port=5298,base='http://127.0.0.1:'+port,html='apps/web/lifecycle-smoke.html',tsx='apps/web/lifecycle-smoke.tsx';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',relay='wss://relay.example.test',room='table-test123';
let browser,vite;const invites=[];
try{
 await writeFile(html,'<!doctype html><div id="root"></div><script type="module" src="/lifecycle-smoke.tsx"></script>',{flag:'wx'});
 await writeFile(tsx,`import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import {SomnielAccount} from './src/components/SomnielAccount';import {forgetOwnSave,recordKey,roomKey} from './src/lib/accountCloud';
 const alice=localStorage.getItem('fixture-actor')==='11111111-1111-4111-8111-111111111111';const saved={id:'fixture-save',title:'Trading Card Games',updated:1,game:{objects:[]},history:[]};const savedRoom={room:'table-test123',endpoint:'wss://relay.example.test',seat:1,updated:1};
 window.proof={joins:[],confirmed:false,removed:[]};function App(){const [open,setOpen]=useState(alice),[games,setGames]=useState([saved]),[rooms,setRooms]=useState([savedRoom]);return <><button onClick={()=>setOpen(true)}>Open Account</button><SomnielAccount open={open} onClose={()=>setOpen(false)} onIdentity={()=>{}} onHosting={()=>{}} onCreateTable={()=>{}} room="table-test123" relay="wss://relay.example.test" connected={alice} onJoin={(room,relay,confirm)=>{window.proof.joins.push({room,relay});window.proof.confirm=()=>{window.proof.confirmed=true;confirm?.()}}} onShare={()=>{}} onSignedIn={()=>{}} onAccountSession={()=>{}} onBeforeSignOut={async()=>{}} games={games} rooms={rooms} cloudStatus="Saved To Account" cloudDetail="" onContinueGame={()=>{}} onContinueRoom={()=>{}} onRemoveGame={id=>{forgetOwnSave(recordKey('game',id));window.proof.removed.push(id);setGames(old=>old.filter(g=>g.id!==id));}} onRemoveRoom={(room,endpoint)=>{forgetOwnSave(roomKey({room,endpoint}));window.proof.removed.push(room);setRooms(old=>old.filter(r=>r.room!==room||r.endpoint!==endpoint));}} onSync={()=>{}} showGames={true}/></>;}createRoot(document.querySelector('#root')).render(<App/>);`,{flag:'wx'});
 vite=spawn(process.execPath,['../../node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
 for(let i=0;i<60;i++){try{if((await fetch(base+'/lifecycle-smoke.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({executablePath:process.env.SENETERNAL_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 async function player(actor){
  const context=await browser.newContext(),page=await context.newPage();
  await page.addInitScript(actor=>{localStorage.setItem('fixture-actor',actor);localStorage.setItem('seneternal.account-owner.v1',actor)},actor);
  await page.route('**/src/lib/seneternalAccount.mjs*',r=>r.fulfill({contentType:'application/javascript',body:`
  const actor=localStorage.getItem('fixture-actor');
  export const validRoom=v=>typeof v==='string'&&/^[a-z0-9_-]{3,48}$/.test(v);export const validRelay=v=>v==='wss://relay.example.test';
  export const validNickname=()=>true,checkNickname=async()=> 'available',readSomnielUsername=async()=> 'test_user';
  export const CALLBACK='',beginOAuth=async()=>{};
  export const restoreAccount=async()=>({id:actor,user_metadata:{display_name:actor==='11111111-1111-4111-8111-111111111111'?'Alice':'Bob'}});
  export function createAccount(){return{rpc:async(name,args={})=>{const r=await fetch('/__fixture_rpc',{method:'POST',body:JSON.stringify({actor,name,args})});if(!r.ok)throw Error('Fixture auth denied');return await r.json()}}}
  `}));
  await page.route('**/__fixture_rpc',async r=>{
   const call=r.request().postDataJSON();let result=null;
   if(call.actor!==actor)return r.fulfill({status:403,body:'denied'});
   switch(call.name){
    case 'seneternal_profile':result=[{username:'test_user',nickname:actor===A?'Alice':'Bob',display_name:actor===A?'Alice':'Bob',discoverable:true}];break;
    case 'seneternal_friends_list':result=[{id:'friend',user_id:actor===A?B:A,nickname:actor===A?'Bob':'Alice',username:'test_user',state:'accepted',incoming:false}];break;
    case 'seneternal_invite_list':result=invites.filter(i=>i.recipient===actor).map(({recipient,sender,...i})=>i);break;
    case 'seneternal_invite_send':assert.equal(actor,A);assert.deepEqual(call.args,{p_user:B,p_room:room,p_relay:relay});invites.push({id:'invite1',sender:A,recipient:B,nickname:'Alice',room,relay});break;
    case 'seneternal_invite_dismiss':{const i=invites.findIndex(i=>i.id===call.args.p_id&&(i.sender===actor||i.recipient===actor));assert.notEqual(i,-1);invites.splice(i,1);break;}
    default:throw Error('Unexpected fixture RPC '+call.name);
   }
   await r.fulfill({contentType:'application/json',body:JSON.stringify(result)});
  });
  await page.goto(base+'/lifecycle-smoke.html');return page;
 }
 const a=await player(A),b=await player(B);
 await a.getByRole('heading',{name:'Active Games'}).waitFor();
 a.once('dialog',d=>d.dismiss());await a.getByRole('button',{name:'Delete saved game Trading Card Games'}).click();assert.deepEqual(await a.evaluate(()=>window.proof.removed),[]);
 a.once('dialog',d=>d.accept());await a.getByRole('button',{name:'Delete saved game Trading Card Games'}).click();
 a.once('dialog',d=>d.accept());await a.getByRole('button',{name:'Leave and remove '+room}).click();
 assert.deepEqual(await a.evaluate(()=>window.proof.removed),['fixture-save',room]);
 await a.getByRole('button',{name:'Friends',exact:true}).click();
 await a.getByRole('button',{name:'Invite Bob'}).click();
 const notification=b.getByRole('button',{name:'Join game invitation from Alice'});
 await notification.waitFor({timeout:15000});
 assert.equal(await a.getByRole('button',{name:'Join game invitation from Alice'}).count(),0);
 assert.deepEqual(await b.evaluate(()=>window.proof.joins),[]);
 await notification.click();assert.deepEqual(await b.evaluate(()=>window.proof.joins),[{room,relay}]);
 assert.equal(invites.length,1,'No dismissal before confirmed relay join');
 await b.evaluate(()=>window.proof.confirm());await notification.waitFor({state:'hidden',timeout:15000});assert.equal(invites.length,0);
 await b.waitForTimeout(4000);assert.equal(await notification.count(),0);
 console.log('PASS real account panel: confirmed own-game deletion, own-room removal, recipient-only closed-panel invite, explicit join, dismissal only after confirmed join, no notification resurrection');
}finally{await browser?.close();vite?.kill();await Promise.allSettled([rm(html),rm(tsx)]);}
