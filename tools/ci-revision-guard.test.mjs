import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const expected='a'.repeat(40),other='b'.repeat(40),script=resolve('tools/ci-revision-guard.sh');
async function run(t,actual,code=0,revision=expected){
 const dir=await mkdtemp(join(tmpdir(),'seneternal-ref-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const gh=join(dir,'gh');
 await writeFile(gh,'#!/usr/bin/env bash\nset -eu\n[[ "$*" == "api repos/test/repo/git/ref/heads/main --jq .object.sha" ]] || exit 91\nprintf "%s\\n" "$TEST_ACTUAL"\nexit "$TEST_CODE"\n');
 await chmod(gh,0o755);
 return spawnSync('bash',[script],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,GITHUB_REPOSITORY:'test/repo',GITHUB_SHA:revision,TEST_ACTUAL:actual,TEST_CODE:String(code)}});
}
test('exact main revision passes',async t=>{const r=await run(t,expected);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/PASS: current main revision/);});
test('stale revision fails closed',async t=>{const r=await run(t,other);assert.notEqual(r.status,0);assert.match(r.stdout,/Superseded revision/);});
test('API failure fails closed even when output matches',async t=>{const r=await run(t,expected,1);assert.notEqual(r.status,0);assert.doesNotMatch(r.stdout,/PASS:/);});
test('malformed and empty ref fail closed',async t=>{for(const value of ['',expected+'junk']){const r=await run(t,value);assert.notEqual(r.status,0);assert.match(r.stderr,/Invalid current main revision/);}});
test('malformed expected ref rejected before API',async t=>{const r=await run(t,expected,0,'bad');assert.notEqual(r.status,0);assert.match(r.stderr,/Invalid expected revision/);});
