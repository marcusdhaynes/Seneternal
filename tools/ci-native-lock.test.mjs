import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hashBytes,verifyLock} from './ci-native-lock.mjs';
const lf=Buffer.from('version = 4\nname = "test"\n');
const crlf=Buffer.from(lf.toString().replaceAll('\n','\r\n'));
test('canonical exact bytes accepted',()=>assert.equal(verifyLock(lf,hashBytes(lf)).converted,false));
test('only identified historic CRLF may be canonicalized',()=>{
 assert.throws(()=>verifyLock(crlf,hashBytes(lf)));
 assert.equal(verifyLock(crlf,hashBytes(lf),hashBytes(crlf)).canonical,hashBytes(lf));
});
test('changed dependency content rejected even with matching raw digest',()=>{
 const changed=Buffer.from('version = 4\r\nname = "wrong"\r\n');
 assert.throws(()=>verifyLock(changed,hashBytes(lf),hashBytes(changed)));
});
test('stray carriage return rejected',()=>{
 const malformed=Buffer.from('version = 4\r\nname = "test"\r\n\r');
 assert.throws(()=>verifyLock(malformed,hashBytes(lf),hashBytes(malformed)));
});
