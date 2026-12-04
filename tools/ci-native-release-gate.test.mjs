import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requireDraft,resolveTag} from './ci-native-release-gate.mjs';
const revision='a'.repeat(40),other='b'.repeat(40),tag='v0.1.0';
const fixture={tag,revision,version:'0.1.0',release:{tag_name:tag,draft:true,assets:[]},tagSha:revision};
test('exact empty draft and qualified commit accepted',()=>requireDraft(fixture));
test('published release rejected',()=>assert.throws(()=>requireDraft({...fixture,release:{...fixture.release,draft:false}}),/draft/));
test('existing assets rejected rather than overwritten',()=>assert.throws(()=>requireDraft({...fixture,release:{...fixture.release,assets:[{name:'existing'}]}}),/existing assets/));
test('wrong commit, tag, version, malformed inputs rejected',()=>{
 for(const x of [{tagSha:other},{tag:'v0.2.0'},{version:'0.2.0'},{revision:'invalid'},{tag:'v0.1.0;bad'},{release:{...fixture.release,tag_name:'v0.2.0'}}])assert.throws(()=>requireDraft({...fixture,...x}));
});
test('lightweight and annotated tags resolve exactly; invalid objects and cycles rejected',()=>{
 assert.equal(resolveTag({object:{type:'commit',sha:revision}},()=>{throw Error('unexpected lookup')}),revision);
 assert.equal(resolveTag({object:{type:'tag',sha:other}},()=>({object:{type:'commit',sha:revision}})),revision);
 assert.throws(()=>resolveTag({object:{type:'blob',sha:other}},()=>{}));
 assert.throws(()=>resolveTag({object:{type:'tag',sha:other}},()=>({object:{type:'tag',sha:other}})),/depth/);
});
