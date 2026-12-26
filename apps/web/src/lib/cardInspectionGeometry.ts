/** Keep a true rotated card footprint inside the inspection viewport while
 * making every allowed tabletop scale visibly distinct, including large
 * cards. The inspection lens compresses scale, not the actual game state. */
export function cardInspectionGeometry(rotation:number,scale:number){
 const angle=Number.isFinite(rotation)?rotation:0;
 const size=Number.isFinite(scale)?Math.max(.5,Math.min(7,scale)):1;
 const radians=angle*Math.PI/180,cos=Math.abs(Math.cos(radians)),sin=Math.abs(Math.sin(radians));
 return {rotation:angle,width:62*cos+88*sin,height:88*cos+62*sin,fit:size/(size+.025)};
}
