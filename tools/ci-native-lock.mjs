import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export const hashBytes=b=>createHash('sha256').update(b).digest('hex');
// Only an explicitly identified historical artifact may use CRLF. Prove
// its raw digest first, then require the complete canonical digest.
export function verifyLock(bytes,expected,legacyRaw){
 const raw=hashBytes(bytes);
 if(raw===expected)return {raw,canonical:raw,converted:false};
 assert.ok(legacyRaw&&raw===legacyRaw,'Unexpected native dependency resolution: '+raw);
 const text=bytes.toString('utf8');
 assert.ok(Buffer.from(text,'utf8').equals(bytes),'Invalid UTF-8 in historical lock');
 assert.ok(text.includes('\r\n')&&!text.replaceAll('\r\n','').includes('\r'),'Unexpected historical line endings');
 const canonical=hashBytes(Buffer.from(text.replaceAll('\r\n','\n'),'utf8'));
 assert.equal(canonical,expected,'Historical normalized lock mismatch');
 return {raw,canonical,converted:true};
}
