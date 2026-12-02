import type {CatalogCard} from './tcgCatalog.ts';
export type LorcanaTemplate='character'|'action'|'song'|'item'|'location'|'other';
export type Zone=readonly [number,number,number,number];
type Layout={cost:Zone;name:Zone;classification:Zone;crest:Zone;rules:Zone;footer:Zone;stats?:Zone;lore?:Zone;movement?:Zone};
const portrait={cost:[2.5,2.45,16.5,11.7857142857],name:[5,53.3,90,9],classification:[5,62.9,90,4.5],crest:[5.3,62.5,12.7,5.3],rules:[6,68,88,18.5],footer:[5,87.5,90,5]} as const;
export const STARLIGHT_TEMPLATES:Record<LorcanaTemplate,Layout>={
 character:{...portrait,name:[6,53.3,62,9],stats:[71.5,53.3,24,10.3],rules:[6,68,81,18.5],lore:[87.5,68,8,18.5]},
 action:{...portrait},song:{...portrait},item:{...portrait},
 location:{cost:[81.5,2.5,13,17],name:[17,48,66,15],classification:[5,64,90,5],crest:[5.3,63.7,12.7,5.6],rules:[5,69,82,16],footer:[5,86,90,6],stats:[82,49,13,15],movement:[5,48,13,15],lore:[87,69,9,16]},
 other:{cost:[80,3,15,12],name:[5,3,73,13],classification:[5,57,90,7],crest:[5.3,57,12.7,7],rules:[5,65,90,20],footer:[5,86,90,6],stats:[5,47,90,9]}
};
export function starlightTemplate(card:Pick<CatalogCard,'game'|'type'|'types'>):LorcanaTemplate{
 if(card.game!=='lorcana')return 'other';
 const types=[card.type,...card.types].join(' ').toLowerCase();
 for(const kind of ['location','character','song','item','action'] as const)if(new RegExp('\\b'+kind+'\\b').test(types))return kind;
 return 'other';
}
export function starlightFrame(width:number,height:number,aspect:number){
 const ratio=aspect>0?aspect:5/7;
 const w=Math.min(width,height*ratio),h=w/ratio;
 return {left:(width-w)/2,top:(height-h)/2,width:w,height:h};
}

export function emblemDigitLayout(kind:'cost'|'strength'|'willpower'|'lore'|'movement',value:string,inkable=false){
 const y=kind==='cost'?50:kind==='willpower'?46:kind==='movement'?50:50.5;
 const single=kind==='movement'?38:kind==='cost'?43:46;
 return {x:50,y,size:value.length>2?22:value.length>1?(kind==='cost'?31:32):single,weight:kind==='cost'?300:500};
}

// Badge coordinates are normalized to the actual fitted card image.
export function costBadgeFrame(frame:{left:number;top:number;width:number;height:number},zone:Zone){
 const w=zone[2]*frame.width/100,h=zone[3]*frame.height/100,size=Math.min(w,h);
 return {left:frame.left+zone[0]*frame.width/100+(w-size)/2,top:frame.top+zone[1]*frame.height/100+(h-size)/2,size};
}

// Match the same fitted image and location rotation as StarlightCard, expressed
// in tile-width units (100 x 140). The artwork window itself stays uniform.
export function costWaterPocket(kind:LorcanaTemplate,imageAspect:number){
 const landscape=kind==='location',ratio=imageAspect>0?imageAspect:landscape?7/5:5/7;
 const frame=starlightFrame(100,140,ratio);
 const rotate=landscape&&imageAspect>0&&imageAspect<1;
 const local=rotate?{left:0,top:0,width:frame.height,height:frame.width}:{left:0,top:0,width:frame.width,height:frame.height};
 const badge=costBadgeFrame(local,STARLIGHT_TEMPLATES[kind].cost);
 const bx=badge.left+badge.size/2,by=badge.top+badge.size/2;
 const x=rotate?frame.left+frame.width-by:frame.left+bx;
 const y=rotate?frame.top+bx:frame.top+by;
 return {x,y:y/1.4,inner:badge.size/2+2.5,outer:badge.size/2+6.5};
}
