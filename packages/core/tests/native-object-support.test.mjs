import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeObjectSupport} from '../../../apps/web/src/lib/nativeObjectSupport.ts';
import {nativeCardDepth,CARD_SURFACE} from '../../../apps/web/src/lib/nativeCardDepth.ts';
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('small cards sit above unscaled mat, not embedded in it',()=>{
 const o={id:'half',scale:.5};const support=nativeObjectSupport([o],()=> 'half');
 eq(support(o)*o.scale,CARD_SURFACE);
 assert.ok(support(o)*o.scale>3.08);
});
test('carried small pile and tokens rest on actual entire carrier pile, with no duplicate piled thickness',()=>{
 const full=Array.from({length:40},(_,i)=>({id:'full'+i,scale:1,carrierId:i?'full'+(i-1):undefined}));
 const small=[{id:'small0',scale:.5,carrierId:'full3'},{id:'small1',scale:.5,carrierId:'small0'}];
 const token={id:'token',scale:.5,carrierId:'small0'};
 const support=nativeObjectSupport([...full,...small,token],id=>id.startsWith('full')?'full':id.startsWith('small')?'small':undefined);
 const fullTop=nativeCardDepth(40,true,true);
 eq(support(full[39])+fullTop.base-CARD_SURFACE+fullTop.depth,20);
 eq(support(small[0])*.5,20.035);
 eq(support(token)*.5,20.035+.42+.035*.5);
});
test('detached or missing supports return to table surface; corrupted cycles terminate',()=>{
 const loose={id:'loose',scale:2,carrierId:'missing'};
 const a={id:'a',carrierId:'b'},b={id:'b',carrierId:'a'};
 const support=nativeObjectSupport([loose,a,b],id=>id==='loose'?undefined:id);
 eq(support(loose)*2,CARD_SURFACE);
 assert.ok(Number.isFinite(support(a)));assert.ok(Number.isFinite(support(b)));
});

test('unlinked edge overlaps lift smaller cards and accessories but not distant cards',()=>{
 const full={id:'full',kind:'card',zone:'TABLE',x:0,y:0,scale:1};
 const half={id:'half',kind:'card',zone:'TABLE',x:40,y:0,scale:.5,angle:Math.PI/6};
 const coin={id:'coin',kind:'token',zone:'TABLE',x:50,y:0};
 const die={id:'die',kind:'die',zone:'TABLE',x:20,y:0};
 const distant={id:'distant',kind:'card',zone:'TABLE',x:200,y:0,scale:.5};
 const support=nativeObjectSupport([full,half,coin,die,distant],id=>['coin','die'].includes(id)?undefined:id);
 assert.ok(support(half)*.5>support(full));assert.ok(support(coin)>support(half)*.5);assert.ok(support(die)>support(full));assert.equal(support(distant)*.5,support(full));
});
