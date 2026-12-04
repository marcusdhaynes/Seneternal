import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=process.argv[2];
assert.ok(base);
const hash=b=>createHash('sha256').update(b).digest('hex');
const local=await readFile('apps/web/dist/index.html','utf8');
const asset=html=>html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
assert.ok(asset(local),'Local entry asset missing');
const get=async url=>{
 for(let attempt=0;attempt<4;attempt++){
  let res;
  try{res=await fetch(url,{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});}
  catch(error){if(attempt===3)throw error;}
  if(res?.status===200)return res;
  if(res&&![429,502,503,504].includes(res.status))throw Error('HTTP '+res.status+' '+url);
  if(attempt===3)throw Error('Publication request unavailable: '+url);
  await new Promise(resolve=>setTimeout(resolve,1000*2**attempt+Math.random()*400));
 }
};
const url=new URL(base);
url.searchParams.set('verify',process.env.GITHUB_SHA||Date.now().toString());
const remote=await (await get(url)).text();
assert.match(remote,/name="seneternal-build" content="managed-relay-v2"/);
assert.equal(asset(remote),asset(local),'Public index points to an older build');
const js=await (await get(new URL(asset(remote),base))).text();
const localJS=await readFile('apps/web/dist/assets/'+asset(local).split('/').at(-1),'utf8');
assert.equal(hash(js),hash(localJS),'Public JavaScript differs from deployed build');
assert.ok(js.includes('seneternal-multiplayer')&&js.includes('retired relay'));
assert.ok(!js.includes('The relay is unreachable. Check the hosting URL, network or VPN settings.'));
const sw=await (await get(new URL('sw.js',base))).text();
assert.match(sw,/seneternal-shell-v4-multiplayer/);
assert.equal(hash(sw),hash(await readFile('apps/web/dist/sw.js')),'Service worker differs from qualified build');
const css=local.match(/<link[^>]+href="([^"]+\.css)"/)?.[1];
assert.ok(css,'Local stylesheet missing');
assert.ok(remote.includes(css),'Public index references a different stylesheet');
assert.equal(hash(Buffer.from(await (await get(new URL(css,base))).arrayBuffer())),hash(await readFile('apps/web/dist/assets/'+css.split('/').at(-1))),'Public stylesheet differs from qualified build');
console.log('PASS: public HTML, exact JavaScript SHA256 and service worker match the deployed multiplayer build at '+base);
