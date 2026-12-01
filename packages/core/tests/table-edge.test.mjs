import test from 'node:test';
import assert from 'node:assert/strict';
import {tablePolygon,insideTable,containTablePoint,softTableBoundary} from '../../../apps/web/src/lib/tableEdge.ts';
import {readFileSync} from 'node:fs';
const p=tablePolygon(200,200,150);
test('physical 12-sided table rejects floor and retains footprint',()=>{
 assert.equal(p.length,12);assert.ok(insideTable({x:200,y:200},p));
 assert.ok(!insideTable({x:20,y:20},p));
 assert.ok(insideTable(containTablePoint({x:20,y:20},p,8),p,8));
});
test('soft rolling edge reduces outward speed and keeps body on table',()=>{
 const b={position:{x:200,y:49,z:10},velocity:{x:0,y:-500,z:0}};
 softTableBoundary(b,p,10,400,1/60);
 assert.ok(insideTable({x:b.position.x,y:400-b.position.y},p,10));
 assert.ok(b.velocity.y>=0&&b.velocity.y<500);
});
test('settings gear has a nonemissive idle state',()=>{
 const src=readFileSync(new URL('../../../apps/web/src/components/EngravedMedallions.ts',import.meta.url),'utf8');
 assert.match(src,/if\(kind==='settings'&&!hover\)/);
});
