import type {CatalogCard} from './tcgCatalog.ts';
export type LorcanaTemplate='character'|'action'|'song'|'item'|'location'|'other';
export type Zone=readonly [number,number,number,number];
type Layout={cost:Zone;name:Zone;classification:Zone;rules:Zone;footer:Zone;stats?:Zone;lore?:Zone;movement?:Zone};
const portrait={cost:[4,3.5,15,12],name:[5,53,90,9],classification:[5,62,90,4],rules:[5,66,90,20],footer:[5,87.5,90,5]} as const;
export const STARLIGHT_TEMPLATES:Record<LorcanaTemplate,Layout>={
 character:{...portrait,name:[5,52.5,60,9],stats:[66,51.5,30,10.5],rules:[5,66,81,20],lore:[87,66,9,20]},
 action:{...portrait},song:{...portrait},item:{...portrait},
 location:{cost:[83,4,13,17],name:[17,48,66,15],classification:[5,64,90,5],rules:[5,69,82,16],footer:[5,86,90,6],stats:[82,49,13,15],movement:[5,48,13,15],lore:[87,69,9,16]},
 other:{cost:[80,3,15,12],name:[5,3,73,13],classification:[5,57,90,7],rules:[5,65,90,20],footer:[5,86,90,6],stats:[5,47,90,9]}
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
