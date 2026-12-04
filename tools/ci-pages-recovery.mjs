import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import vm from 'node:vm';
const code=await readFile('pinned-deploy-pages/src/internal/deployment.js','utf8');
async function exercise(label,statuses,expected,{maxErrors=3}={}){
 const calls={create:0,polls:0,cancel:0,artifact:[],failures:[],outputs:[],warnings:[]};
 const core={getInput:k=>({timeout:'1000',reporting_interval:'1',error_count:String(maxErrors)}[k]||''),warning:m=>calls.warnings.push(m),info:()=>{},debug:()=>{},error:()=>{},setFailed:m=>calls.failures.push(String(m)),setOutput:(k,v)=>calls.outputs.push([k,v])};
 const api={getArtifactMetadata:async({artifactName})=>{calls.artifact.push(artifactName);return{id:123,size:100}},createPagesDeployment:async({artifactId})=>{assert.equal(artifactId,123);calls.create++;return{id:'isolated'}},getPagesDeploymentStatus:async()=>{const s=statuses[calls.polls++];assert.ok(s,'unexpected poll');if(s==='503'){const e=Error('injected transient 503');e.status=503;e.response={status:503};throw e;}return{status:s}},cancelPagesDeployment:async()=>{calls.cancel++}};
 const mod={exports:{}};
 const context={repositoryNwo:'isolated/repo',buildVersion:'a'.repeat(40),artifactName:'github-pages-attempt-2',githubServerUrl:'https://github.com'};
 vm.runInNewContext(code,{module:mod,exports:mod.exports,require:n=>{if(n==='@actions/core')return core;if(n==='./context')return()=>context;if(n==='./api-client')return api;throw Error('Unexpected dependency '+n)},setTimeout,Date,URL},{filename:'pinned-deploy-pages/deployment.js'});
 const d=new mod.exports.Deployment();await d.create('isolated-token');await d.check();
 assert.equal(calls.create,1);assert.deepEqual(calls.artifact,['github-pages-attempt-2']);
 assert.equal(calls.polls,expected.polls);assert.equal(calls.cancel,expected.cancel);
 assert.equal(calls.failures.length,expected.failures);assert.equal(calls.outputs.length,expected.failures?0:1);
 if(expected.failures===0)assert.deepEqual(calls.outputs,[['status','succeed']]);
 console.log('PASS: '+label+' '+JSON.stringify(calls));return {label,calls};
}
const results=[];
results.push(await exercise('actual pinned action recovers temporary deployment status and HTTP 503 without duplicate creation',['deployment_attempt_error','503','succeed'],{polls:3,cancel:0,failures:0}));
results.push(await exercise('terminal deployment_failed does not repeat POST',['deployment_failed'],{polls:1,cancel:0,failures:1}));
results.push(await exercise('permission error fails closed',['deployment_perms_error'],{polls:1,cancel:0,failures:1}));
results.push(await exercise('bounded repeated 503 aborts and cancels pending deployment',['503','503','503'],{polls:3,cancel:1,failures:1}));
await mkdir('pages-evidence',{recursive:true});await writeFile('pages-evidence/pinned-action-recovery.json',JSON.stringify(results,null,2));
