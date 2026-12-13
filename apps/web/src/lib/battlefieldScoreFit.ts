import {makeLockedBattleProjection,projectTablePoint3D,unprojectTablePoint} from './tableCameraProjection.ts';
import {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z,SCORE_ORB_MIN_RADIUS_PX,SCORE_PLINTH_HALF_DEPTH} from './scoreOrbDimensions.ts';

export type BattleMatFit={seat:number;x:number;y:number;scale:number;enemy:boolean};
export const battleBaseScale=(height:number,matHeight:number)=>Math.max(1,height)/(2*matHeight);

/** Fit in the real locked-perspective projection, not the overhead rectangle.
 * Coordinates are in the unprojected CSS plane at the initial camera fit.
 * Each side retains uniform mat proportions; only whole-mat size changes. */
export function fitScoreBattlefield(width:number,height:number,near:readonly number[],far:readonly number[],matWidth:number,matHeight:number,sideReach:number,equalSides=near.length===1&&far.length===1){
 const w=Math.max(100,width),h=Math.max(100,height),cx=w/2;
 const p=makeLockedBattleProjection(w,h,equalSides),m=p.matrix3D;
 const at=(x:number,y:number,z=0)=>projectTablePoint3D(p,x,y,z);
 const plane=(y:number)=>unprojectTablePoint(p,cx,y).y;
 const depth=(y:number,z:number)=>m[7]*y+m[11]*z+m[15];
 const orb=(y:number,s:number)=>{
  const naturalZ=(SCORE_ORB_CENTER_Z+2)*s;
  const natural=SCORE_ORB_RADIUS*s*p.pose.zoom/Math.max(.01,depth(y,naturalZ));
  const mag=Math.max(1,Math.min(12,SCORE_ORB_MIN_RADIUS_PX/Math.max(.01,natural)));
  const z=naturalZ+(mag-1)*SCORE_ORB_RADIUS*s;
  const radius=SCORE_ORB_RADIUS*s*mag*p.pose.zoom/Math.max(.01,depth(y,z));
  const cy=at(cx,y,z).y;
  return {top:cy-radius,bottom:cy+radius,radius,z};
 };
 const gap=3,matHalf=matHeight/2,orbOffset=matHalf+SCORE_PLINTH_HALF_DEPTH;
 const pack=(seats:readonly number[],enemy:boolean,columns:number,s:number,start:number)=>{
  const mats:BattleMatFit[]=[];let boundary=start,valid=true;
  for(let i=0;i<seats.length;i+=columns){
   const row=seats.slice(i,i+columns);
   let center:number,ball:ReturnType<typeof orb>;
   if(!enemy){
    center=plane(boundary)-matHalf*s;ball=orb(center-orbOffset*s,s);
   }else{
    // Solve the raised sphere's lower silhouette against the divider or
    // the previous row, accounting for foreshortening and minimum size.
    let lo=plane(boundary)-h,hi=plane(boundary)+h;
    for(let k=0;k<42;k++){const mid=(lo+hi)/2;if(orb(mid,s).bottom<boundary)lo=mid;else hi=mid;}
    const y=(lo+hi)/2;center=y-orbOffset*s;ball=orb(y,s);
   }
   const nearEdge=center+matHalf*s,farEdge=center-matHalf*s;
   const unit=Math.abs(at(cx+1,nearEdge).x-cx);
   const orbY=center+(enemy?1:-1)*orbOffset*s;
   const orbUnit=Math.abs(at(cx+1,orbY,ball.z).x-cx);
   const half=(matWidth/2+sideReach)*s;
   const pitch=Math.max(2*half+gap/Math.max(.01,unit),(2*ball.radius+gap)/Math.max(.01,orbUnit));
   const halfSpan=(row.length-1)*pitch/2+half;
   const orbSpan=(row.length-1)*pitch/2*orbUnit+ball.radius;
   if(halfSpan*unit>w/2-3||orbSpan>w/2-2||depth(nearEdge,0)<=0||depth(orbY,ball.z)<=0||!Number.isFinite(center+ball.top+ball.bottom))valid=false;
   row.forEach((seat,j)=>mats.push({seat,x:cx+(j-(row.length-1)/2)*pitch,y:center,scale:s,enemy}));
   boundary=enemy?at(cx,farEdge).y-gap:ball.top-gap;
  }
  return {mats,valid,edge:boundary+gap};
 };
 const maximize=(seats:readonly number[],enemy:boolean,start:number,limit:number)=>{
  if(!seats.length)return {mats:[] as BattleMatFit[],edge:start,scale:0};
  let best:{mats:BattleMatFit[];edge:number;scale:number}|null=null;
  for(let cols=1;cols<=seats.length;cols++){
   let lo=0,hi=Math.max(w,h)/Math.min(matWidth,matHeight)*2;
   for(let k=0;k<40;k++){
    const s=(lo+hi)/2,r=pack(seats,enemy,cols,s,start);
    if(r.valid&&r.edge>=limit)lo=s;else hi=s;
   }
   if(lo>0&&(!best||lo>best.scale)){const r=pack(seats,enemy,cols,lo,start);best={mats:r.mats,edge:r.edge,scale:lo};}
  }
  return best??{mats:[] as BattleMatFit[],edge:start,scale:0};
 };
 // One-on-one: maximize a shared *projected* mat height, not a shared
 // world scale. A real angled lens makes distant objects appear smaller,
 // so fit each uniform mat in its own unprojected interval. Outer edges
 // stay flush and the two home score silhouettes meet at the divider.
 if(equalSides&&near.length===1&&far.length===1){
  // Leave only enough clearance for the stitched binding and fixed
  // controls at the outer edge. Reserve a narrow space for the stone wall.
  const margin=Math.min(12,h*.025),wallGap=6;
  const pair=(visibleHeight:number)=>{
   const ownTop=plane(h-margin-visibleHeight),ownBottom=plane(h-margin);
   const enemyTop=plane(margin),enemyBottom=plane(margin+visibleHeight);
   const a=(ownBottom-ownTop)/matHeight,b=(enemyBottom-enemyTop)/matHeight;
   const ay=(ownTop+ownBottom)/2,by=(enemyTop+enemyBottom)/2;
   const own=orb(ay-orbOffset*a,a),other=orb(by+orbOffset*b,b);
   const half=matWidth/2+sideReach+12;
   const extent=(s:number,y:number)=>Math.abs(at(cx+half*s,y).x-cx);
   const width=Math.max(extent(a,ownTop),extent(a,ownBottom),extent(b,enemyTop),extent(b,enemyBottom),own.radius,other.radius);
   return {a,b,ay,by,own,other,width};
  };
  let lo=0,hi=h/2;
  for(let i=0;i<48;i++){
   const t=(lo+hi)/2,q=pair(t);
   if(q.own.top>=q.other.bottom+wallGap&&q.width<=w/2-margin)lo=t;else hi=t;
  }
  const q=pair(lo);
  const divider=(q.own.top+q.other.bottom)/2;
  return {mats:[{seat:near[0],x:cx,y:q.ay,scale:q.a,enemy:false},
   {seat:far[0],x:cx,y:q.by,scale:q.b,enemy:true}],
   dividerY:divider,dividerPlaneY:plane(divider),baseScale:battleBaseScale(h,matHeight)};
 }
 // Anchor the local team's outer edge to the very bottom. Width-limited
 // screens move the divider down to the actual counter silhouette instead
 // of leaving a dead gap in front of the player.
 const own=maximize(near,false,h,h/2);
 const divider=Math.max(h/2,Math.min(h-1,own.edge));
 const opposing=maximize(far,true,divider,0);
 return {mats:[...own.mats,...opposing.mats],dividerY:divider,dividerPlaneY:plane(divider),baseScale:battleBaseScale(h,matHeight)};
}
