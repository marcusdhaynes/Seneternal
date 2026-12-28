import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../apps/web/src/lib/seneternalAccount.mjs',import.meta.url),'utf8');
test('9 original PKCE exchanges for exact app callbacks; only checked Telegram starts owner consent',async()=>{
 const fakeIdentity={signedIn:true,async exchangeCode(){this.exchanged=(this.exchanged||0)+1},async getUser(){return{id:'fixture'}},async restore(){}};
 let launches=[],finishes=[];
 const ownerConsent=async()=>({capture(v){return v.requested===true&&v.provider==='custom:telegram'},afterPkce(v){assert(fakeIdentity.exchanged);launches.push(v)},completeOwnerReturn(v){finishes.push(v)}});
 const api=new Function('ownerConsent','loadSomnielIdentity',source.replace(/^import .*;$/gm,'').replace(/^export /gm,'')+';return {beginOAuth,restoreAccount,makeOAuthStart,validateOAuthReturn,oauthDestination};')(ownerConsent,()=>{});
 for(const origin of ['https://seneternal.com','https://www.seneternal.com','https://marcusdhaynes.github.io']){
 const path=api.oauthDestination(origin),nonce='b'.repeat(32),challenge='a'.repeat(43);
 for(const [provider,requested,expect] of [['google',true,false],['custom:telegram',false,false],['custom:telegram',true,true]]){
 const url=api.makeOAuthStart(origin,provider,challenge,nonce,requested);
 assert.equal(new URLSearchParams(new URL(url).hash.slice(1)).has('owner_consent'),expect);
 const storage=new Map(),win={location:{origin,assign(v){this.target=v},href:origin+path},history:{replaceState(){}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
 await api.beginOAuth(provider,win,await ownerConsent(),requested);
 const target=new URLSearchParams(new URL(win.location.target).hash.slice(1));
 assert.equal(target.has('owner_consent'),expect);
 win.location.href=origin+path+'?seneternal_oauth='+target.get('nonce')+'&code=fixture';
 const pre=launches.length;await api.restoreAccount(fakeIdentity,win);assert.equal(launches.length,pre+Number(expect));assert.equal(storage.size,0);
 }
 assert.throws(()=>api.validateOAuthReturn(origin+'/wrong?seneternal_oauth='+nonce+'&code=fixture',{nonce,verifier:challenge,started:100},100),/expired/);
 await api.restoreAccount(fakeIdentity,{location:{href:origin+path+'?shellagram_result=opaque&shellagram_state=state'},history:{replaceState(){}},sessionStorage:{getItem:()=>null,removeItem(){}}});
 }
 assert.equal(fakeIdentity.exchanged,9);assert.equal(launches.length,3);assert.equal(finishes.length,3);
});
