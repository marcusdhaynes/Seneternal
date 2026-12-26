import postgres from 'npm:postgres@3.4.7';
import {applyCommand,createGame,projectForActor,sanitizeObject,normalizePlaymatAppearance,type SharedAppearance,type Command,type GameKind,type GameState,type Player,BOARD_W,validDiceFlight,recordRoomHistory,stepRoomHistory,roomHistorySummary,type RoomHistoryJournal} from './core.ts';
type Chat={id:string;actor:string;name:string;text:string;at:number};
type Reveal={id:string;from:string;to:string;name:string;cards:{id:string;name:string;faceUrl?:string;backUrl?:string;faceUp:boolean}[];at:number};
type Signal={id:string;from:string;to:string;description:{type:'offer'|'answer';sdp:string};at:number};
type Room={rejected?:{id:string;actor:string;error:string}[];journal?:RoomHistoryJournal;pause?:{actor:string;name:string;at:number}|null;reveals?:Reveal[];voice?:Record<string,number>;signals?:Signal[];state:GameState;owner:string;identities:Record<string,string>;presence:Record<string,number>;seen:string[];revision:number;wakeTopic?:string;chat?:Chat[];removed?:Player[]};
const social=(entry:Room,actor:string)=>({chat:entry.chat??[],participants:[...entry.state.players,...(entry.owner===actor?(entry.removed??[]).map(p=>({...p,online:false,removed:true})):[])].map(p=>({id:p.id,name:p.name,seat:p.seat,online:p.online,...('removed' in p?{removed:true}:{})})),owner:entry.owner===actor,extras:{pause:entry.pause??null,reveals:(entry.reveals??[]).filter(r=>r.to===actor&&Date.now()-r.at<120000).map(({to,...r})=>r),voicePeers:Object.keys(entry.voice??{}).filter(id=>Date.now()-(entry.voice?.[id]??0)<30000&&entry.state.players.some(p=>p.id===id&&p.online)),signals:(entry.signals??[]).filter(s=>s.to===actor&&Date.now()-s.at<60000)}});
const db=postgres(Deno.env.get('SUPABASE_DB_URL')!,{prepare:false,max:4,idle_timeout:10,connect_timeout:10});
const kinds:GameKind[]=['sandbox','boardgame','tcg','rpg','wargame','dice','party','custom'];
const origins=new Set(['https://seneternal.com','https://www.seneternal.com','https://marcusdhaynes.github.io','http://localhost:5173','http://127.0.0.1:5173','tauri://localhost','http://tauri.localhost','https://tauri.localhost']);
class Rejected extends Error {}
const fail=(message:string):never=>{throw new Rejected(message)};
async function wake(topic:string|undefined){
 if(!topic)return;
 const task=db`select realtime.send(${db.json({wake:true})},'wake',${topic},false)`.then(()=>{}).catch(()=>{});
 const runtime=(globalThis as unknown as {EdgeRuntime?:{waitUntil:(p:Promise<void>)=>void}}).EdgeRuntime;
 if(runtime)runtime.waitUntil(task);else await task;
}
async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')}
function setAppearance(entry:Room,actor:string,value:unknown){
  if(!entry?.state.players.some(p=>p.id===actor))throw new Rejected('Only seated players can share customizations');
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Rejected('Invalid appearance');
  const raw=value as Record<string,unknown>;
  const incoming=JSON.stringify(raw);
  if(incoming.length>800000)throw new Rejected('Appearance too large to share');
  const next:SharedAppearance={};
  if(raw.playmat!==undefined)next.playmat=normalizePlaymatAppearance(raw.playmat);
  if(raw.dice&&typeof raw.dice==='object'){
    const d=raw.dice as {all?:unknown;overrides?:unknown};
    next.dice={all:String(d.all||'classic').slice(0,40),overrides:{}};
    if(d.overrides&&typeof d.overrides==='object')
      for(const [k,v] of Object.entries(d.overrides).slice(0,20))
        if(/^\d{1,3}$/.test(k)&&typeof v==='string')
          next.dice.overrides[k]=v.slice(0,40);
  }
  if(raw.coin&&typeof raw.coin==='object'){
    const c=raw.coin as Record<string,unknown>;
    next.coin={finish:String(c.finish||'polished').slice(0,20),
      shine:Math.max(0,Math.min(100,Number(c.shine)||0)),
      bevel:Math.max(0,Math.min(100,Number(c.bevel)||0)),
      size:Math.max(.55,Math.min(1.3,Number(c.size)||1))};
  }
  if(typeof raw.coinText==='string')next.coinText=raw.coinText.slice(0,20);
  if(typeof raw.coinValue==='number')next.coinValue=Math.max(1,Math.min(9999,Math.floor(raw.coinValue)));
  if(typeof raw.labelScale==='number')next.labelScale=Math.max(.75,Math.min(2,raw.labelScale||1.25));
  if(['tiny','dragon','journal','arcane','strapped'].includes(String(raw.bookDesign)))next.bookDesign=raw.bookDesign as NonNullable<SharedAppearance['bookDesign']>;
  if(['left','right','free'].includes(String(raw.bookDock)))next.bookDock=raw.bookDock as NonNullable<SharedAppearance['bookDock']>;
  if(raw.bookOffset&&typeof raw.bookOffset==='object'){
    const p=raw.bookOffset as Record<string,unknown>;
    if(Number.isFinite(p.x)&&Number.isFinite(p.y))
      next.bookOffset={x:Math.max(-400,Math.min(400,Number(p.x))),y:Math.max(-400,Math.min(400,Number(p.y)))};
  }
  entry.state.appearances={...entry.state.appearances,[actor]:next};
}

Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':origins.has(origin)?origin:'null','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'content-type','Access-Control-Max-Age':'3600'};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!origins.has(origin))return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const action=new URL(req.url).pathname.split('/').filter(Boolean).at(-1);
 try{
  if(req.method==='GET'&&action==='health'){
   await db`select room_id from app_seneternal.multiplayer_rooms limit 1`;
   return reply({ok:true,version:'supabase-1',transport:'https'});
  }
  if(req.method!=='POST'||!['join','sync','command','commands','appearance','leave','motion','chat','participant','identity','pause','reveal','voice','signal','history'].includes(action||''))return reply({error:'Unknown room action'},404);
  if(Number(req.headers.get('content-length')||0)>1048576)return reply({error:'Request too large'},413);
  const reader=req.body?.getReader();if(!reader)return reply({error:'Request body required'},400);
  let size=0;const decoder=new TextDecoder();let raw='';
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1048576){await reader.cancel();return reply({error:'Request too large'},413)}raw+=decoder.decode(value,{stream:true})}
  raw+=decoder.decode();
  let body:Record<string,unknown>;try{body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))throw Error()}catch{return reply({error:'Invalid JSON'},400)}
  const room=String(body.room||''),actor=String(body.actor||''),token=String(body.token||'');
  if(!/^[a-zA-Z0-9_-]{3,48}$/.test(room)||!/^[a-zA-Z0-9_-]{6,80}$/.test(actor)||!/^[a-f0-9]{32,128}$/i.test(token))return reply({error:'Invalid room or player identity'},400);
  const signature=await hash(token);
  const pending=Array.isArray(body.pending)?body.pending.filter((id):id is string=>typeof id==='string'&&id.length<=120).slice(0,128):[];
  const motions=async()=>{const rows=await db`select actor,packet from app_seneternal.multiplayer_motion where room_id=${room} and actor<>${actor} and expires_at>now()`;return rows.map(row=>({...row.packet,actor:row.actor,receivedAt:Date.now()}));};
  const requestedHistoryCursor=typeof body.historyCursor==='string'?body.historyCursor.slice(0,120):null;
  if(action==='sync'&&typeof body.since==='number'&&body.heartbeat!==true){
   // Polling never loads the private inverse journal across the DB link.
   // Only the public audit header/rows travel if the client cursor changed.
   const rows=await db`select
    case when (data->>'revision')::bigint=${body.since}
      then jsonb_build_object('revision',data->'revision','owner',data->'owner','removed',data->'removed','state',jsonb_build_object('players',data->'state'->'players'),'identities',jsonb_build_object(${actor}::text,data->'identities'->(${actor}::text)))
      else (data - 'journal' - 'seen' - 'rejected' - 'presence' - 'identities')||jsonb_build_object('identities',jsonb_build_object(${actor}::text,data->'identities'->(${actor}::text))) end as data,
    coalesce((select jsonb_agg(value) from jsonb_array_elements_text(${JSON.stringify(pending)}::jsonb) as p(value) where (data->'seen') ? value),'[]'::jsonb) as accepted,
    case when ${requestedHistoryCursor}::text is distinct from coalesce(data->'journal'->>'cursor','')
    then jsonb_build_object('cursor',coalesce(data->'journal'->>'cursor',''),'epoch',coalesce(data->'journal'->>'epoch',''),'rows',coalesce(data->'journal'->'rows','[]'::jsonb),'undoActor',data->'journal'->'undo'->(-1)->>'actor','redoActor',data->'journal'->'redo'->(-1)->>'actor') end as history_headers
    from app_seneternal.multiplayer_rooms where room_id=${room}`;
   const entry=rows[0]?.data as Room|undefined;
   if(!entry||entry.identities[actor]!==signature)fail('Join first');
   if(entry.removed?.some(p=>p.id===actor))fail('You have been removed from this table');
   const h=rows[0]?.history_headers as {cursor:string;epoch:string;rows:unknown[];undoActor?:string;redoActor?:string}|undefined;
   const seated=entry.state.players.some(p=>p.id===actor&&p.online&&!p.bot);
   const allowed=(owner:string|undefined)=>!!owner&&seated&&(owner===actor||entry.owner===actor);
   const history=h?{history:{cursor:h.cursor,epoch:h.epoch,rows:h.rows,canUndo:allowed(h.undoActor),canRedo:allowed(h.redoActor)}}:{};
   return reply({type:'snapshot',room,revision:entry.revision,accepted:rows[0]?.accepted??[],motions:await motions(),...history,...(body.since===entry.revision?{}:{state:projectForActor(entry.state,actor),...social(entry,actor)})});
  }
  if(action==='motion'){
   const topic=await db.begin(async tx=>{
   // Same-player motion and its final command must commit in one order.
   // Different players' high-frequency motion remains independent. Never
   // hold the lock while waking browser clients or reading their snapshots.
   await tx`select pg_advisory_xact_lock(hashtextextended(${'seneternal-motion:'+room+':'+actor},0))`;
   const rows=await tx`select jsonb_build_object(
    'identities',jsonb_build_object(${actor}::text,data->'identities'->(${actor}::text)),
    'removed',data->'removed','wakeTopic',data->'wakeTopic',
    'state',jsonb_build_object('players',data->'state'->'players','objects',
      coalesce((select jsonb_agg(jsonb_build_object('id',o->'id','kind',o->'kind','owner',o->'owner','zone',o->'zone','locked',o->'locked','throwActor',o->'throwActor','throwMotionId',o->'throwMotionId')) from jsonb_array_elements(data->'state'->'objects') as obj(o)),'[]'::jsonb))) as data,
    coalesce(data->'journal'->>'epoch','') as history_epoch from app_seneternal.multiplayer_rooms where room_id=${room}`;
   const entry=rows[0]?.data as Room|undefined;
   if(!entry||entry.identities[actor]!==signature)fail('Join first');
   if(entry.removed?.some(p=>p.id===actor))fail('You have been removed from this table');
   if(typeof body.historyEpoch==='string'&&body.historyEpoch!==rows[0]?.history_epoch)return undefined;
   const player=entry.state.players.find(p=>p.id===actor);if(!player)fail('Not seated');
   const m=body.motion as Record<string,unknown>;
   if(!m||typeof m!=='object'||typeof m.id!=='string'||!/^[-a-f0-9]{1,80}$/i.test(m.id)||!Number.isSafeInteger(m.seq)||Number(m.seq)<0)fail('Invalid motion');
   const bound=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=BOARD_W;
   let packet:Record<string,unknown>={id:m.id,seq:m.seq,kind:m.kind,seat:player.seat};
   if(entry.state.objects.some(o=>o.throwActor===actor&&o.throwMotionId===m.id))return undefined;
   if(m.kind==='dice'){
    if(!Array.isArray(m.dice)||m.dice.length<1||m.dice.length>20||m.dice.some(d=>!d||![2,4,6,8,10,12,20,100].includes(d.sides)||!Array.isArray(d.frame)||d.frame.length!==8||!d.frame.every(Number.isFinite)||!bound(d.frame[1])||!bound(d.frame[2])||d.frame[3]<0||d.frame[3]>500||Math.abs(Math.hypot(...d.frame.slice(4))-1)>.03))fail('Invalid dice motion');
    packet.dice=m.dice.map(d=>({sides:d.sides,frame:d.frame}));
   }else if(m.kind==='drag'){
    if(!Array.isArray(m.items)||m.items.length>100)fail('Invalid drag');
    packet.items=m.items.filter(item=>item&&typeof item.id==='string'&&bound(item.x)&&bound(item.y)&&entry.state.objects.some(o=>o.id===item.id&&!o.locked&&(!o.owner||o.owner===actor)&&(o.zone==='TABLE'||o.zone==='HAND'&&o.owner===actor))).map(item=>({id:item.id,x:item.x,y:item.y}));
   }else if(m.kind!=='stop')fail('Invalid motion kind');
   await tx`insert into app_seneternal.multiplayer_motion(room_id,actor,packet,expires_at) values(${room},${actor},${tx.json(packet)},now()+interval '2 seconds') on conflict(room_id,actor) do update set packet=excluded.packet,expires_at=excluded.expires_at where app_seneternal.multiplayer_motion.packet->>'id'<>excluded.packet->>'id' or (app_seneternal.multiplayer_motion.packet->>'seq')::bigint<(excluded.packet->>'seq')::bigint`;
   return entry.wakeTopic;
   });
   await wake(topic);
   return reply({ok:true});
  }
  const result=await db.begin(async tx=>{
   // Serialize all requests for one room, including simultaneous first joins.
   await tx`select pg_advisory_xact_lock(hashtextextended(${'seneternal:'+room},0))`;
   const rows=await tx`select data from app_seneternal.multiplayer_rooms where room_id=${room} for update`;
   const existing=rows[0]?.data as Room|undefined;
   if(!existing&&(action!=='join'||body.create!==true||!/^table-[a-f0-9]{16}$/i.test(room)))fail('This table does not exist. Ask the host for a new invitation.');
   const entry:Room=existing??{state:createGame(kinds.includes(body.kind as GameKind)?body.kind as GameKind:'sandbox',room,false),owner:actor,identities:{},presence:{},seen:[],revision:0};
   const known=Object.hasOwn(entry.identities,actor);
   if(known&&entry.identities[actor]!==signature)fail('That saved player belongs to a different browser identity');
   if(entry.removed?.some(p=>p.id===actor))fail('You have been removed from this table');
   if(!known&&action!=='join')fail('Join first');
   const now=Date.now();let dirty=!existing;
   if(!entry.wakeTopic){entry.wakeTopic='seneternal-'+crypto.randomUUID();dirty=true;}
   let player=entry.state.players.find(p=>p.id===actor);
   if(action==='join'&&!known){
    if(Object.keys(entry.identities).length>=32)fail('This table has reached its player limit');
    const seats=new Set([...entry.state.players,...(entry.removed??[])].map(p=>p.seat));
    const preferred=Number.isInteger(body.seat)&&Number(body.seat)>=0&&Number(body.seat)<12?Number(body.seat):-1;
    const seat=preferred>=0&&!seats.has(preferred)?preferred:Array.from({length:12},(_,i)=>i).find(i=>!seats.has(i));
    if(seat!==undefined){player={id:actor,seat,name:String(body.name||'Player').slice(0,32),online:true};entry.state.players.push(player)}
    entry.identities={...entry.identities,[actor]:signature};dirty=true;
   }
   if(action==='leave'){if(Object.hasOwn(entry.presence,actor)){delete entry.presence[actor];dirty=true}if(entry.voice?.[actor]){delete entry.voice[actor];dirty=true;}if(entry.pause?.actor===actor){entry.pause=null;dirty=true;}}
   else if(!Object.hasOwn(entry.presence,actor)||now-entry.presence[actor]>4000){entry.presence={...entry.presence,[actor]:now};dirty=true}
   for(const p of entry.state.players){const online=Object.hasOwn(entry.presence,p.id)&&now-entry.presence[p.id]<20000;if(online!==p.online){p.online=online;dirty=true}}
   if(entry.pause&&!entry.state.players.some(p=>p.id===entry.pause?.actor&&p.online)){entry.pause=null;dirty=true;}
   const rejected:{id:string;error:string}[]=[];
   if(action==='command'||action==='commands'){
    if(!player)fail('Not seated in this room');
    const batch=action==='commands';
    const incoming=batch?body.commands:[body.command];
    if(!Array.isArray(incoming)||incoming.length<1||incoming.length>(batch?16:1)||
       incoming.some(command=>!command||typeof command!=='object'||Array.isArray(command)||!String(command.id||'').slice(0,120)||!command.payload||typeof command.payload!=='object'||Array.isArray(command.payload)))fail('Bad command batch');
    for(const raw of incoming as Command[]){
     const command:Command={...raw,actor,id:String(raw.id||'').slice(0,120)};
     if(!command.id||!command.payload||typeof command.payload!=='object'||Array.isArray(command.payload))fail('Invalid command');
     if(entry.seen.includes(command.id))continue;
     const oldReject=entry.rejected?.find(r=>r.id===command.id&&r.actor===actor);
     if(oldReject){if(!batch)fail(oldReject.error);rejected.push({id:command.id,error:oldReject.error});continue;}
     let candidate:GameState|undefined,journal:RoomHistoryJournal|undefined,error='';
     try{
      if(entry.pause)throw Error(entry.pause.name+' paused the game');
      if((command.type==='SET_MODE'||command.type==='PLAYER_SCORE'&&command.payload?.action==='turn-direction')&&entry.owner!==actor)throw Error('Only the room creator may change '+(command.type==='SET_MODE'?'mode':'turn direction'));
      if(command.type==='ADD'&&command.payload.object&&typeof command.payload.object==='object')command.payload={...command.payload,object:sanitizeObject({...command.payload.object as Record<string,unknown>,owner:undefined})};
      if(command.type==='ROLL'||command.type==='SHUFFLE')command.payload={...command.payload,seed:crypto.getRandomValues(new Uint32Array(1))[0]%2147483646+1};
      if(command.type==='PLAYER_SCORE'&&command.payload.action==='turn')command.payload={...command.payload,handoff:'direct'};
      // A hand anchor may be removed by a preceding accepted move. Ignore
      // only stale anchors of the same verified owner; never accept foreign
      // or unknown card IDs and never reveal the identity of their owner.
      if(command.type==='SET_HAND_LAYOUT'&&Array.isArray(command.payload.items)){
       const items=command.payload.items as {id?:string;anchor?:number}[];
       if(!items.length||items.length>100||new Set(items.map(item=>item?.id)).size!==items.length||items.some(item=>!item||typeof item.id!=='string'||typeof item.anchor!=='number'||!Number.isFinite(item.anchor)||item.anchor<0||item.anchor>1||
         !entry.state.objects.some(o=>o.id===item.id&&o.kind==='card'&&o.owner===actor)))throw Error('Invalid private hand placement');
       const current=items.filter(item=>entry.state.objects.some(o=>o.id===item.id&&o.zone==='HAND'&&o.owner===actor));
       if(!current.length){entry.seen.push(command.id);dirty=true;continue;}
       command.payload={...command.payload,items:current};
      }
      candidate=applyCommand(entry.state,command);journal=recordRoomHistory(entry.journal,entry.state,candidate,command,now);
     }catch(e){error=e instanceof Error?e.message:'Invalid move';}
     if(error||!candidate){
      if(!batch)fail(error||'Invalid move');
      rejected.push({id:command.id,error:error||'Invalid move'});
      entry.rejected=[...(entry.rejected??[]),{id:command.id,actor,error:error||'Invalid move'}].slice(-256);
      dirty=true;continue;
     }
     const motion=typeof command.payload.motionId==='string'&&['THROW_TRAY','REROLL_DIE','TOKEN_PLACE','MOVE'].includes(command.type);
     if(motion)await tx`select pg_advisory_xact_lock(hashtextextended(${'seneternal-motion:'+room+':'+actor},0))`;
     entry.state=candidate;entry.journal=journal;entry.seen.push(command.id);dirty=true;
     if(motion)await tx`delete from app_seneternal.multiplayer_motion where room_id=${room} and actor=${actor} and packet->>'id'=${command.payload.motionId}`;
    }
    entry.seen=entry.seen.slice(-4000);
   }else if(action==='history'){
    if(!player||!player.online||player.bot)fail('Only a connected player can change history');
    const id=typeof body.id==='string'?body.id.slice(0,120):'',direction=body.direction,expected=body.expected;
    if(!id||(direction!=='Undo'&&direction!=='Redo')||typeof expected!=='string')fail('Invalid history request');
    if(!entry.seen.includes(id)){
     if(entry.pause)fail(entry.pause.name+' paused the game');
     try{
      const result=stepRoomHistory(entry.journal,entry.state,actor,entry.owner,direction,expected,id,now);
      if(result.objectsChanged){
       // Serialize with all seated motion senders. An old drag/dice packet
       // cannot visibly overwrite the restored object layout after this step.
       for(const motionActor of [...new Set(entry.state.players.map(p=>p.id))].sort())
         await tx`select pg_advisory_xact_lock(hashtextextended(${'seneternal-motion:'+room+':'+motionActor},0))`;
       await tx`delete from app_seneternal.multiplayer_motion where room_id=${room}`;
      }
      entry.state=result.state;entry.journal=result.journal;
     }catch(e){fail(e instanceof Error?e.message:'History action failed')}
     entry.seen.push(id);entry.seen=entry.seen.slice(-4000);dirty=true;
    }
   }else if(action==='appearance'){setAppearance(entry,actor,body.appearance);dirty=true}
   else if(action==='identity'||action==='join'){if(player&&typeof body.name==='string'){const name=body.name.trim().slice(0,32)||'Player';if(player.name!==name){player.name=name;dirty=true;}}}
   else if(action==='pause'){
    if(!player)fail('Only seated players can pause');
    if(body.paused===true&&!entry.pause){entry.pause={actor,name:player.name,at:now};dirty=true;}
    if(body.paused===false&&entry.pause){entry.pause=null;dirty=true;}
   }else if(action==='reveal'){
    if(!player)fail('Not seated');const target=String(body.target??'');
    if(target===actor||!entry.state.players.some(p=>p.id===target&&p.online))fail('Choose a connected opponent');
    const ids=Array.isArray(body.ids)?[...new Set(body.ids)].slice(0,40):[];
    const cards=ids.map(id=>entry.state.objects.find(o=>o.id===id));
    if(!cards.length||cards.some(o=>!o||!['card','deck'].includes(o.kind)||!(o.owner===actor||(!o.owner&&o.matSeat===player.seat))))fail('Only your own cards may be revealed');
    const list=cards.map(o=>({id:o!.id,name:o!.name,faceUrl:o!.faceUrl,backUrl:o!.backUrl,faceUp:true}));
    if(JSON.stringify(list).length>500000)fail('Card preview is too large');
    const prev=(entry.reveals??[]).filter(r=>now-r.at<120000);
    if(prev.filter(r=>r.from===actor&&now-r.at<2000).length>=3)fail('Please slow down');
    entry.reveals=[...prev,{id:crypto.randomUUID(),from:actor,to:target,name:player.name,cards:list,at:now}].slice(-12);dirty=true;
   }else if(action==='voice'){
    if(!player)fail('Not seated');
    entry.voice={...(entry.voice??{})};
    if(body.enabled===true)entry.voice[actor]=now;else delete entry.voice[actor];
    dirty=true;
   }else if(action==='signal'){
    if(!player||!entry.voice?.[actor])fail('Join voice first');
    const target=String(body.target??''),description=body.description as {type:'offer'|'answer';sdp:string};
    if(target===actor||!entry.voice?.[target]||!entry.state.players.some(p=>p.id===target&&p.online))fail('Voice peer unavailable');
    if(!description||!['offer','answer'].includes(description.type)||typeof description.sdp!=='string'||description.sdp.length>32000)fail('Invalid voice signal');
    const signals=(entry.signals??[]).filter(s=>now-s.at<60000);
    if(signals.filter(s=>s.from===actor&&now-s.at<1000).length>=12)fail('Voice signaling rate limited');
    entry.signals=[...signals,{id:crypto.randomUUID(),from:actor,to:target,description:{type:description.type,sdp:description.sdp},at:now}].slice(-64);dirty=true;
   }else if(action==='chat'){
    if(!player)fail('Only seated players can chat');
    const text=typeof body.text==='string'?body.text.trim().slice(0,500):'',id=String(body.id??'').slice(0,80);
    if(!text||!/^[-a-f0-9]{36}$/i.test(id))fail('Invalid chat message');
    const messages=entry.chat??[];
    if(!messages.some(m=>m.id===id)){
      if(messages.filter(m=>m.actor===actor&&now-m.at<10000).length>=8)fail('Please slow down');
      entry.chat=[...messages,{id,actor,name:player.name,text,at:now}].slice(-50);dirty=true;
    }
   }else if(action==='participant'){
    if(entry.owner!==actor)fail('Only the room creator can manage players');
    const target=String(body.target??'');
    if(target===actor)fail('The room creator cannot remove themselves');
    if(body.restore===true){
      const removed=entry.removed?.find(p=>p.id===target);
      if(!removed)fail('Player not found');
      if(entry.state.players.some(p=>p.seat===removed.seat))fail('The original seat is occupied');
      entry.state.players.push({...removed,online:false});entry.removed=entry.removed?.filter(p=>p.id!==target);dirty=true;
    }else{
      const removed=entry.state.players.find(p=>p.id===target);
      if(!removed)fail('Player not found');
      entry.removed=[...(entry.removed??[]),{...removed,online:false}];
      entry.state.players=entry.state.players.filter(p=>p.id!==target);
      delete entry.presence[target];if(entry.voice)delete entry.voice[target];if(entry.pause?.actor===target)entry.pause=null;await tx`delete from app_seneternal.multiplayer_motion where room_id=${room} and actor=${target}`;dirty=true;
    }
   }
   if(dirty){
    entry.revision++;
    await tx`insert into app_seneternal.multiplayer_rooms(room_id,data) values(${room},${tx.json(entry)}) on conflict(room_id) do update set data=excluded.data,updated_at=now()`;
   }
   return {type:action==='join'?'joined':'snapshot',room,seat:player?.seat??null,state:projectForActor(entry.state,actor),revision:entry.revision,accepted:[...new Set([...pending,...(action==='commands'&&Array.isArray(body.commands)?body.commands.map(c=>String((c as Command).id||'').slice(0,120)):[])])].filter(id=>entry.seen.includes(id)),...(rejected.length?{rejected}:{}),...(action==='join'?{capabilities:{orderedCommands:1}}:{}),...social(entry,actor),...(action==='join'||requestedHistoryCursor!==(entry.journal?.cursor??'')?{history:roomHistorySummary(entry.journal,entry.state,actor,entry.owner)}:{}),wakeTopic:entry.wakeTopic,...(action==='join'?{wakeKey:Deno.env.get('SUPABASE_ANON_KEY')}:{}),changed:dirty};
  });
  if(action==='sync')return reply({...result,motions:await motions()});
  if(result.changed)await wake(result.wakeTopic);
  return reply(result);
 }catch(error){
  if(error instanceof Rejected)return reply({error:error.message},400);
  console.error('Seneternal relay database or request failure',error instanceof Error?error.name:'unknown');
  return reply({error:'Multiplayer service temporarily unavailable'},503);
 }
});
