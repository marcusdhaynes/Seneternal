import test from 'node:test';import assert from 'node:assert/strict';
import {cleanDeckLua,luaLiteral,canonicalCardName,deckLuaContext,readDeckLuaFile,deckEditBlockReason} from '../../../apps/web/src/lib/deckRules.ts';
import {newDeck,duplicateDeck} from '../../../apps/web/src/lib/deckWorkspace.ts';
import {LuaFactory} from 'wasmoon';
test('Lua only: blank new deck, source stored without parsing, independent duplicate',()=>{const d=newDeck('lorcana');assert.equal(d.rulesLua,'');d.rulesLua='report("error", "bad deck")';const copy=duplicateDeck(d);assert.notEqual(copy.id,d.id);assert.equal(copy.rulesLua,d.rulesLua);copy.rulesLua='';assert.notEqual(copy.rulesLua,d.rulesLua);assert.equal(cleanDeckLua({rules:[]}), '');});
test('Lua literals round trip hostile strings as data, never as source',async()=>{const vm=await new LuaFactory().createEngine({injectObjects:false,enableProxy:false});try{const value='"; error("injected"); --\\\n\u0000';assert.equal(await vm.doString('local s='+luaLiteral(value)+'; return #s'),new TextEncoder().encode(value).length);assert.equal(await vm.doString('local s='+luaLiteral(value)+'; return string.byte(s,#s)'),0);assert.equal(await vm.doString('local s='+luaLiteral(value)+'; return string.sub(s,1,#s-1)'),value.slice(0,-1));assert.equal(await vm.doString('local d='+luaLiteral({entries:[{quantity:60}]})+'; return d.entries[1].quantity'),60);}finally{vm.global.close();}});
test('Lua context exposes full name, sections, card data and matching reprint evidence',()=>{const card={id:'x',name:'A – B',game:'lorcana',set:'Fabled',number:'1',colors:['Amber'],types:['Character'],attributes:{'Set Code':'9',Classifications:'Hunny'},legalities:{core:'legal'}};const d={...newDeck('lorcana'),entries:[{card,quantity:4,section:'Main',owned:0}]};const ctx=deckLuaContext(d,[card,{...card,name:'C'}],true);assert.equal(ctx.entries[0].card.full_name,'a - b');assert.equal(ctx.printings.length,1);assert.equal(ctx.catalog_complete,true);assert.equal(canonicalCardName('A—B'),'a - b');});

test('Lua imports preserve source and reject non-Lua, malformed UTF-8, compiled bytecode and oversized files',async()=>{
 const source='-- test\nreport("notice","hello")\n';
 assert.equal(await readDeckLuaFile(new File([source],'Rules.LUA')),source);
 assert.equal(await readDeckLuaFile(new File(['\ufeff'+source],'rules.lua')),source);
 for(const file of [new File([source],'rules.json'),new File([new Uint8Array([255,254])],'rules.lua'),new File([new Uint8Array([27,76,117,97])],'compiled.lua'),new File(['x'.repeat(30001)],'large.lua')])await assert.rejects(()=>readDeckLuaFile(file));
});

test('Lua reports work with restricted Wasmoon engine and deck data',async()=>{
 const vm=await new LuaFactory().createEngine({injectObjects:false,enableProxy:false});const reports=[];
 try{vm.global.set('report',(severity,message)=>reports.push([severity,message]));await vm.doString('deck={entries={{quantity=4}}}; os=nil; io=nil; package=nil; debug=nil; require=nil; if deck.entries[1].quantity>3 then report("error","too many copies") end');assert.deepEqual(reports,[['error','too many copies']]);}finally{vm.global.close();}
});

test('Lua rules reject new errors while allowing an incomplete deck to be repaired',()=>{
 const valid={status:'valid',notices:[]},incomplete={status:'invalid',notices:[{severity:'error',message:'At least 60 cards'}]},extra={status:'invalid',notices:[...incomplete.notices,{severity:'error',message:'Too many copies'}]};
 assert.match(deckEditBlockReason(valid,extra),/Too many copies/);
 assert.match(deckEditBlockReason(incomplete,extra),/Too many copies/);
 assert.equal(deckEditBlockReason(incomplete,incomplete),undefined);
 assert.equal(deckEditBlockReason(incomplete,valid),undefined);
 assert.match(deckEditBlockReason(valid,{status:'error',notices:[],error:'Syntax error'}),/Syntax error/);
});

test('explicit hard constraints block additions even in a deck with existing errors',()=>{
 const before={status:'invalid',notices:[{severity:'error',message:'incomplete'}]};
 const after={status:'invalid',notices:[{severity:'error',message:'copy limit',blocking:true}]};
 assert.equal(deckEditBlockReason(before,after),'copy limit');
});
