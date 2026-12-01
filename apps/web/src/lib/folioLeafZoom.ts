export type FolioSide='left'|'right';
export type FolioRect={x:number;y:number;width:number;height:number};
/** Uniformly scale the selected physical leaf to the entire usable viewport.
 * No crop, stretch or layout change. The same leaf stays mounted. */
export function fitFolioLeaf(leaf:FolioRect,viewport:FolioRect){
 if(![leaf.x,leaf.y,leaf.width,leaf.height,viewport.x,viewport.y,viewport.width,viewport.height].every(Number.isFinite)||leaf.width<=0||leaf.height<=0||viewport.width<=0||viewport.height<=0)return null;
 const scale=Math.min(viewport.width/leaf.width,viewport.height/leaf.height);
 return {scale,x:viewport.x+(viewport.width-leaf.width*scale)/2-leaf.x*scale,
 y:viewport.y+(viewport.height-leaf.height*scale)/2-leaf.y*scale};
}
