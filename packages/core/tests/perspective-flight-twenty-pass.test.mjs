import test from 'node:test';import assert from 'node:assert/strict';
import {makeFreeTableProjection,createFreeTableCamera,lookFreeTableCamera,dollyFreeTableCamera,projectTablePoint3D} from '../../../apps/web/src/lib/tableCameraProjection.ts';
import {containProjectedFlight,visibleFlightPolygon,physicalFlick} from '../../../apps/web/src/lib/flightContainment.ts';
import {tablePolygon,insideTable,screenPolygon} from '../../../apps/web/src/lib/tableEdge.ts';
for(let pass=0;pass<20;pass++)test('physical throw boundary and aim pass '+(pass+1),()=>{
 const w=1280,h=900,table=tablePolygon(w/2,h/2,380),bounds={left:20,top:20,right:w-20,bottom:h-20},r=6+pass%5;
 const view=lookFreeTableCamera(createFreeTableCamera(w,h,.42+pass*.04),(pass%5-2)*11,0),p=makeFreeTableProjection(view),z=20+pass*2;
 const poly=visibleFlightPolygon(p,bounds,table,z,r);assert.ok(poly.length>=3);
 const body={position:{x:640,y:450,z},velocity:{x:Math.cos(pass)*490,y:Math.sin(pass)*490,z:0}};
 for(let i=0;i<180;i++){body.position.x+=body.velocity.x/120;body.position.y+=body.velocity.y/120;containProjectedFlight(body,p,bounds,table,r,r,h,0,1/120);const point={x:body.position.x,y:h-body.position.y};assert.ok(insideTable(point,table,r-.01));const q=projectTablePoint3D(p,point.x,point.y,z);assert.ok(q.x>=bounds.left-.01&&q.x<=bounds.right+.01&&q.y>=bounds.top-.01&&q.y<=bounds.bottom+.01);}
 const aim=physicalFlick(p,640,450,40,20,z);assert.ok(Math.abs(Math.hypot(aim.dx,aim.dy)-Math.hypot(40,20))<1e-7);
 const slow=dollyFreeTableCamera(view,1.2),fast=dollyFreeTableCamera(view,1.2,100);assert.ok(Math.abs(Math.hypot(...slow.eye.map((v,i)=>v-view.eye[i]))/Math.hypot(...fast.eye.map((v,i)=>v-view.eye[i]))-.25)<1e-8);
 const flat={position:{x:2000,y:400,z},velocity:{x:600,y:0,z:0}};containProjectedFlight(flat,undefined,bounds,table,r,r,h,0,1/60);assert.ok(insideTable({x:flat.position.x,y:h-flat.position.y},table,r-.01));
});
