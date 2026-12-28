import {ownerConsent} from './ownerConsent.mjs';
import {loadSomnielIdentity} from './somnielLive.mjs';
// Provider ids accepted by the canonical Somniel Identity oauthURL(). Kept as
// a local allowlist so makeOAuthStart stays synchronous; the identity client
// itself is loaded live (see createAccount).
const SOCIAL_PROVIDERS=new Set(['apple','google','azure','github','custom:amazon','facebook','twitter','linkedin_oidc','custom:tiktok','custom:reddit','custom:snapchat','custom:telegram','custom:line','discord','twitch']);
export const RPC_NAMES=['seneternal_username','seneternal_nickname_available','seneternal_profile','seneternal_save_profile','seneternal_search','seneternal_friends_list','seneternal_friend_request','seneternal_friend_accept','seneternal_friend_remove','seneternal_invite_send','seneternal_invite_list','seneternal_invite_dismiss'];
export const CALLBACK='https://marcusdhaynes.github.io/Somniel/somniel-login/account/';
const PENDING='seneternal.oauth.pending.v1';
const DESTINATIONS=new Map([['https://seneternal.com','/'],['https://www.seneternal.com','/'],['https://marcusdhaynes.github.io','/Seneternal/']]);
export function oauthDestination(origin){return DESTINATIONS.get(origin)||null;}
export function validRelay(relay){try{const u=new URL(relay);return u.protocol==='wss:'&&!u.username&&!u.password&&!!u.hostname&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname);}catch{return false;}}
export function validRoom(room){return typeof room==='string'&&/^[a-z0-9_-]{3,48}$/.test(room);}
export function validNickname(value){return typeof value==='string'&&/^[A-Za-z0-9_ -]{3,32}$/.test(value.trim());}
export function makeOAuthStart(origin,provider,challenge,nonce,requested=false){
 if(!oauthDestination(origin)||!/^[-A-Za-z0-9_]{43}$/.test(challenge)||!/^[-A-Za-z0-9_]{32}$/.test(nonce))throw Error('Invalid secure sign-in request.');
 if(!SOCIAL_PROVIDERS.has(provider))throw Error('Unsupported sign-in provider.');
 const params=new URLSearchParams({seneternal_oauth:'1',origin,nonce,provider,challenge});
 if(requested&&provider==='custom:telegram')params.set('owner_consent','1');
 return CALLBACK+'#'+params;
}
export function validateOAuthReturn(url,pending,now=Date.now()){
 const u=new URL(url),nonce=u.searchParams.get('seneternal_oauth'),code=u.searchParams.get('code');
 if(!nonce)return null;
 if(!pending||pending.nonce!==nonce||!Number.isFinite(pending.started)||now-pending.started<0||now-pending.started>600000||!/^[-A-Za-z0-9_]{43}$/.test(pending.verifier)||!oauthDestination(u.origin)||u.pathname!==oauthDestination(u.origin))throw Error('Sign-in expired. Please try again.');
 if(u.searchParams.has('error')||!code||code.length>2048)throw Error('Sign-in was cancelled or could not complete. Please try again.');
 return {code,verifier:pending.verifier};
}
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function beginOAuth(provider,win=window,consent=null,requested=false){
 const verifier=encode(crypto.getRandomValues(new Uint8Array(32))),nonce=encode(crypto.getRandomValues(new Uint8Array(24)));
 const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const captured=consent?.capture({requested,provider,challenge})===true;
 const target=makeOAuthStart(win.location.origin,provider,challenge,nonce,captured);
 win.sessionStorage.setItem(PENDING,JSON.stringify({verifier,nonce,provider,started:Date.now(),ownerConsent:captured}));
 win.location.assign(target);
}
// Synchronous facade over the live-loaded Somniel Identity client (local copy
// is recovery fallback only). Same session key and RPC allowlist as before, so
// existing sessions keep working. The identity module loads on first use.
export function createAccount(storage){
 let inner=null,loading=null;
 const ready=async()=>{
  if(!inner){
   loading??=loadSomnielIdentity().then(({SomnielIdentity})=>new SomnielIdentity(undefined,undefined,storage,{sessionKey:'seneternal.somniel.session.v1',rpcNames:RPC_NAMES}));
   inner=await loading;
  }
  return inner;
 };
 const call=name=>async(...args)=>(await ready())[name](...args);
 return {
  get signedIn(){return !!inner?.signedIn;},
  restore:call('restore'),exchangeCode:call('exchangeCode'),providers:call('providers'),
  request:call('request'),signIn:call('signIn'),signUp:call('signUp'),signOut:call('signOut'),
  authenticatedToken:call('authenticatedToken'),rpc:call('rpc'),getUser:call('getUser'),
  clear(){try{storage?.removeItem('seneternal.somniel.session.v1');}catch{}inner?.clear();}
 };
}
export async function restoreAccount(account,win=window){
 const url=new URL(win.location.href);
 if(url.searchParams.has('seneternal_oauth')){
  let pending=null;try{pending=JSON.parse(win.sessionStorage.getItem(PENDING)||'null');}catch{}
  win.sessionStorage.removeItem(PENDING);
  const original=url.href;
  for(const key of ['seneternal_oauth','code','error','error_description'])url.searchParams.delete(key);
  win.history.replaceState(null,'',url.pathname+url.search+url.hash);
  const result=validateOAuthReturn(original,pending);
  if(result){await account.exchangeCode(result.code,result.verifier);if(pending.ownerConsent===true&&pending.provider==='custom:telegram')await (await ownerConsent(account,win))?.afterPkce({provider:pending.provider,verifier:result.verifier,verifiedSignIn:true});}
 }else {await account.restore();if(url.searchParams.has('shellagram_result')||url.searchParams.has('shellagram_state')){const original=url.href;url.searchParams.delete('shellagram_result');url.searchParams.delete('shellagram_state');win.history.replaceState(null,'',url.pathname+url.search+url.hash);if(account.signedIn)await (await ownerConsent(account,win))?.completeOwnerReturn(original);}}
 return account.signedIn?await account.getUser():null;
}

export async function checkNickname(account,value){
 if(!validNickname(value))return 'invalid';
 const result=await account.rpc('seneternal_nickname_available',{p_nickname:value.trim()});
 if(typeof result!=='boolean')throw Error('Invalid availability response.');
 return result?'available':'taken';
}

export async function readSomnielUsername(account){
 const result=await account.rpc('seneternal_username');
 if(result===null||result==='')return null;
 if(typeof result!=='string'||!/^[a-z0-9_]{3,24}$/.test(result))throw Error('Invalid Somniel username response.');
 return result;
}
