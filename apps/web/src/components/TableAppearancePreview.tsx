import {useId,useMemo,type KeyboardEvent} from 'react';
import {BOARD_CENTER,BOARD_W,TABLE_APOTHEM,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,tcgMatOrigin,tcgMatCells,tcgMatLocal,viewerTableRotation} from '@seneternal/core';
import {materialPreviewColor,materialPreviewImage,type TableMaterialId,type TableMaterials} from '../lib/tableMaterials';
import {EMERALD_FELT_REFERENCE_URL} from '../lib/emeraldFeltReference';
import {GRAY_FELT_REFERENCE_URL} from '../lib/grayFeltReference';

type Surface=keyof TableMaterials;
const surfaces:Surface[]=['floor','rim','table'];
const names:Record<Surface,string>={floor:'Floor',rim:'Rim',table:'Table'};
const cloth=['#42555d','#485b4c','#5b5140','#59484c'];
const radius=TABLE_APOTHEM/Math.cos(Math.PI/12);
// Frame the tabletop itself, with just enough floor for the rim, shadow
// and floor-material selection. Preserve the full table at every rotation.
const previewHalf=TABLE_APOTHEM+52;
const previewStart=BOARD_CENTER-previewHalf,previewSize=previewHalf*2;
const previewViewBox=[previewStart,previewStart,previewSize,previewSize].join(' ');
const polygon=(scale:number)=>Array.from({length:12},(_,i)=>{
 const a=i*Math.PI/6-Math.PI/2-Math.PI/12;
 return (BOARD_CENTER+radius*scale*Math.cos(a))+','+(BOARD_CENTER+radius*scale*Math.sin(a));
}).join(' ');
const outer=polygon(1),rim=polygon(.991),felt=polygon(.972);
function previewImage(id:TableMaterialId,custom:string|null){
 if(id==='custom-pattern'&&custom)return custom;
 if(id==='emerald-felt-tile')return EMERALD_FELT_REFERENCE_URL;
 if(id==='gray-felt-tile')return GRAY_FELT_REFERENCE_URL;
 return materialPreviewImage(id==='custom-pattern'?'slate':id);
}
function tileSize(id:TableMaterialId){
 if(id==='custom-pattern')return 360;
 if(id==='gray-felt-tile')return 240;
 if(id==='emerald-felt-tile')return 320;
 if(['walnut','oak','mahogany','wood'].some(wood=>id.includes(wood)))return 910;
 if(id==='slate'||id==='marble')return 1040;
 if(id.includes('slate')||id.includes('marble'))return 860;
 if(id.startsWith('brushed-'))return 670;
 return id.includes('felt')?240:720;
}
interface Props{
 materials:TableMaterials;customFloor:string|null;activeSurface:Surface;
 onSelectSurface?:(surface:Surface)=>void;seat:number;showMats:boolean;previewLabel?:string;
}
/** A small SVG composition uses the same table geometry and generated
 * material swatches as the game. No second Pixi/WebGL renderer or ticker. */
export default function TableAppearancePreview({materials,customFloor,activeSurface,onSelectSurface,seat,showMats,previewLabel}:Props){
 const id='room'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const tiles=useMemo(()=>surfaces.map(surface=>{
   const chosen=materials[surface];
   const material=chosen==='custom-pattern'&&!customFloor?'slate':chosen;
   return {surface,material,image:previewImage(material,customFloor),size:tileSize(material),color:materialPreviewColor(material)};
 }),[materials,customFloor]);
 const mats=useMemo(()=>Array.from({length:12},(_,index)=>{
   const origin=tcgMatOrigin(index);
   const cells=tcgMatCells(index).map(cell=>({...cell,local:tcgMatLocal(cell.x,cell.y,index)}));
   return {index,origin,cells};
 }),[]);
 const select=(surface:Surface)=>onSelectSurface?.(surface);
 const key=(event:KeyboardEvent<SVGElement>,surface:Surface)=>{
   if(event.key==='Enter'||event.key===' '){event.preventDefault();select(surface);}
 };
 const target=(surface:Surface)=>onSelectSurface?{
   role:'button',tabIndex:0,'aria-label':'Select '+names[surface]+' material',
   'aria-pressed':activeSurface===surface,className:'table-preview-target',
   onClick:()=>select(surface),onKeyDown:(event:KeyboardEvent<SVGElement>)=>key(event,surface)
 }:{};
 const fill=(surface:Surface)=>'url(#'+id+'-'+surface+')';
 const rotation=viewerTableRotation(seat)*180/Math.PI;
 return <section className="mat-editor-pane mat-preview-pane table-appearance-preview" aria-label="Live Table Preview">
   <div className="mat-pane-bar"><h3>Live Table Preview</h3><span>{previewLabel?'Preview':'Current finishes'}</span></div>
   <svg className="mat-live-svg table-preview-square" viewBox={previewViewBox} preserveAspectRatio="xMidYMid meet" role="group"
      aria-label="Table, wooden rim and surrounding floor">
     <defs>
       {tiles.map(tile=><pattern key={tile.surface} id={id+'-'+tile.surface} width={tile.size} height={tile.size} patternUnits="userSpaceOnUse">
         <rect width={tile.size} height={tile.size} fill={tile.color}/>
         <image href={tile.image} width={tile.size} height={tile.size} preserveAspectRatio="xMidYMid slice"/>
       </pattern>)}
       <radialGradient id={id+'-shade'} cx=".45" cy=".35" r=".72">
         <stop offset="0" stopColor="#fff4ce" stopOpacity=".12"/>
         <stop offset=".65" stopColor="#08100b" stopOpacity="0"/>
         <stop offset="1" stopColor="#030907" stopOpacity=".34"/>
       </radialGradient>
     </defs>
     <rect width={BOARD_W} height={BOARD_W} fill={fill('floor')} {...target('floor')}/>
     <g transform={'rotate('+rotation+' '+BOARD_CENTER+' '+BOARD_CENTER+')'}>
       <polygon points={outer} transform="translate(0 45)" fill="#070908" opacity=".65" pointerEvents="none"/>
       <polygon points={outer} fill="#1c1510" stroke="#0c100e" strokeWidth="20" pointerEvents="none"/>
       <polygon points={rim} fill={fill('rim')} stroke="#a78b57" strokeWidth="6" {...target('rim')}/>
       <polygon points={felt} fill={fill('table')} stroke="#28261c" strokeWidth="9" {...target('table')}/>
       <polygon points={outer} fill={'url(#'+id+'-shade)'} pointerEvents="none"/>
       {showMats&&mats.map(mat=><g key={mat.index} transform={'translate('+mat.origin.x+' '+mat.origin.y+') rotate('+mat.origin.angle*180/Math.PI+')'} pointerEvents="none">
         <rect x={-TCG_MAT_WIDTH/2-8} y={-TCG_MAT_HEIGHT/2-8} width={TCG_MAT_WIDTH+16} height={TCG_MAT_HEIGHT+16} rx="12" fill="#161b19" stroke={mat.index===seat?'#d6bc86':'#aaa18a'} strokeWidth="7"/>
         {mat.cells.map(cell=><rect key={cell.row+':'+cell.column}
           x={cell.local.x-cell.width/2} y={cell.local.y-cell.height/2}
           width={cell.width} height={cell.height} rx="8"
           fill={cell.column===1?cloth[cell.row]:'#3a413c'} stroke="#1b211d" strokeWidth="4"/>)}
       </g>)}
       {activeSurface!=='floor'&&<polygon className="table-preview-selection" points={activeSurface==='rim'?rim:felt}/>}
     </g>
     {activeSurface==='floor'&&<rect x={previewStart+12} y={previewStart+12} width={previewSize-24} height={previewSize-24} className="table-preview-selection"/>}
   </svg>
   <div className="mat-pane-bar mat-preview-hint">{previewLabel??(onSelectSurface?'Select a Surface to Customize':'Current Table and Floor')}</div>
 </section>;
}
