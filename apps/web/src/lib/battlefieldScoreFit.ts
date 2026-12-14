import {makeLockedBattleProjection,projectTablePoint3D,unprojectTablePoint} from './tableCameraProjection.ts';
import {SCORE_ORB_RADIUS,SCORE_ORB_CENTER_Z,SCORE_ORB_MIN_RADIUS_PX,SCORE_PLINTH_HALF_DEPTH,DUEL_WALL_DEPTH} from './scoreOrbDimensions.ts';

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
 // A single continuous face-to-face field. Start at the physical backs
 // of the home counters, not their elevated projected silhouettes. Keep
 // the wall touching both back edges even on a narrow width-limited screen.
 // Fit both the raster source and the final projected physical envelope.
 // Never equalize the distant and near projected heights: the five duel
 // references prioritize the viewer's foreground and receding opponent.
 if(equalSides&&near.length===1&&far.length===1){
  const top=Math.min(26,h*.04),bottom=Math.min(54,h*.08),side=Math.min(24,w*.05);
  const half=matWidth/2+sideReach+32;
  const halfWall=DUEL_WALL_DEPTH/2;
  // Both mats have the SAME physical width and scale. Their matching
  // left/right edges are therefore collinear in the source plane and
  // converge to one common distant vanishing point after projection.
  // The viewer is naturally larger because of camera distance, not an
  // independently enlarged rectangle with a disconnected silhouette.
  const pair=(s:number)=>{
   const centerOffset=halfWall+(2*SCORE_PLINTH_HALF_DEPTH+matHalf)*s;
   const outerOffset=centerOffset+matHalf*s;
   let l=h*.22,r=h*.78;
   for(let i=0;i<30;i++){
    const y=(l+r)/2;
    if(at(cx,y+outerOffset).y+at(cx,y-outerOffset).y<h+top-bottom)l=y;else r=y;
   }
   const wallY=(l+r)/2;
   const own={seat:near[0],x:cx,y:wallY+centerOffset,scale:s,enemy:false};
   const other={seat:far[0],x:cx,y:wallY-centerOffset,scale:s,enemy:true};
   const fits=[own,other].every(m=>{
    for(const x of [cx-half*s,cx+half*s]){
     for(const y of [m.y-(matHalf+12)*s,m.y+(matHalf+12)*s]){
      const q=at(x,y);
      if(x<2||x>w-2||y<2||y>h-2||q.x<side||q.x>w-side||q.y<top||q.y>h-bottom||depth(y,0)<=0)return false;
     }
    }
    const ball=orb(m.y+(m.enemy?1:-1)*orbOffset*s,s);
    return ball.top>=0&&ball.bottom<=h&&ball.radius<=w/2-side;
   });
   return {wallY,own,other,fits};
  };
  let lo=0,hi=h/matHeight;
  for(let i=0;i<35;i++){const s=(lo+hi)/2;if(pair(s).fits)lo=s;else hi=s;}
  const q=pair(lo);
  return {mats:[q.own,q.other],dividerY:at(cx,q.wallY).y,dividerPlaneY:q.wallY,baseScale:battleBaseScale(h,matHeight)};
 }
 // Anchor the local team's outer edge to the very bottom. Width-limited
 // screens move the divider down to the actual counter silhouette instead
 // of leaving a dead gap in front of the player.
 const own=maximize(near,false,h,h/2);
 const divider=Math.max(h/2,Math.min(h-1,own.edge));
 const opposing=maximize(far,true,divider,0);
 return {mats:[...own.mats,...opposing.mats],dividerY:divider,dividerPlaneY:plane(divider),baseScale:battleBaseScale(h,matHeight)};
}

/** Keep the full single-opponent fit as the zoom floor, and restore its
 * exact center when returning to the floor. */
export function boundDuelCamera(camera:{zoom:number;panX:number;panY:number},minimum:number,width:number,height:number){
 const zoom=Math.max(minimum,Math.min(Math.max(48,minimum*4),Number.isFinite(camera.zoom)?camera.zoom:minimum));
 const factor=zoom/minimum;
 const clamp=(v:number,limit:number)=>Math.max(-limit,Math.min(limit,Number.isFinite(v)?v:0));
 return {zoom,panX:factor<=1?0:clamp(camera.panX,width*(factor-1)/2),panY:factor<=1?0:clamp(camera.panY,height*(factor-1)/2)};
}
