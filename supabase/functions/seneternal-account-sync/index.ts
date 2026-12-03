import postgres from 'npm:postgres@3.4.7';
const db=postgres(Deno.env.get('SUPABASE_DB_URL')!,{prepare:false,max:3,idle_timeout:10,connect_timeout:10});
const relay='wss://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer';
const origins=new Set(['https://seneternal.com','https://www.seneternal.com','https://marcusdhaynes.github.io','http://localhost:5173','http://127.0.0.1:5173','tauri://localhost','http://tauri.localhost','https://tauri.localhost','capacitor://localhost','http://localhost','https://localhost']);
const validKey=(key:unknown):key is string=>typeof key==='string'&&key.length<=240&&/^(resume|(?:game|deck|pack|pref|room)\/[A-Za-z0-9_.%~!()*'@-]+)$/.test(key);
const prefSafe=(key:string)=>/^(seneternal\.(?:book\.|table\.|table-control-prefs\.|texture\.|floor\.|mat\.|playmat\.|coin\.|dice\.|merge-|selection\.|card\.|cards\.|hand\.|show-opponent-|opponent-relations\.|box\.|radial\.|deck-active\.|lorcana\.|tcg\.(?:images|compact|preferred)\.|chat-position\.|name$))/.test(key);
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
class Invalid extends Error{}
function reject(message:string):never{throw new Invalid(message)}
function validPayload(key:string,value:unknown){
 if(value===null)return;
 if(key.startsWith('pref/')){if(!prefSafe(decodeURIComponent(key.slice(5)))||typeof value!=='string')reject('Invalid preference');return;}
 if(!value||typeof value!=='object'||Array.isArray(value))reject('Invalid saved data');
 const p=value as Record<string,unknown>;
 if(key==='resume'){if(!['game','room'].includes(String(p.kind))||typeof p.id!=='string'||!validKey(p.kind+'/'+p.id))reject('Invalid resume pointer');return;}
 if(key.startsWith('room/')){
  if(typeof p.room!=='string'||!/^[a-zA-Z0-9_-]{3,48}$/.test(p.room)||typeof p.endpoint!=='string'||key!=='room/'+encodeURIComponent(p.endpoint+'|'+p.room))reject('Invalid room');
  const url=new URL(p.endpoint);if(url.protocol!=='wss:'||url.username||url.password||url.search||url.hash)reject('Invalid relay');
  if(p.token!==undefined&&(p.endpoint!==relay||typeof p.actor!=='string'||!/^[a-zA-Z0-9_-]{6,80}$/.test(p.actor)||typeof p.token!=='string'||!/^[a-f0-9]{64}$/i.test(p.token)))reject('Invalid room membership');
  return;
 }
 if(typeof p.id!=='string'||encodeURIComponent(p.id)!==key.slice(key.indexOf('/')+1))reject('Record ID mismatch');
 if(key.startsWith('game/')){
  const g=p.game as Record<string,unknown>|undefined,i=p.initial as Record<string,unknown>|undefined;
  if(g?.version!==1||i?.version!==1||!Array.isArray(g.objects)||!Array.isArray(g.players)||!Array.isArray(i.objects)||!Array.isArray(p.history)||!Number.isFinite(g.seq))reject('Invalid full game save');
 }
 if(key.startsWith('deck/')&&!Array.isArray(p.entries))reject('Invalid deck');
}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':origins.has(origin)?origin:'null','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!origins.has(origin))return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'POST required'},405);
 try{
  const authorization=req.headers.get('authorization');
  if(!authorization?.startsWith('Bearer '))return reply({error:'Sign in required'},401);
  const auth=await fetch(Deno.env.get('SUPABASE_URL')+'/auth/v1/user',{headers:{Authorization:authorization,apikey:Deno.env.get('SUPABASE_ANON_KEY')!},signal:AbortSignal.timeout(10000)});
  if(!auth.ok)return reply({error:'Verified account required'},401);
  const user=await auth.json(),uid=user.id;
  if(typeof uid!=='string'||!/^[0-9a-f-]{36}$/i.test(uid)||user.is_anonymous===true)return reply({error:'Verified account required'},401);
  const reader=req.body?.getReader();if(!reader)return reply({error:'Body required'},400);
  const decoder=new TextDecoder();let raw='',size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>30_000_000){await reader.cancel();return reply({error:'Save exceeds 30 MB'},413);}raw+=decoder.decode(value,{stream:true});}
  const body=JSON.parse(raw+decoder.decode());
  if(body.action==='manifest')return reply(await db.begin(async tx=>{
   await tx`set local role app_seneternal_executor`;
   await tx`select set_config('seneternal.account_uid',${uid},true)`;
   const rows=await tx`select record_key as key,revision::text,updated_at as "updatedAt",payload='null'::jsonb as deleted from app_seneternal.account_sync_records where owner_uid=${uid} order by updated_at desc`;
   return {records:rows};
  }));
  const key=body.key;if(!validKey(key))return reply({error:'Invalid record key'},400);
  if(body.action==='read')return reply(await db.begin(async tx=>{
   await tx`set local role app_seneternal_executor`;
   await tx`select set_config('seneternal.account_uid',${uid},true)`;
   const rows=await tx`select record_key as key,payload as value,revision::text,updated_at as "updatedAt" from app_seneternal.account_sync_records where owner_uid=${uid} and record_key=${key}`;
   return {record:rows[0]??null};
  }));
  if(body.action!=='write'||typeof body.revision!=='string'||!/^(0|[1-9][0-9]{0,17})$/.test(body.revision)||!Object.hasOwn(body,'value'))return reply({error:'Invalid save command'},400);
  const value=body.value;validPayload(key,value);
  // Only a verified holder of an existing managed-room identity can attach
  // its resume credential to an account. No foreign room state is returned.
  if(key.startsWith('room/')&&value?.token){
   const rows=await db`select data->'identities'->>${value.actor} as signature from app_seneternal.multiplayer_rooms where room_id=${value.room}`;
   if(!rows.length||rows[0].signature!==await hash(value.token))return reply({error:'Room membership could not be verified'},403);
  }
  const result=await db.begin(async tx=>{
   await tx`set local role app_seneternal_executor`;
   await tx`select set_config('seneternal.account_uid',${uid},true)`;
   // Compare and swap: an older device may never silently overwrite newer data.
   const rows=body.revision==='0'
    ?await tx`insert into app_seneternal.account_sync_records(owner_uid,record_key,payload) values(${uid},${key},${tx.json(value)}) on conflict(owner_uid,record_key) do nothing returning revision::text,updated_at as "updatedAt"`
    :await tx`update app_seneternal.account_sync_records set payload=${tx.json(value)},revision=revision+1,updated_at=now() where owner_uid=${uid} and record_key=${key} and revision=${body.revision}::bigint returning revision::text,updated_at as "updatedAt"`;
   return rows.length?{ok:true,...rows[0]}:{conflict:true};
  });
  return reply(result);
 }catch(e){if(e instanceof Invalid||e instanceof SyntaxError||e instanceof URIError)return reply({error:e.message},400);console.error('Account sync request failed',e instanceof Error?e.name:'unknown');return reply({error:'Account sync temporarily unavailable'},503);}
});