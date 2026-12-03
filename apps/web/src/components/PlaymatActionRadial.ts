import {Container,Graphics,Sprite,Text,Polygon,Rectangle} from 'pixi.js';
import {physicalControlTexture} from './PhysicalPlaymatControl';
import {drawerPalette} from './RealisticSideDrawer';
import {RADIAL_ACTIONS,RADIAL_CATEGORIES,type RadialAction} from '../lib/radialWheel';
import type {RadialPlacement,TableRadialAction} from '../lib/radialPlacement';

/** Native Pixi radial: a real child of the player's playmat container.
 * It inherits the exact same transform, pan, redraw and rotation as cards/dice.
 * No HTML position projection or DOM camera-follow animation is involved. */
export type RadialMovement={placement:RadialPlacement;screenToParent:(x:number,y:number)=>{x:number;y:number};drop:(x:number,y:number,collapsed:boolean)=>{position:{x:number;y:number};placement:RadialPlacement};fit?:(home:{x:number;y:number},radius:number,docked:boolean,collapsed:boolean)=>{x:number;y:number;scale:number};onChange:(placement:RadialPlacement)=>void;onDockChange?:(docked:boolean)=>void;onTableAction:(action:TableRadialAction)=>void;onSettings:()=>void;isMuted?:()=>boolean;isPaused?:()=>boolean;isChatOpen?:()=>boolean;hubRadius?:number;followViewport?:boolean;positionLocked?:boolean};
export function makePlaymatRadial(
 x:number,y:number,matWidth:number,
 choose:(action:RadialAction)=>void,
 onExpansion:(expanded:boolean)=>void,
 getSelectionLabel:()=>string,
 finish='walnut',
 onControlDown:(pointerId:number)=>void=()=>{},
 movement?:RadialMovement
):Container{
 const wheel=new Container();
 wheel.position.set(x,y);
 wheel.label='playmat-action-radial';
 wheel.eventMode='static';
 wheel.sortableChildren=true;
 const radius=matWidth*.15;
 const hubRadius=Math.min(radius*.32,movement?.hubRadius??radius*.32);
 const innerStart=hubRadius+radius*.015;
 const innerLabelRadius=(innerStart+radius*.61)/2;
 let collapsed=movement?.placement.collapsed??false;
 let docked=movement?.placement.docked??true;
 let placement=movement?.placement;
 let clickTimer:number|undefined;
 let frame=0;
 let edgeFrame=0;
 let home={x,y};
 let edgeCompletion:(()=>void)|undefined;
 let topPanel:Container|undefined;
 const topLabels:Text[]=[];
 const ghost=new Graphics().circle(0,0,radius*.99).stroke({color:0x81eaff,width:radius*.025,alpha:.6}).circle(0,0,radius*1.04).stroke({color:0x89d9ff,width:radius*.04,alpha:.13});ghost.eventMode='none';ghost.visible=false;ghost.zIndex=999;wheel.addChild(ghost);
 let press:{id:number;x:number;y:number;dx:number;dy:number;held:boolean;initialX:number;initialY:number}|null=null;
 let activeCategory=1;
 let upperHover='';
 let upperPress:{id:number;key:string;x:number;y:number}|null=null;
 let holdTimer:number|undefined;
 const children:Container[]=[];
 const descriptions:Record<RadialAction,string>={'rotate-cw':'Rotate clockwise 45°','tap-toggle':'Tap / Untap','rotate-ccw':'Rotate counterclockwise 45°',shuffle:'Shuffle stack',flip:'Flip card',reveal:'Reveal card','scale-smaller':'Decrease size','scale-original':'Restore original size','scale-bigger':'Increase size'};
 const tooltip=new Container();tooltip.label='radial-tooltip';tooltip.eventMode='none';tooltip.zIndex=1000;tooltip.visible=false;wheel.addChild(tooltip);
 const hide=()=>{tooltip.visible=false;};
 const show=(name:string,x:number,y:number)=>{
   tooltip.removeChildren().forEach(child=>child.destroy({children:true}));
   const text=txt(name,0,0,Math.max(9,radius*.095));
   const width=text.width+12,height=text.height+8;
   tooltip.addChild(new Graphics().roundRect(-width/2,-height/2,width,height,4).fill(0x15100d).stroke({color:0xd6b87f,width:.7}),text);
   tooltip.position.set(x,y);tooltip.visible=true;
 };
 const bind=(node:Container,name:string,x:number,y:number)=>{node.on('pointerover',()=>show(name,x,y));node.on('pointerout',hide);node.on('pointerupoutside',hide);node.on('pointercancel',hide);};
 const palette=drawerPalette(finish);
 const rgb=(hex:string)=>parseInt(hex.slice(1),16);
 const mix=(a:number,b:number,t:number)=>{
   const channel=(shift:number)=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);
   return (channel(16)<<16)|(channel(8)<<8)|channel(0);
 };
 const sector=(inner:number,outer:number,start:number,end:number,color:number,stroke:number)=>{
   const g=new Graphics();
   const angle=(deg:number)=>((deg-90)*Math.PI/180);
   const p=(r:number,deg:number)=>({x:Math.cos(angle(deg))*r,y:Math.sin(angle(deg))*r});
   const a=p(inner,start);
   g.moveTo(a.x,a.y);
   const steps=Math.max(8,Math.ceil((end-start)/3));
   for(let i=0;i<=steps;i++){const q=p(outer,start+(end-start)*i/steps);g.lineTo(q.x,q.y);}
   for(let i=steps;i>=0;i--){const q=p(inner,start+(end-start)*i/steps);g.lineTo(q.x,q.y);}
   g.closePath().fill(color).stroke({color:stroke,width:Math.max(.5,radius*.008)});
   const points:number[]=[];for(let i=0;i<=steps;i++){const q=p(outer,start+(end-start)*i/steps);points.push(q.x,q.y);}for(let i=steps;i>=0;i--){const q=p(inner,start+(end-start)*i/steps);points.push(q.x,q.y);}g.hitArea=new Polygon(points);
   return g;
 };
 // Individual machined wedge keys: stationary socket, metal bevel,
 // recessed hardwood/enamel face and thin shadowed seams.
 const key=(inner:number,outer:number,start:number,end:number,active:boolean)=>{
   const depth=outer-inner, gap=1.25;
   const dark=rgb(palette.deep),metal=rgb(palette.hardware),patina=rgb(palette.hardwareDark);
   const face=active?0x294a38:mix(rgb(palette.base),dark,.52);
   const root=sector(inner,outer,start,end,0x110e0b,0x0a0908);
   const rim=sector(inner+depth*.035,outer-depth*.035,start+gap*.4,end-gap*.4,patina,metal);
   const cap=sector(inner+depth*.14,outer-depth*.14,start+gap,end-gap,face,mix(face,dark,.6));
   const upper=sector(inner+depth*.16,inner+depth*.24,start+gap,end-gap,mix(face,active?0x8aab8b:rgb(palette.highlight),.46),face);
   const lower=sector(outer-depth*.24,outer-depth*.16,start+gap,end-gap,mix(face,0x0d100c,.65),face);
   for(const layer of [rim,cap,upper,lower]){layer.eventMode='none';root.addChild(layer);}
   return root;
 };
 const txt=(value:string,x:number,y:number,size:number)=>{
   const t=new Text({text:value,style:{fontFamily:'Arial, sans-serif',fontSize:size,fontWeight:'bold',fill:0xf5e3ba,align:'center',stroke:{color:0x17130f,width:Math.max(.3,size*.025)}}});
   t.anchor.set(.5);t.position.set(x,y);t.eventMode='none';
   return t;
 };
 const polar=(r:number,deg:number)=>({x:Math.sin(deg*Math.PI/180)*r,y:-Math.cos(deg*Math.PI/180)*r});
 const topActions:readonly {category:string;actions:readonly {id:TableRadialAction;name:string;glyph:string}[]}[]=[
  {category:'View',actions:[{id:'view-me',name:'Me',glyph:'one'},{id:'view-single',name:'Single opponent',glyph:'two'},{id:'view-multiple',name:'Multiple opponents',glyph:'three'}]},
  {category:'Game',actions:[{id:'game-play',name:'Play',glyph:'play'},{id:'game-pause',name:'Pause',glyph:'pause'},{id:'game-exit',name:'Exit game',glyph:'exit'}]},
  {category:'User',actions:[{id:'users-mute',name:'Mute / Unmute',glyph:'mute'},{id:'users-manage',name:'Add / Remove player',glyph:'users'},{id:'users-chat',name:'Open / Close chat',glyph:'chat'}]}
 ];
 const icon=(kind:string,x:number,y:number)=>{
  const g=new Graphics();g.position.set(x,y);g.scale.set(radius*.16/24);g.eventMode='none';const ink=0xffeac5;
  const person=(cx:number,cy:number,r:number)=>{g.circle(cx,cy-r*1.05,r*.62).fill(ink);g.roundRect(cx-r,cy-r*.1,r*2,r*1.35,r*.5).fill(ink);};
  if(kind==='one')person(0,0,8);
  else if(kind==='two'){person(-6,1,6);person(6,1,6);}
  else if(kind==='three'){person(-9,2,5);person(9,2,5);person(0,-2,6);}
  else if(kind==='play')g.poly([-8,-11,11,0,-8,11]).fill(ink);
  else if(kind==='pause')g.roundRect(-9,-11,6,22,1).roundRect(3,-11,6,22,1).fill(ink);
  else if(kind==='exit')g.roundRect(-11,-11,14,22,2).stroke({color:ink,width:2.5}).moveTo(-3,0).lineTo(12,0).moveTo(7,-5).lineTo(12,0).lineTo(7,5).stroke({color:ink,width:2.5});
  else if(kind==='mute'){g.poly([-11,-4,-5,-4,3,-10,3,10,-5,4,-11,4]).fill(ink);if(movement?.isMuted?.())g.moveTo(6,-5).lineTo(13,5).moveTo(13,-5).lineTo(6,5).stroke({color:ink,width:2.5});else g.arc(1,0,10,-.75,.75).stroke({color:ink,width:2});}
  else if(kind==='users'){person(-4,0,7);g.moveTo(7,-7).lineTo(14,-7).moveTo(10.5,-10.5).lineTo(10.5,-3.5).moveTo(7,7).lineTo(14,7).stroke({color:ink,width:2});}
  else g.roundRect(-11,-8,22,15,4).stroke({color:ink,width:2}).moveTo(-6,7).lineTo(-8,12).lineTo(0,7).stroke({color:ink,width:2}).circle(-5,0,1.3).circle(0,0,1.3).circle(5,0,1.3).fill(ink);
  return g;
 };
 const animateTop=(opening:boolean,done?:()=>void)=>{
  if(frame)cancelAnimationFrame(frame);
  const panel=topPanel;if(!panel){done?.();return;}
  panel.visible=true;panel.eventMode='none';
  const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:340;
  if(!duration){panel.scale.set(1,opening?1:.015);panel.rotation=0;panel.alpha=opening?1:0;panel.visible=opening;panel.eventMode=opening?'static':'none';for(const label of topLabels)label.alpha=opening?1:0;done?.();return;}
  const from=opening?0:1,to=opening?1:0,start=performance.now();
  const step=(now:number)=>{if(wheel.destroyed||panel.destroyed)return;const t=Math.min(1,(now-start)/duration),p=from+(to-from)*(1-Math.pow(1-t,3));
   panel.scale.y=Math.max(.015,p);panel.rotation=(1-p)*-.18;panel.alpha=Math.min(1,p*2);
   for(const label of topLabels)label.alpha=opening?Math.max(0,Math.min(1,(t-.35)/.65)):Math.max(0,1-t*4);
   if(t<1)frame=requestAnimationFrame(step);else{frame=0;panel.scale.set(1,opening?1:.015);panel.rotation=0;panel.alpha=opening?1:0;panel.eventMode=opening?'static':'none';panel.visible=opening;done?.();}
  };frame=requestAnimationFrame(step);
 };
 const persist=()=>{if(placement){placement={...placement,docked,collapsed};movement?.onChange(placement);}};
 const stopEdge=()=>{
  if(edgeFrame)cancelAnimationFrame(edgeFrame);edgeFrame=0;
  edgeCompletion=undefined;
 };
 const fitEdge=(nextCollapsed:boolean,done?:()=>void)=>{
  stopEdge();
  const target=movement?.fit?.(home,radius,docked,nextCollapsed)??{...home,scale:1};
  if(!movement?.fit){wheel.position.set(target.x,target.y);wheel.scale.set(target.scale);done?.();return;}
  const start={x:wheel.x,y:wheel.y,scale:wheel.scale.x};
  if(Math.hypot(target.x-start.x,target.y-start.y)<.001&&Math.abs(target.scale-start.scale)<.001){done?.();return;}
  const time=performance.now(),duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:240;
  if(!duration){wheel.position.set(target.x,target.y);wheel.scale.set(target.scale);done?.();return;}
  edgeCompletion=done;
  const step=(now:number)=>{
   if(wheel.destroyed)return;
   const t=duration?Math.min(1,(now-time)/duration):1;
   const ease=1-Math.pow(1-t,3);
   wheel.position.set(start.x+(target.x-start.x)*ease,start.y+(target.y-start.y)*ease);
   wheel.scale.set(start.scale+(target.scale-start.scale)*ease);
   if(t<1)edgeFrame=requestAnimationFrame(step);else{edgeFrame=0;const finish=edgeCompletion;edgeCompletion=undefined;finish?.();}
  };
  edgeFrame=requestAnimationFrame(step);
 };
 const toggle=()=>{
  if(collapsed){
   // Clear the wall BEFORE revealing the outer wedges.
   fitEdge(false,()=>{collapsed=false;persist();draw();onExpansion(true);});
  }else{
   collapsed=true;persist();draw();onExpansion(false);fitEdge(true);
  }
 };
 const draw=()=>{
   if(frame)cancelAnimationFrame(frame);frame=0;upperHover='';
   hide();
   for(const child of children){wheel.removeChild(child);child.destroy({children:true});}
   children.length=0;topLabels.length=0;topPanel=undefined;
   const add=(child:Container)=>{wheel.addChild(child);children.push(child);};
   if(!collapsed){
     // The lower half of the same 30%-mat-width action semicircle.
     const shadow=new Graphics().arc(0,1,radius,0,Math.PI).lineTo(0,1).closePath().fill({color:0x080806,alpha:.65});shadow.eventMode='none';add(shadow);
     const base=new Graphics().arc(0,0,radius*.985,0,Math.PI).lineTo(0,0).closePath().fill(rgb(palette.deep)).stroke({color:rgb(palette.hardwareDark),width:Math.max(.6,radius*.015)});base.eventMode='none';add(base);
     for(let i=0;i<3;i++){
       const start=90+i*60;
       const inner=key(innerStart,radius*.61,start,start+60,i===activeCategory);
       inner.eventMode='static';inner.cursor='pointer';
       const innerAt=polar(innerLabelRadius,start+30);bind(inner,RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);
       inner.on('pointerdown',e=>{e.stopPropagation();onControlDown(e.pointerId);show(RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);});
       inner.on('pointertap',e=>{e.stopPropagation();activeCategory=i;draw();show(RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);});
       add(inner);
       const label=polar(innerLabelRadius,start+30);
       add(txt(RADIAL_CATEGORIES[i],label.x,label.y,Math.max(8,radius*.13)));
       for(let j=0;j<3;j++){
         const action=RADIAL_ACTIONS[i][j];
         const begin=start+j*20,end=begin+20;
         const outer=key(radius*.635,radius*.96,begin,end,i===activeCategory);
         outer.eventMode='static';outer.cursor='pointer';
         outer.on('pointerover',()=>{outer.tint=0xe8dcc1;});
         outer.on('pointerout',()=>{outer.tint=0xffffff;});
         const tip=polar(radius*1.10,(begin+end)/2);bind(outer,descriptions[action.id],tip.x,tip.y);
         outer.on('pointerdown',event=>{event.stopPropagation();onControlDown(event.pointerId);show(descriptions[action.id],tip.x,tip.y);});
         outer.on('pointertap',event=>{event.stopPropagation();choose(action.id);});
         add(outer);
         const labelPos=polar(radius*.80,(begin+end)/2);
         const glyph=action.id==='tap-toggle'?'↷':action.id==='rotate-cw'?'↻':action.id==='rotate-ccw'?'↺':action.id==='shuffle'?'⇄':action.id==='flip'?'⇅':action.id==='reveal'?'▣':action.label;
         add(txt(glyph,labelPos.x,labelPos.y,Math.max(9,radius*.19)));
       }
     }
   }
   if(!collapsed&&!docked&&movement){
     const panel=new Container();panel.label='radial-top-fan';panel.eventMode='static';panel.interactiveChildren=false;panel.cursor='pointer';panel.hitArea=new Rectangle(-radius,-radius,radius*2,radius);topPanel=panel;add(panel);
     const base=new Graphics().arc(0,0,radius*.985,Math.PI,2*Math.PI).lineTo(0,0).closePath().fill(rgb(palette.deep)).stroke({color:rgb(palette.hardwareDark),width:Math.max(.6,radius*.015)});base.eventMode='none';panel.addChild(base);
     for(let i=0;i<3;i++){
      const group=topActions[i],start=270+i*60;
      const inner=key(innerStart,radius*.61,start,start+60,false);inner.eventMode='static';inner.cursor='pointer';
      const at=polar(innerLabelRadius,start+30);bind(inner,group.category,at.x,at.y-radius*.22);inner.on('pointerdown',ev=>{ev.stopPropagation();onControlDown(ev.pointerId);show(group.category,at.x,at.y-radius*.22);});panel.addChild(inner);
      const name=txt(group.category,at.x,at.y,Math.max(8,radius*.13));topLabels.push(name);panel.addChild(name);
      for(let j=0;j<3;j++){
       const action=group.actions[j],begin=start+j*20,end=begin+20,active=action.id==='users-mute'&&movement.isMuted?.()||action.id==='game-pause'&&movement.isPaused?.()||action.id==='users-chat'&&movement.isChatOpen?.();
       const outer=key(radius*.635,radius*.96,begin,end,!!active);outer.eventMode='static';outer.cursor='pointer';
       const tip=polar(radius*1.1,(begin+end)/2);bind(outer,action.name,tip.x,tip.y);
       outer.on('pointerdown',ev=>{ev.stopPropagation();onControlDown(ev.pointerId);show(action.name,tip.x,tip.y);});
       outer.on('pointertap',ev=>{ev.stopPropagation();const before=[movement.isMuted?.(),movement.isPaused?.(),movement.isChatOpen?.()].join('|');movement.onTableAction(action.id);requestAnimationFrame(()=>{const after=[movement.isMuted?.(),movement.isPaused?.(),movement.isChatOpen?.()].join('|');if(!wheel.destroyed&&before!==after)draw();});});
       const pos=polar(radius*.8,(begin+end)/2);panel.addChild(outer,icon(action.glyph,pos.x,pos.y));
      }
     }
   }
   const center=new Graphics().circle(0,0,hubRadius).fill(0x100e0b);center.label='radial-center';
   const centerFace=new Sprite({texture:physicalControlTexture(finish,collapsed)});
   centerFace.anchor.set(.5);centerFace.width=hubRadius*2;centerFace.height=hubRadius*2;
   centerFace.eventMode='none';center.addChild(centerFace);
   center.eventMode='static';center.cursor='pointer';
   center.on('pointerdown',event=>{
     if(event.button!==0)return;
     event.stopPropagation();
     beginHubPress(event);
   });
   bind(center,'Click: open / close · Hold: move · Double-click: settings',0,-radius*.48);
   add(center);
   const centerLabel=txt(getSelectionLabel(),0,0,Math.min(hubRadius*.63,Math.max(5,hubRadius*2/Math.max(3,getSelectionLabel().length)*1.5)));
   if(centerLabel.width>hubRadius*1.75)centerLabel.scale.set(hubRadius*1.75/centerLabel.width);
   centerLabel.label='radial-center-label';add(centerLabel);
 };
 // Upper fan is a presentation layer. Resolve its actions from exact
 // wheel-local polar coordinates instead of relying on animated nested
 // Pixi hit-test caches. This also works when the wheel has been fitted,
 // rotated, or scaled by the current table camera.
 const upperHit=(event:PointerEvent)=>{
   if(!movement||docked||collapsed||press||edgeFrame||frame||!topPanel?.visible||!wheel.parent||wheel.destroyed||!(event.target instanceof HTMLCanvasElement))return null;
   const p=movement.screenToParent(event.clientX,event.clientY);
   const dx=p.x-wheel.x,dy=p.y-wheel.y,c=Math.cos(wheel.rotation),sn=Math.sin(wheel.rotation);
   const x=(dx*c+dy*sn)/wheel.scale.x,y=(-dx*sn+dy*c)/wheel.scale.y;
   const r=Math.hypot(x,y)/radius;
   if(y>=0||r<innerStart/radius||r>.96)return null;
   let deg=Math.atan2(x,-y)*180/Math.PI;if(deg<0)deg+=360;if(deg<90)deg+=360;
   const index=Math.floor((deg-270)/20);
   if(index<0||index>=9)return null;
   const group=topActions[Math.floor(index/3)];
   const action=r>=.635?group.actions[index%3]:null;
   if(!action&&r>.61)return null;
   const at=polar(action?radius*1.1:radius*.47,action?280+20*index:300+60*Math.floor(index/3));
   return {key:action?.id??group.category,name:action?.name??group.category,action:action?.id,at};
 };
 const upperMove=(event:PointerEvent)=>{
   const hit=upperHit(event);
   if(hit){if(upperHover!==hit.key||!tooltip.visible){upperHover=hit.key;requestAnimationFrame(()=>{if(!wheel.destroyed&&upperHover===hit.key)show(hit.name,hit.at.x,hit.at.y);});}}
   else if(upperHover){upperHover='';hide();}
 };
 const upperDown=(event:PointerEvent)=>{
   if(event.button!==0)return;const hit=upperHit(event);if(!hit)return;
   upperPress={id:event.pointerId,key:hit.key,x:event.clientX,y:event.clientY};
   onControlDown(event.pointerId);show(hit.name,hit.at.x,hit.at.y);
   event.stopPropagation();event.preventDefault();
 };
 const upperUp=(event:PointerEvent)=>{
   const prior=upperPress;if(!prior||event.pointerId!==prior.id)return;upperPress=null;
   if(event.type!=='pointerup'||Math.hypot(event.clientX-prior.x,event.clientY-prior.y)>12)return;
   const hit=upperHit(event);if(!hit||hit.key!==prior.key||!hit.action||!movement)return;
   const before=[movement.isMuted?.(),movement.isPaused?.(),movement.isChatOpen?.()].join('|');
   movement.onTableAction(hit.action);
   requestAnimationFrame(()=>{const after=[movement.isMuted?.(),movement.isPaused?.(),movement.isChatOpen?.()].join('|');if(!wheel.destroyed&&before!==after)draw();});
 };
 const beginHubPress=(event:{pointerId:number;clientX:number;clientY:number})=>{
   if(press)return;
   onControlDown(event.pointerId);hide();
   if(edgeFrame)stopEdge();
   if(holdTimer!==undefined)clearTimeout(holdTimer);
   const at=movement?.screenToParent(event.clientX,event.clientY)??{x:wheel.x,y:wheel.y};
   press={id:event.pointerId,x:event.clientX,y:event.clientY,dx:wheel.x-at.x,dy:wheel.y-at.y,held:false,initialX:wheel.x,initialY:wheel.y};
   const current=press;
   holdTimer=window.setTimeout(()=>{
     holdTimer=undefined;if(press!==current||!movement||movement.positionLocked)return;
     if(clickTimer!==undefined){clearTimeout(clickTimer);clickTimer=undefined;}
     current.held=true;wheel.alpha=.64;wheel.tint=0x89dfff;ghost.visible=true;hide();
   },350);
 };
 const hubDown=(event:PointerEvent)=>{
   if(!movement||event.button!==0||wheel.destroyed||!wheel.parent||!(event.target instanceof HTMLCanvasElement))return;
   const p=movement.screenToParent(event.clientX,event.clientY);
   const dx=p.x-wheel.x,dy=p.y-wheel.y,c=Math.cos(wheel.rotation),sn=Math.sin(wheel.rotation);
   const x=(dx*c+dy*sn)/wheel.scale.x,y=(-dx*sn+dy*c)/wheel.scale.y;
   if(Math.hypot(x,y)>hubRadius)return;
   beginHubPress(event);event.stopPropagation();event.preventDefault();
 };
 const follow=()=>{
   if(!movement?.followViewport||!movement.fit||wheel.destroyed||!wheel.parent||press||edgeFrame||frame)return;
   const target=movement.fit(home,radius,docked,collapsed);
   if(Math.hypot(target.x-wheel.x,target.y-wheel.y)>.001)wheel.position.set(target.x,target.y);
   if(Math.abs(target.scale-wheel.scale.x)>.0001)wheel.scale.set(target.scale);
 };
 wheel.on('radial-camera-update',follow);
 const move=(event:PointerEvent)=>{
   if(!press||press.id!==event.pointerId)return;
   if(!press.held){if(Math.hypot(event.clientX-press.x,event.clientY-press.y)>10){if(holdTimer!==undefined)clearTimeout(holdTimer);holdTimer=undefined;press=null;}return;}
   if(!movement)return;const at=movement.screenToParent(event.clientX,event.clientY);wheel.position.set(at.x+press.dx,at.y+press.dy);
 };
 const finishPress=(event:PointerEvent)=>{
   if(!press||press.id!==event.pointerId)return;const p=press;press=null;
   if(holdTimer!==undefined){clearTimeout(holdTimer);holdTimer=undefined;}
   if(p.held&&movement){
     wheel.alpha=1;wheel.tint=0xffffff;ghost.visible=false;
     if(event.type!=='pointerup'){wheel.position.set(p.initialX,p.initialY);draw();return;}
     const result=movement.drop(wheel.x,wheel.y,collapsed);const previous=docked;
     placement=result.placement;docked=placement.docked;
     if(previous&&!docked)collapsed=false;
     home={...result.position};persist();
     if(previous!==docked){
       if(docked&&topPanel&&!collapsed){fitEdge(false);animateTop(false,()=>{draw();movement.onDockChange?.(true);});}
       else if(!docked){
         movement.onDockChange?.(false);
         draw();if(topPanel){topPanel.scale.y=.015;topPanel.alpha=0;topPanel.eventMode='none';}
         fitEdge(false,()=>animateTop(true));
       }else{draw();movement.onDockChange?.(true);fitEdge(collapsed);}
     }else{draw();fitEdge(collapsed);}

     return;
   }
   if(event.type!=='pointerup'||Math.hypot(event.clientX-p.x,event.clientY-p.y)>10)return;
   if(clickTimer!==undefined){clearTimeout(clickTimer);clickTimer=undefined;movement?.onSettings();return;}
   clickTimer=window.setTimeout(()=>{clickTimer=undefined;toggle();},220);
 };
 window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',finishPress,true);window.addEventListener('pointercancel',finishPress,true);
 window.addEventListener('pointerdown',hubDown,true);window.addEventListener('pointermove',upperMove,true);window.addEventListener('pointerdown',upperDown,true);window.addEventListener('pointerup',upperUp,true);window.addEventListener('pointercancel',upperUp,true);
 draw();
 // Attachment happens immediately after construction. Refit on first paint
 // without introducing a per-frame world-position correction loop.
 if(movement?.fit)wheel.once('added',()=>{const target=movement.fit!(home,radius,docked,collapsed);wheel.position.set(target.x,target.y);wheel.scale.set(target.scale);});
 wheel.on('destroyed',()=>{if(edgeFrame)cancelAnimationFrame(edgeFrame);edgeCompletion=undefined;if(holdTimer!==undefined)clearTimeout(holdTimer);if(clickTimer!==undefined)clearTimeout(clickTimer);if(frame)cancelAnimationFrame(frame);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',finishPress,true);window.removeEventListener('pointercancel',finishPress,true);window.removeEventListener('pointerdown',hubDown,true);window.removeEventListener('pointermove',upperMove,true);window.removeEventListener('pointerdown',upperDown,true);window.removeEventListener('pointerup',upperUp,true);window.removeEventListener('pointercancel',upperUp,true);});
 return wheel;
}
