// Account data never uses the auth-token storage namespace. The binding is
// installed only after Somniel has verified the signed-in account.
const OWNER='seneternal.account-owner.v1';
const PREFIX='seneternal.account-data.v1/';
const COLLECTIONS=new Set(['seneternal.recent.v1','seneternal.last-play-session.v1','seneternal.rewind-play-session.v1','seneternal.deck-workspace.v1','seneternal.packs.v1','seneternal.online-rooms.v1','seneternal.cloud-resume.v1']);
const LOCAL_ONLY=new Set(['seneternal.actor.v1','seneternal.player-token.v1','seneternal.ws']);
export const isCloudPreference=(key:string)=>/^seneternal\.(?:book\.|table\.|table-control-prefs\.|texture\.|floor\.|mat\.|playmat\.|coin\.|dice\.|merge-|selection\.|card\.|cards\.|hand\.|show-opponent-|opponent-relations\.|box\.|radial\.|deck-active\.|lorcana\.|tcg\.(?:images|compact|preferred)\.|chat-position\.|name$)/.test(key);
const isScoped=(key:string)=>COLLECTIONS.has(key)||LOCAL_ONLY.has(key)||isCloudPreference(key)||(key==='seneternal.cloud-meta.v1'||key==='seneternal.cloud-deleted.v1');
const native=()=>globalThis.localStorage;
const validOwner=(v:string|null)=>v&&/^[a-f0-9-]{36}$/i.test(v)?v:null;
const owner=(()=>{try{return validOwner(native().getItem(OWNER));}catch{return null;}})();
const scopePrefix=(id:string)=>PREFIX+id+'/';
const normalized=(key:string)=>key.startsWith('seneternal.playmat.appearance.v2.')?'seneternal.playmat.appearance.v2.account':key;
const keyFor=(key:string)=>owner&&isScoped(key)?scopePrefix(owner)+normalized(key):key;
const memory=new Map<string,string>();
export function scopedAccount(){return owner;}
export function bindAccountScope(id:string|null){
 if(id===owner)return false;
 if(id&&!validOwner(id))throw Error('Invalid account identity');
 const store=native();
 // First sign-in adopts the guest's own existing data. Never adopt a
 // different account's cached data and never move auth/refresh tokens.
 if(id&&!owner){
  const keys=Array.from({length:store.length},(_,i)=>store.key(i)).filter((k):k is string=>!!k&&isScoped(k)&&k!=='seneternal.cloud-meta.v1');
  for(const key of keys){
   const value=store.getItem(key),dest=scopePrefix(id)+normalized(key);
   if(value===null||store.getItem(dest)!==null)continue;
   store.removeItem(key);
   try{store.setItem(dest,value);}catch(e){store.setItem(key,value);throw e;}
  }
 }
 if(id)store.setItem(OWNER,id);else store.removeItem(OWNER);
 return true; // caller reloads, atomically switching all state initializers
}
function scopedKeys(){
 const keys=new Set<string>();
 try{const store=native();for(let i=0;i<store.length;i++){const k=store.key(i);if(!k)continue;if(owner){if(k.startsWith(scopePrefix(owner)))keys.add(k.slice(scopePrefix(owner).length));}else if(isScoped(k))keys.add(k);}}catch{}
 for(const k of memory.keys()){if(owner&&k.startsWith(scopePrefix(owner)))keys.add(k.slice(scopePrefix(owner).length));else if(!owner&&isScoped(k))keys.add(k);}
 return [...keys];
}
function changed(key:string){if(typeof window!=='undefined'&&key!=='seneternal.cloud-meta.v1')window.dispatchEvent(new Event('seneternal:save-changed'));}
export const accountStorage:Storage={
 get length(){return scopedKeys().length;},
 key(index){return scopedKeys()[index]??null;},
 getItem(key){const k=keyFor(key);if(memory.has(k))return memory.get(k)!;try{return native().getItem(k);}catch{return null;}},
 setItem(key,value){const k=keyFor(key),text=String(value);if(this.getItem(key)===text)return;memory.set(k,text);try{native().setItem(k,text);memory.delete(k);}finally{if(isScoped(key))changed(key);}},
 removeItem(key){const k=keyFor(key);memory.delete(k);native().removeItem(k);if(isScoped(key))changed(key);},
 clear(){for(const key of scopedKeys())this.removeItem(key);}
};
export function accountPreferenceKeys(){return scopedKeys().filter(isCloudPreference);}
