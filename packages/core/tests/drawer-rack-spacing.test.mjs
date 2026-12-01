import test from 'node:test';
import assert from 'node:assert/strict';
import {diceRackLocations,DICE_SOURCE_RACK_SCALE,DICE_RACK_LABEL_OFFSET,DICE_RACK_LABEL_HEIGHT} from '../../../apps/web/src/lib/diceCoordinates.ts';
import {rightBookDock} from '../../../apps/web/src/lib/bookDrawerPlacement.ts';
test('the four paired rows evenly divide the coin-to-deckbox clearance',()=>{
 const top=-96,dock=rightBookDock(320,top,194,62,top+68+3*39+19+7.5);
 const bottom=dock.y-dock.height*1.06/2,coinBottom=top+25+18+8.8;
 const rows=diceRackLocations(320,top,bottom).filter((_,i)=>i%2===0);
 const dieTop=14*DICE_SOURCE_RACK_SCALE,labelBottom=DICE_RACK_LABEL_OFFSET+DICE_RACK_LABEL_HEIGHT/2;
 const gaps=[rows[0].y-dieTop-coinBottom,...rows.slice(1).map((r,i)=>r.y-dieTop-(rows[i].y+labelBottom)),bottom-(rows[3].y+labelBottom)];
 assert.ok(gaps[0]>=0);for(const g of gaps)assert.ok(Math.abs(g-gaps[0])<1e-8);
});