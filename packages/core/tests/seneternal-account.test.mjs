import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOAuthStart,validateOAuthReturn,validNickname,checkNickname,readSomnielUsername,validRelay,validRoom,RPC_NAMES,oauthDestination} from '../../../apps/web/src/lib/seneternalAccount.mjs';
const challenge='a'.repeat(43),nonce='b'.repeat(32),pending={nonce,verifier:'c'.repeat(43),started:1000};
for(const origin of ['https://seneternal.com','https://www.seneternal.com','https://marcusdhaynes.github.io'])test('production sign-in '+origin,()=>{
 const u=new URL(makeOAuthStart(origin,'google',challenge,nonce));assert.equal(u.hostname,'marcusdhaynes.github.io');assert.ok(!u.href.includes('localhost'));
 const callback=new URL(oauthDestination(origin),origin);callback.searchParams.set('seneternal_oauth',nonce);callback.searchParams.set('code','valid-code');
 assert.deepEqual(validateOAuthReturn(callback.href,pending,1500),{code:'valid-code',verifier:pending.verifier});
});
for(const origin of ['http://localhost:5173','https://attacker.example','http://seneternal.com','https://seneternal.com.evil.test'])test('reject unsafe return '+origin,()=>assert.throws(()=>makeOAuthStart(origin,'google',challenge,nonce)));
const callback='https://seneternal.com/?seneternal_oauth='+nonce+'&code=abc';
for(const [name,p,now] of [['missing',null,1500],['mismatch',{...pending,nonce:'wrong'},1500],['expired',pending,602000],['future',pending,999],['invalid verifier',{...pending,verifier:'x'},1500]])test('reject '+name,()=>assert.throws(()=>validateOAuthReturn(callback,p,now)));
test('callback error stays inline',()=>assert.throws(()=>validateOAuthReturn(callback+'&error=access_denied',pending,1500)));
for(const relay of ['ws://localhost:3000','https://example.com','wss://user:pass@example.com','wss://localhost'])test('reject unsafe invite '+relay,()=>assert.equal(validRelay(relay),false));
test('valid multiplayer invite',()=>{assert.ok(validRelay('wss://seneternal-multiplayer.onrender.com'));assert.ok(validRoom('table-abc123'));assert.ok(!validRoom('../bad'));});
test('nickname validation',()=>{assert.ok(validNickname('Player One'));assert.ok(!validNickname('a'));assert.ok(!validNickname('<script>'));});
test('RPC allowlist isolates Seneternal',()=>{assert.ok(RPC_NAMES.every(n=>n.startsWith('seneternal_')));assert.equal(new Set(RPC_NAMES).size,12);});

for(const name of ['', 'ab', 'a'.repeat(33), 'bad!', '<script>', 'éclair'])test('invalid nickname never calls database: '+name,async()=>{
 assert.equal(await checkNickname({rpc:()=>{throw Error('unexpected request');}},name),'invalid');
});
for(const [value,answer] of [['Alice',true],['alice',false],[' Alice ',true],['Existing Name',false],['A_B-9',true],['a'.repeat(32),true]])test('live availability uses exact normalized candidate '+value,async()=>{
 assert.equal(await checkNickname({rpc:async(n,args)=>{assert.equal(n,'seneternal_nickname_available');assert.equal(args.p_nickname,value.trim());return answer;}},value),answer?'available':'taken');
});
test('failed availability never produces green confirmation',async()=>{await assert.rejects(checkNickname({rpc:async()=>{throw Error('network');}},'Alice'));await assert.rejects(checkNickname({rpc:async()=>({available:true})},'Alice'));});

test('read actual shared username even before app profile exists',async()=>assert.equal(await readSomnielUsername({rpc:async(n)=>{assert.equal(n,'seneternal_username');return 'shared_user';}}),'shared_user'));
test('missing shared username is not fabricated',async()=>assert.equal(await readSomnielUsername({rpc:async()=>null}),null));
test('shared username lookup fails safely',async()=>{await assert.rejects(readSomnielUsername({rpc:async()=>({username:'wrong'})}));await assert.rejects(readSomnielUsername({rpc:async()=>{throw Error('offline');}}));});
