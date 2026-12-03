import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import {Application,Text} from 'pixi.js';import {makePlaymatRadial} from '../src/components/PlaymatActionRadial';import {DeckCardTile,CardArtworkZoom,type CardZoomRequest} from '../src/components/DeckCardTile';import {createGame,applyCommand,tcgMatCells} from '@seneternal/core';import type {CatalogCard} from '../src/lib/tcgCatalog';
import {snapRadial,fitRadialViewport,type RadialPlacement,type TableRadialAction} from '../src/lib/radialPlacement';
const app=new Application();await app.init({width:640,height:340,preference:'webgl',antialias:true,background:0x282018});document.getElementById('radial')!.appendChild(app.canvas);
let state=createGame('tcg','browser-controls',false);
const cell=tcgMatCells(0).find(c=>c.row===2&&c.column===1)!;
const reset=(action:string)=>{
 state={...createGame('tcg','browser-controls',false),players:[{id:'player_a',seat:0,name:'A',online:true}]};
 state=applyCommand(state,{id:'add',actor:'player_a',type:'ADD_MANY',payload:{objects:Array.from({length:5},(_,i)=>({id:'card'+i,kind:'card',name:'Card '+i,matSeat:0,x:cell.x,y:cell.y,zone:'TABLE',faceUp:action!=='reveal',rotation:0,scale:action==='scale-original'?2:1,order:i,color:'#aabbcc'}))}});
};
reset('');
let count=0,last='',error='',settings=0,tableAction:TableRadialAction|''='',dockChanges:boolean[]=[];
let placement:RadialPlacement={x:0,y:105,docked:true,collapsed:false};
let edgeFitEnabled=false;
const compactHub=new URLSearchParams(location.search).get('compact')==='1';
const wheel=makePlaymatRadial(320,105,1000,action=>{
 try{state=applyCommand(state,{id:'wheel'+count,actor:'player_a',type:'BATCH_CARD_ACTION',payload:{ids:state.objects.map(o=>o.id),action,seed:count+1}});count++;last=action;}catch(e){error=String(e);}
},()=>{},()=>String(state.objects.length),'walnut',()=>{},{placement,hubRadius:compactHub?17:undefined,screenToParent:(x,y)=>{const r=app.canvas.getBoundingClientRect();return {x:x-r.left,y:y-r.top};},drop:(x,y,collapsed)=>{const p=snapRadial(x-320,y,500,210,collapsed);return {placement:p,position:{x:p.x+320,y:p.y}};},fit:(home,radius,docked,collapsed)=>edgeFitEnabled?fitRadialViewport(home,{x:1,y:0},{x:0,y:1},radius,640,340,docked,collapsed):{...home,scale:1},onChange:p=>{placement=p;},onDockChange:v=>dockChanges.push(v),onTableAction:a=>{tableAction=a;},onSettings:()=>{settings++;}});
app.stage.addChild(wheel);
Object.assign(window,{controlTest:{reset,enableEdgeFit:()=>{edgeFitEnabled=true;},read:()=>({count,last,error,hub:wheel.children.find(n=>n.label==='radial-center')?.getLocalBounds().width,centerText:wheel.children.find(n=>n.label==='radial-center-label')?.y,objects:state.objects,placement,settings,tableAction,dockChanges,x:wheel.x,y:wheel.y,alpha:wheel.alpha,top:!!wheel.children.find(n=>n.label==='radial-top-fan'&&n.visible&&n.eventMode==='static'&&n.scale.y===1&&n.rotation===0),tip:wheel.children.find(n=>n.label==='radial-tooltip')?.visible,tipText:wheel.children.find(n=>n.label==='radial-tooltip')?.children.find(n=>n instanceof Text)?.text})}});
const card:CatalogCard={id:'fixture',game:'lorcana',name:'Gesture Test',number:'001',set:'Test',rarity:'Common',type:'Character',types:['Character'],colors:[],cost:'1',text:'',image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="250" height="350"><rect width="250" height="350" fill="#9955aa"/><text x="30" y="180" fill="white">Card</text></svg>'),price:null,legalities:{},attributes:{}};
function Deck(){const [zoom,setZoom]=useState<CardZoomRequest|null>(null);return <div className="tcg-builder" data-game="lorcana"><div className="tcgb-card-gallery"><DeckCardTile card={card} showImages={true} inspectMode="hover" quantity={1} onQuantity={()=>{}} onDetails={()=>{}} onZoom={setZoom}/></div>{zoom&&<CardArtworkZoom request={zoom} onClose={()=>setZoom(null)}/>}</div>}
createRoot(document.getElementById('deck')!).render(<Deck/>);
