import {Container,Graphics,Sprite,Text,Polygon} from 'pixi.js';
import {physicalControlTexture} from './PhysicalPlaymatControl';
import {drawerPalette} from './RealisticSideDrawer';
import {RADIAL_ACTIONS,RADIAL_CATEGORIES,type RadialAction} from '../lib/radialWheel';

/** Native Pixi radial: a real child of the player's playmat container.
 * It inherits the exact same transform, pan, redraw and rotation as cards/dice.
 * No HTML position projection or DOM camera-follow animation is involved. */
export function makePlaymatRadial(
 x:number,y:number,matWidth:number,
 choose:(action:RadialAction)=>void,
 onExpansion:(expanded:boolean)=>void,
 getSelectionLabel:()=>string,
 finish='walnut',
 onControlDown:(pointerId:number)=>void=()=>{}
):Container{
 const wheel=new Container();
 wheel.position.set(x,y);
 wheel.label='playmat-action-radial';
 wheel.eventMode='static';
 wheel.sortableChildren=true;
 const radius=matWidth*.15;
 let collapsed=false;
 let activeCategory=1;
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
 const draw=()=>{
   hide();
   for(const child of children){wheel.removeChild(child);child.destroy({children:true});}
   children.length=0;
   const add=(child:Container)=>{wheel.addChild(child);children.push(child);};
   if(!collapsed){
     // The lower half of the same 30%-mat-width action semicircle.
     const shadow=new Graphics().arc(0,1,radius,0,Math.PI).lineTo(0,1).closePath().fill({color:0x080806,alpha:.65});shadow.eventMode='none';add(shadow);
     const base=new Graphics().arc(0,0,radius*.985,0,Math.PI).lineTo(0,0).closePath().fill(rgb(palette.deep)).stroke({color:rgb(palette.hardwareDark),width:Math.max(.6,radius*.015)});base.eventMode='none';add(base);
     for(let i=0;i<3;i++){
       const start=90+i*60;
       const inner=key(radius*.335,radius*.61,start,start+60,i===activeCategory);
       inner.eventMode='static';inner.cursor='pointer';
       const innerAt=polar(radius*.47,start+30);bind(inner,RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);
       inner.on('pointerdown',e=>{e.stopPropagation();onControlDown(e.pointerId);show(RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);});
       inner.on('pointertap',e=>{e.stopPropagation();activeCategory=i;draw();show(RADIAL_CATEGORIES[i],innerAt.x,innerAt.y-radius*.2);});
       add(inner);
       const label=polar(radius*.47,start+30);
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
   const center=new Graphics().circle(0,0,radius*.32).fill(0x100e0b);
   const centerFace=new Sprite({texture:physicalControlTexture(finish,collapsed)});
   centerFace.anchor.set(.5);centerFace.width=radius*.64;centerFace.height=radius*.64;
   centerFace.eventMode='none';center.addChild(centerFace);
   center.eventMode='static';center.cursor='pointer';
   center.on('pointerdown',event=>{
     event.stopPropagation();onControlDown(event.pointerId);show(collapsed?'Hold to expand':'Hold to collapse',0,-radius*.45);
     if(holdTimer!==undefined)clearTimeout(holdTimer);
     holdTimer=window.setTimeout(()=>{
       holdTimer=undefined;collapsed=!collapsed;draw();onExpansion(!collapsed);
     },450);
   });
   const stop=()=>{if(holdTimer!==undefined){clearTimeout(holdTimer);holdTimer=undefined;}};
   bind(center,collapsed?'Hold to expand':'Hold to collapse',0,-radius*.45);
   center.on('pointerup',stop);center.on('pointerupoutside',stop);center.on('pointercancel',stop);
   add(center);
   add(txt(getSelectionLabel(),0,radius*.09,Math.max(8,radius*.13)));
 };
 draw();
 wheel.on('destroyed',()=>{if(holdTimer!==undefined)clearTimeout(holdTimer);});
 return wheel;
}
