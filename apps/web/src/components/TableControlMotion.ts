import {Container,Graphics} from 'pixi.js';
const fades=new WeakMap<Container,number>();
export function fadeControl(node:Container,target:number,duration=170){
 const old=fades.get(node);if(old)cancelAnimationFrame(old);
 const initial=node.alpha,start=performance.now();
 const tick=(now:number)=>{if(node.destroyed)return;const t=Math.min(1,(now-start)/duration);node.alpha=initial+(target-initial)*(t*t*(3-2*t));if(t<1)fades.set(node,requestAnimationFrame(tick));else fades.delete(node);};
 fades.set(node,requestAnimationFrame(tick));
}
export function bindControlFade(node:Container,idle:number){
 node.alpha=idle;node.on('pointerover',()=>fadeControl(node,1));node.on('pointerout',()=>fadeControl(node,idle));node.on('pointercancel',()=>fadeControl(node,idle));node.on('pointerupoutside',()=>fadeControl(node,idle));
}
const transitions=new WeakMap<Container,number>();
export function waterButton(node:Container,show:boolean,animated=true){
 if(node.destroyed||!node.parent)return;
 const old=transitions.get(node);if(old)cancelAnimationFrame(old);
 node.eventMode=show?'static':'none';
 if(!animated){node.visible=show;node.alpha=show?1:0;node.scale.set(show?1:.001);return;}
 const parent=node.parent,fx=new Graphics();fx.position.copyFrom(node.position);fx.eventMode='none';parent.addChild(fx);node.visible=true;
 const start=performance.now(),duration=400;
 const tick=(now:number)=>{
  if(node.destroyed||parent.destroyed){if(!fx.destroyed)fx.destroy();return;}
  const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t),p=show?ease:1-ease;
  node.scale.set(Math.max(.001,p*(1+.18*Math.sin(Math.PI*t))));node.alpha=p;
  const wave=show?1-t:t;fx.clear();
  fx.circle(0,0,7+19*wave).stroke({color:0xa6e9ff,width:1.6,alpha:.75*(1-t)});
  for(let i=0;i<12;i++){const angle=i*Math.PI/6+.4*Math.sin(i*8),dist=5+28*wave;fx.circle(Math.cos(angle)*dist,Math.sin(angle)*dist,1.2+2.2*Math.sin(Math.PI*t)).fill({color:i%2?0xa7edff:0x49aade,alpha:.85*(1-t)});}
  if(t<1)transitions.set(node,requestAnimationFrame(tick));else{fx.destroy();transitions.delete(node);node.visible=show;node.alpha=show?1:0;node.scale.set(show?1:.001);}
 };transitions.set(node,requestAnimationFrame(tick));
}
