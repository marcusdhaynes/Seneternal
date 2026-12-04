import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile} from 'node:fs/promises';
const sha=async path=>{
 const hash=createHash('sha256');
 for await(const chunk of createReadStream(path)) hash.update(chunk);
 return hash.digest('hex');
};
const manifest=(await readFile('native-audit/native-package.sha256','utf8')).trim();
const match=/^([a-f0-9]{64})\s+native-package\.tar\.gz$/.exec(manifest);
assert.ok(match,'Malformed native package manifest');
assert.equal(await sha('native-audit/native-package.tar.gz'),match[1],'Native package digest mismatch');
assert.equal(await sha('native-audit/apps/web/src-tauri/Cargo.lock'),'fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725','Unexpected native dependency resolution');
assert.equal(await sha('apps/web/src-tauri/Cargo.lock'),'fbf081382d4270d141f21388005e00b059d71ba2e0517b31c21194c344a29725','Checkout lock mismatch');
console.log('PASS: installer archive and exact audited Cargo.lock SHA256');
