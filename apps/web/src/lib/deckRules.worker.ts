/// <reference lib="webworker" />
import {LuaFactory} from 'wasmoon';
import luaWasmUrl from 'wasmoon/dist/glue.wasm?url';
import {luaLiteral,MAX_DECK_LUA,type LuaDeckResult,type DeckRuleNotice} from './deckRules';
self.onmessage=async(event:MessageEvent<{script:string;context:unknown}>)=>{
 const notices:DeckRuleNotice[]=[];
 let unknown=false,invalid=false,omitted=0;
 try{
  if(typeof event.data.script!=='string'||event.data.script.length>MAX_DECK_LUA)throw Error('Invalid Lua source');
  const engine=await new LuaFactory(new URL(luaWasmUrl,self.location.href).href).createEngine({injectObjects:false,enableProxy:false});
  try{
   await engine.doString('os=nil;io=nil;package=nil;debug=nil;require=nil;loadfile=nil;dofile=nil;load=nil;collectgarbage=nil;coroutine=nil;print=nil;math.random=nil;math.randomseed=nil');
   // No table actions, JavaScript object proxies, network, or app state are exposed.
   engine.global.set('report',(severity:unknown,message:unknown)=>{
    if(typeof severity!=='string'||!['error','constraint','warning','notice','unknown'].includes(severity)||typeof message!=='string')throw Error('report requires a severity and message string');
    if(severity==='error'||severity==='constraint')invalid=true;if(severity==='unknown'||severity==='warning')unknown=true;
    if(notices.length>=200){omitted++;return;}
    notices.push({severity:severity==='error'||severity==='constraint'?'error':severity==='notice'?'notice':'warning',message:message.slice(0,2000),...(severity==='constraint'?{blocking:true}:{})});
   });
   await engine.doString('deck='+luaLiteral(event.data.context));
   self.postMessage({status:'ready'});
   // Accept both report-style scripts and conventional Lua modules
   // returning a validator function/table or a boolean. Execute returned
   // validators within Lua, not through arbitrary JavaScript proxies.
   const wrapped='local function __seneternal_rules()\n'+event.data.script+'\nend\n'+
     'local result,reason=__seneternal_rules(); if type(result)=="function" then result,reason=result(deck) elseif type(result)=="table" and type(result.validate)=="function" then result,reason=result.validate(deck) elseif result==nil and type(validate)=="function" then result,reason=validate(deck) end; '+
     'if result==false then report("error",type(reason)=="string" and reason or "Lua validator rejected the deck") elseif type(result)=="table" and result.valid==false then report("error",type(result.message)=="string" and result.message or "Lua validator rejected the deck") end';
   await engine.doString(wrapped);
   if(omitted)notices.push({severity:'notice',message:omitted+' additional messages omitted.'});
   const result:LuaDeckResult={status:invalid?'invalid':unknown?'unverified':'valid',notices};
   self.postMessage(result);
  }finally{engine.global.close();}
 }catch(e){self.postMessage({status:'error',notices:[],error:String(e)} satisfies LuaDeckResult);}
};
