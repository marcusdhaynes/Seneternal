import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync} from 'node:crypto';
import {scope,makeFixture,acceptManifest,acceptObject,permitCheck,permitCommit,THROTTLE} from './policy.mjs';
const {privateKey:key,publicKey:pin}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const other=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const objects=Object.fromEntries(['pwa-192.png','pwa-512.png'].map(p=>[p,readFileSync(new URL('../../apps/web/public/'+p,import.meta.url))]));
const m=makeFixture({key,build:2,objects});
test('exact existing Seneternal icons fit raster-only scope and pass ephemeral P256 trust',()=>{const a=acceptManifest(m,pin,1);for(const f of a.files)acceptObject(f,objects[f.path]);assert.equal(scope.packageId,'app.seneternal.tabletop');assert.equal(scope.origin,'http://tauri.localhost');});
test('rejects foreign pin, wrong scope, stale release, tampered objects and extra paths',()=>{
 assert.throws(()=>acceptManifest(m,other.publicKey,1));assert.throws(()=>acceptManifest({...m,appId:'other'},pin,1));assert.throws(()=>acceptManifest(m,pin,2));
 assert.throws(()=>acceptObject(m.files[0],Buffer.alloc(m.files[0].sizeBytes)));assert.throws(()=>makeFixture({key,build:2,objects:{...objects,'index.html':Buffer.from('<script>')}}));
 assert.throws(()=>makeFixture({key,build:2,objects:{...objects,'pwa-192.png':objects['pwa-512.png']}}));
});
const state={foreground:true,roomActive:false,voiceActive:false,online:true,now:THROTTLE,lastAttempt:0};
test('policy blocks closed, active room/voice, offline and early repolls',()=>{
 assert.equal(permitCheck(state),true);for(const x of [{foreground:false},{roomActive:true},{voiceActive:true},{online:false},{now:THROTTLE-1},{now:-1}])assert.equal(permitCheck({...state,...x}),false);
});
test('pause or game/voice start invalidates in-flight generation before final commit',()=>{
 const s={...state,generation:1,currentGeneration:1};assert.equal(permitCommit(s),true);for(const x of [{foreground:false},{roomActive:true},{voiceActive:true},{currentGeneration:2}])assert.equal(permitCommit({...s,...x}),false);
});
