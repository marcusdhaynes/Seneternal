import {accountStorage as store,accountPreferenceKeys} from './accountStorage.ts';
import type {Account} from './seneternalAccount.mjs';
export type CloudValue=unknown;
export type CloudRecords=Map<string,CloudValue>;
export type CloudResume={kind:'game'|'room';id:string};
export type CloudStatus='Connecting'|'Syncing'|'Saved To Account'|'Offline — Saved On This Device'|'Sync Needs Attention';
type Version={key:string;revision:string;updatedAt:string;deleted?:boolean};
type Meta={revision:string;hash:string};
type Metadata=Record<string,Meta>;
type RecordResponse=Version&{value:unknown};
export const recordKey=(kind:'game'|'deck'|'pack'|'room'|'pref',id:string)=>kind+'/'+encodeURIComponent(id);
export const roomKey=(room:{endpoint:string;room:string})=>recordKey('room',room.endpoint+'|'+room.room);
export const resumeKey='seneternal.cloud-resume.v1';
const META='seneternal.cloud-meta.v1';
const DELETIONS='seneternal.cloud-deleted.v1';
const COLLECTIONS={game:'seneternal.recent.v1',deck:'seneternal.deck-workspace.v1',pack:'seneternal.packs.v1',room:'seneternal.online-rooms.v1'} as const;
export const readJSON=<T>(key:string,fallback:T):T=>{try{const raw=store.getItem(key);return raw===null?fallback:JSON.parse(raw) as T;}catch{return fallback;}};
const writeJSON=(key:string,value:unknown)=>{try{store.setItem(key,JSON.stringify(value));}catch{/* Memory cache still holds the latest value for cloud upload. */}};
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const list=(value:unknown)=>Array.isArray(value)?value.filter(isRecord):[];
export function isSavedGame(value:unknown):value is {id:string;game:{version:number;kind:string;objects:unknown[];seq:number};initial:unknown;history:unknown[];updated:number}{
 return isRecord(value)&&typeof value.id==='string'&&isRecord(value.game)&&value.game.version===1&&Array.isArray(value.game.objects)&&Array.isArray(value.history)&&isRecord(value.initial);
}
export function meaningfulGame(value:unknown){return isSavedGame(value)&&(value.game.kind!=='sandbox'||value.game.objects.length>0||value.history.length>0);}
export function readCloudRecords():CloudRecords{
 const records:CloudRecords=new Map();
 for(const [kind,key] of Object.entries(COLLECTIONS) as [keyof typeof COLLECTIONS,string][]){
  for(const entry of list(readJSON<unknown>(key,[]))){
   if(kind==='game'&&!meaningfulGame(entry))continue;
   if(kind==='room'){
    if(typeof entry.room==='string'&&typeof entry.endpoint==='string')records.set(roomKey({room:entry.room,endpoint:entry.endpoint}),entry);
   }else if(typeof entry.id==='string')records.set(recordKey(kind,entry.id),entry);
  }
 }
 const last=readJSON<unknown>('seneternal.last-play-session.v1',null);
 if(meaningfulGame(last)&&isSavedGame(last))records.set(recordKey('game',last.id),last);
 for(const key of accountPreferenceKeys()){const value=store.getItem(key);if(value!==null)records.set(recordKey('pref',key),value);}
 for(const key of readJSON<string[]>(DELETIONS,[]))if(typeof key==='string'&&!records.has(key))records.set(key,null);
 const resume=readJSON<CloudResume|null>(resumeKey,null);if(store.getItem(resumeKey)!==null)records.set('resume',resume);
 return records;
}
export function rememberDeckDeletions(before:{id:string}[],after:{id:string}[]){
 const ids=new Set(after.map(d=>d.id)),deleted=new Set(readJSON<string[]>(DELETIONS,[]));
 for(const d of before)if(!ids.has(d.id))deleted.add(recordKey('deck',d.id));
 for(const d of after)deleted.delete(recordKey('deck',d.id));
 writeJSON(DELETIONS,[...deleted]);
}
/** Explicitly confirmed deletion of only the account's own save reference.
 * Room removal never invokes a server-side room delete. */
export function forgetOwnSave(key:string){
 if(!/^(game|room)\//.test(key))throw Error('Not an active game record');
 const kind=key.split('/')[0] as 'game'|'room';
 const records=list(readJSON<unknown>(COLLECTIONS[kind],[]));
 const matches=(value:Record<string,unknown>)=>kind==='game'?typeof value.id==='string'&&recordKey('game',value.id)===key:typeof value.room==='string'&&typeof value.endpoint==='string'&&roomKey({room:value.room,endpoint:value.endpoint})===key;
 writeJSON(COLLECTIONS[kind],records.filter(value=>!matches(value)));
 if(kind==='game')for(const name of ['seneternal.last-play-session.v1','seneternal.rewind-play-session.v1']){
  const value=readJSON<unknown>(name,null);if(isRecord(value)&&matches(value))try{store.removeItem(name);}catch{}
 }
 const resume=cloudResume();if(resume&&resume.kind+'/'+resume.id===key)setCloudResume(null);
 const deleted=new Set(readJSON<string[]>(DELETIONS,[]));deleted.add(key);writeJSON(DELETIONS,[...deleted]);
}
export function setCloudResume(value:CloudResume|null){writeJSON(resumeKey,value);}
export function cloudResume():CloudResume|null{return readJSON(resumeKey,null);}
function canonical(value:unknown):unknown{
 if(Array.isArray(value))return value.map(canonical);
 if(isRecord(value))return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
 return value;
}
export async function cloudFingerprint(key:string,value:unknown){
 // Timestamps written by a React save effect are not actual game moves.
 const comparable=(key.startsWith('game/')||key.startsWith('room/'))&&isRecord(value)
  ?Object.fromEntries(Object.entries(value).filter(([k])=>k!=='updated')):value;
 const bytes=new TextEncoder().encode(JSON.stringify(canonical(comparable))??'undefined');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function reconcileRecord(localHash:string|undefined,remoteRevision:string|undefined,base:Meta|undefined){
 if(remoteRevision===undefined)return localHash===undefined?'skip':'push';
 if(localHash===undefined)return 'pull';
 if(!base)return 'compare';
 if(base.revision===remoteRevision)return localHash===base.hash?'skip':'push';
 return localHash===base.hash?'pull':'compare';
}
function forkable(key:string){return /^(game|deck|pack)\//.test(key);}
export function forkCloudRecord(key:string,value:unknown,id=crypto.randomUUID()){
 if(!forkable(key)||!isRecord(value))return null;
 const kind=key.split('/')[0] as 'game'|'deck'|'pack';
 const title=typeof value.title==='string'?{title:value.title+' (Recovered Copy)'}:typeof value.name==='string'?{name:value.name+' (Recovered Copy)'}:{};
 return {key:recordKey(kind,id),value:{...value,...title,id,updated:Date.now()}};
}
export function mergeCloudCache(updates:CloudRecords){
 const current=readCloudRecords();
 for(const [key,value] of updates)current.set(key,value);
 for(const [kind,storageKey] of Object.entries(COLLECTIONS)){
  if(![...updates.keys()].some(k=>k.startsWith(kind+'/')))continue;
  const values=[...current.entries()].filter(([key,value])=>key.startsWith(kind+'/')&&value!==null).map(([,v])=>v);
  if(kind==='game'||kind==='room')values.sort((a,b)=>Number((b as {updated?:number})?.updated??0)-Number((a as {updated?:number})?.updated??0));
  writeJSON(storageKey,values);
 }
 const last=readJSON<unknown>('seneternal.last-play-session.v1',null);
 if(isSavedGame(last)&&updates.has(recordKey('game',last.id))){const value=updates.get(recordKey('game',last.id));if(isSavedGame(value))writeJSON('seneternal.last-play-session.v1',value);}

 for(const [key,value] of updates){
  if(key==='resume'){writeJSON(resumeKey,value);continue;}
  if(key.startsWith('pref/')){const name=decodeURIComponent(key.slice(5));try{if(value===null)store.removeItem(name);else if(typeof value==='string')store.setItem(name,value);}catch{}}
 }
 for(const [key,value] of updates)if(value===null&&/^(game|room)\//.test(key))forgetOwnSave(key);
 if([...updates.keys()].some(k=>k.startsWith('deck/'))&&typeof window!=='undefined')window.dispatchEvent(new Event('seneternal:cloud-decks'));
 return current;
}
type Options={capture:()=>CloudRecords;onUpdate:(updates:CloudRecords,initial:boolean,foreground:boolean,forks:Map<string,string>)=>void;status:(value:CloudStatus,detail?:string)=>void;};
export class AccountCloud {
 private stopped=false;private busy:Promise<void>|null=null;private timer:number|undefined;private interval:number|undefined;
 private initial=true;private foreground=true;private queued=false;
 private meta:Metadata=readJSON(META,{});
 private account:Account;private options:Options;
 constructor(account:Account,options:Options){this.account=account;this.options=options;}
 private async request<T>(body:Record<string,unknown>):Promise<T>{
  const token=await this.account.authenticatedToken();
  return await this.account.request('/functions/v1/seneternal-account-sync',body,token) as T;
 }
 private persist(){writeJSON(META,this.meta);}
 private mark(key:string,revision:string,hash:string){this.meta[key]={revision,hash};this.persist();}
 private schedule=()=>{if(this.stopped)return;if(this.busy){this.queued=true;return;}window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>void this.flush(),160);};
 private focus=()=>{this.foreground=true;this.schedule();};
 private visible=()=>{if(document.visibilityState==='visible')this.focus();else void this.flush();};
 private hide=()=>{void this.flush();};
 start(){window.addEventListener('seneternal:save-changed',this.schedule);window.addEventListener('focus',this.focus);window.addEventListener('online',this.focus);window.addEventListener('pagehide',this.hide);document.addEventListener('visibilitychange',this.visible);this.interval=window.setInterval(()=>void this.flush(),8000);void this.flush();}
 stop(){this.stopped=true;window.clearTimeout(this.timer);window.clearInterval(this.interval);window.removeEventListener('seneternal:save-changed',this.schedule);window.removeEventListener('focus',this.focus);window.removeEventListener('online',this.focus);window.removeEventListener('pagehide',this.hide);document.removeEventListener('visibilitychange',this.visible);}
 async flush(){
  if(this.stopped)return;
  if(this.busy){this.queued=true;return this.busy;}
  this.busy=this.sync().catch(e=>{if(!this.stopped)this.options.status(typeof navigator!=='undefined'&&!navigator.onLine?'Offline — Saved On This Device':'Sync Needs Attention',e instanceof Error?e.message:String(e));}).finally(()=>{this.busy=null;if(this.queued&&!this.stopped){this.queued=false;this.schedule();}});
  return this.busy;
 }
 private async sync(){
  if(!this.account.signedIn||this.stopped)return;
  this.options.status('Syncing');
  const initial=this.initial,foreground=this.foreground;this.foreground=false;
  const local=this.options.capture();
  const response=await this.request<{records:Version[]}>({action:'manifest'});
  if(this.stopped)return;
  if(!Array.isArray(response.records))throw Error('Invalid cloud manifest');
  const remote=new Map(response.records.map(r=>[r.key,r]));
  const keys=[...new Set([...remote.keys(),...local.keys()])].sort((a,b)=>a==='resume'?1:b==='resume'?-1:a.localeCompare(b));
  const updates:CloudRecords=new Map(),forks=new Map<string,string>();
  const pendingMeta=new Map<string,Meta>(),expected=new Map<string,string|undefined>();
  let failure='';
  const process=async(key:string)=>{
   if(this.stopped)return;
   try{
    const has=local.has(key),value=local.get(key);
    const localHash=has?await cloudFingerprint(key,value):undefined;
    const row=remote.get(key);
    const base=this.meta[key];
    if(!has&&row?.deleted&&base?.revision===row.revision)return;
    const decision=reconcileRecord(localHash,row?.revision,base);
    if(decision==='skip')return;
    if(decision==='push'||(decision==='compare'&&has&&value===null&&row&&!row.deleted&&(!base||base.hash!==localHash)&&/^(game|room)\//.test(key))){
     if(value===undefined||(!row&&value===null))return;
     const out=await this.request<{ok?:boolean;conflict?:boolean;revision:string}>({action:'write',key,value,revision:row?.revision??'0'});
     if(out.conflict){this.queued=true;return;}
     if(!out.ok)throw Error('Save was not acknowledged');
     this.mark(key,out.revision,localHash!);return;
    }
    if(!row)return;
    const pulled=(await this.request<{record:RecordResponse|null}>({action:'read',key})).record;
    if(!pulled){this.queued=true;return;}
    if(this.stopped)return;
    const remoteHash=await cloudFingerprint(key,pulled.value);
    // Never replace an edit made while this request was in flight.
    const fresh=this.options.capture();
    const freshHash=fresh.has(key)?await cloudFingerprint(key,fresh.get(key)):undefined;
    if(freshHash!==localHash){this.queued=true;return;}
    if(localHash===remoteHash){this.mark(key,pulled.revision,remoteHash);return;}
    if(decision==='compare'&&has&&value!==null&&forkable(key)&&(!base||localHash!==base.hash)){
     const fork=forkCloudRecord(key,value);
     if(fork){
      const out=await this.request<{ok?:boolean;revision:string}>({action:'write',key:fork.key,value:fork.value,revision:'0'});
      if(!out.ok)throw Error('Conflicting save could not be preserved');
      this.mark(fork.key,out.revision,await cloudFingerprint(fork.key,fork.value));updates.set(fork.key,fork.value);forks.set(key,fork.key);
     }
    }
    updates.set(key,pulled.value);pendingMeta.set(key,{revision:pulled.revision,hash:remoteHash});expected.set(key,localHash);
   }catch(e){failure=e instanceof Error?e.message:String(e);}
  };
  const work=keys.filter(k=>k!=='resume');
  for(let i=0;i<work.length;i+=4){await Promise.all(work.slice(i,i+4).map(process));if(this.stopped)return;}
  const resume=local.get('resume') as CloudResume|null|undefined;
  if(keys.includes('resume')&&(remote.has('resume')||!resume||this.meta[resume.kind+'/'+resume.id]))await process('resume');
  if(this.stopped)return;
  if(updates.size){
   // Recheck immediately before applying, not just after fetching.
   const fresh=this.options.capture();
   for(const [key,wanted] of expected){const actual=fresh.has(key)?await cloudFingerprint(key,fresh.get(key)):undefined;if(actual!==wanted){updates.delete(key);pendingMeta.delete(key);forks.delete(key);this.queued=true;}}
   // If an active save was forked, continue the local branch, not the
   // other device's divergent game.
   const resume=(updates.has('resume')?updates.get('resume'):local.get('resume')) as CloudResume|null|undefined;
   if(resume){const fork=forks.get(resume.kind+'/'+resume.id);if(fork)updates.set('resume',{kind:resume.kind,id:fork.slice(fork.indexOf('/')+1)});}
   mergeCloudCache(updates);
   for(const [key,meta] of pendingMeta)this.mark(key,meta.revision,meta.hash);
  }
  if(updates.size||initial||foreground)this.options.onUpdate(updates,initial,foreground,forks);
  this.initial=false;
  this.options.status(failure?'Sync Needs Attention':'Saved To Account',failure||undefined);
  if(failure)throw Error(failure);
 }
}
