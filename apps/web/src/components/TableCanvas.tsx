import {SelectionPresentation} from '../lib/selectionPresentation';
import {TABLE_MEDALLION_DIAMETER,TableMedallionLayout,tableMedallionDiameter,projectedMedallionScale} from '../lib/tableMedallionLayout';
import {physicalFlick} from '../lib/flightContainment';
import {projectTablePoint3D,cardAttachedProjection} from '../lib/tableCameraProjection';
import {nativeObjectSupport} from '../lib/nativeObjectSupport';
import {nativeCardDepth,CARD_SURFACE} from '../lib/nativeCardDepth';
import {tablePhysicalDimensions} from '../lib/tableSolidGeometry';
import {setNativeAssetSource,getNativeAssetHeight,setProceduralMatKey,getProceduralMatKey,type NativeAsset,type NativeKind} from '../lib/NativeTableScene';
import {activeTableProjection,unprojectTableHeight,tableCanvasRect,tableLocalPointer,setTableSolidProvider,setTableFloorProvider,type FloorSource,type TableMaterialSurface} from '../lib/tableCameraProjection';
import {accountStorage as localStorage} from '../lib/accountStorage';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react';
import {createPortal} from 'react-dom';
import FloatingReceiptDock from './FloatingReceiptDock';
import LinkedTableDocks from './LinkedTableDocks';
import {clampOverheadScorePosition,type ScorePositionView} from '@seneternal/core';
import PlayerScoreCounters,{scoreLocalPosition} from './PlayerScoreCounters';
import {setScoreOrbSource} from '../lib/ScoreOrbScene';
import {fitScoreBattlefield,battleBaseScale,boundDuelCamera} from '../lib/battlefieldScoreFit';
import CoinColorPicker from './CoinColorPicker';
import {Application,Assets,Circle,Container,Graphics,Matrix,Point,Rectangle,RenderLayer,Sprite,TilingSprite,Texture,Text} from 'pixi.js';
import CardRadialWheel from './CardRadialWheel';
import {makePlaymatRadial} from './PlaymatActionRadial';
import {fadeControl,waterButton} from './TableControlMotion';
import {snapRadial,validRadialPlacement,playmatRadialDockLine,fitRadialViewport,type RadialPlacement,type TableRadialAction} from '../lib/radialPlacement';
import {DEFAULT_TABLE_CONTROL_PREFS,cornerAnchor,playerSeatName,type TableControlPrefs} from '../lib/tableControlPrefs';
import type {RoomReveal,SharedCardPreview} from '../lib/roomSocial';
import UprightInspection from './UprightInspection';
import {cardInspectionGeometry} from '../lib/cardInspectionGeometry';
import {MOTION_EVENT,type LiveMotion,type RemoteMotion} from '../lib/liveMotion';
import {tableSceneKey} from '../lib/tableSceneKey';
import {remoteDragTrack,sampleRemoteDrag,restoreRemoteDragPoints,type DragTrack} from '../lib/remoteDragInterpolation';
import {fillHandAnchors,layoutHeldHand,handAnchorAt,heldCardWidth,snapHandAnchor} from '../lib/heldHandLayout';
import {DEFAULT_HELD_HAND_PREFS,microHandGeometry,type HeldHandPrefs} from '../lib/heldHandPrefs';
import {planHandFlight,sampleHandFlight,handFlightTransform,advanceHandFlightClock,type HandFlightPose,type HandFlightTrack} from '../lib/heldHandFlight';
import {makeCoin,coinHighlight,type CoinAppearance} from './CoinArt';
import {bestCardImage} from '../lib/tcgCatalog';
import {drawerFaceFootprint} from '../lib/drawerBodyGeometry';
import {createDrawerBody,createDrawerPull,DRAWER_PULL_WIDTH,DRAWER_PULL_HEIGHT,DRAWER_PULL_ROOT,drawerPalette} from './RealisticSideDrawer';
import {physicalControlTexture,physicalControlImage} from './PhysicalPlaymatControl';
import {EngravedMedallions,type EngravedSymbol} from './EngravedMedallions';
/** Hover-expanded book covers must paint above the player drawer, table and
 * every other interface layer. Keep the real cover as the only hit target
 * and mirror its enlarged appearance in a pointer-transparent body overlay. */
function installTopLayerBookHover(){
 let active:HTMLElement|null=null;
 let wrapper:HTMLDivElement|null=null;
 let raf=0;
 const remove=()=>{
  active=null;
  if(raf)window.cancelAnimationFrame(raf);
  raf=0;
  wrapper?.remove();
  wrapper=null;
 };
 const sync=()=>{
  if(!active||!active.isConnected||!wrapper){remove();return;}
  const rect=active.getBoundingClientRect();
  const preview=wrapper.firstElementChild as HTMLElement|null;
  if(preview){
   preview.style.width=rect.width+'px';
   preview.style.height=rect.height+'px';
   preview.style.filter=getComputedStyle(active).filter;
  }
  wrapper.style.left=rect.left+'px';
  wrapper.style.top=rect.top+'px';
  raf=window.requestAnimationFrame(sync);
 };
 const enter=(event:PointerEvent)=>{
  if(!(event.target instanceof Element))return;
  const original=event.target.closest<HTMLElement>('.player-hub .table-book');
  if(!original||original===active)return;
  remove();
  active=original;
  wrapper=document.createElement('div');
  wrapper.className='seneternal-book-hover-top-layer';
  const clone=original.cloneNode(true) as HTMLElement;
  clone.removeAttribute('id');
  clone.setAttribute('aria-hidden','true');
  clone.setAttribute('tabindex','-1');
  clone.inert=true;
  clone.style.cssText='position:relative;display:block;left:0;top:0;margin:0;'+
   'transform:none!important;transition:none!important;'+
   'pointer-events:none!important;touch-action:none;';
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);
  sync();
 };
 const leave=(event:PointerEvent)=>{
  if(!active||!(event.target instanceof Node)||!active.contains(event.target))return;
  const next=event.relatedTarget;
  if(next instanceof Node&&active.contains(next))return;
  remove();
 };
 document.addEventListener('pointerover',enter,true);
 document.addEventListener('pointerout',leave,true);
 return ()=>{
  document.removeEventListener('pointerover',enter,true);
  document.removeEventListener('pointerout',leave,true);
  remove();
 };
}
const COIN_ACTIONS=['Duplicate Coin','+1','+10','+100','+1000',
  'Color Selector','−1','−10','−100','−1000'] as const;
// Display numerals are deliberately separate from the numeric action values.
const COIN_RADIAL_LABELS=['⧉','+I','+X','+C','+M','◉','−I','−X','−C','−M'] as const;
// Ten accessible, borderless controls: the larger annulus gives each Roman
// numeral room to breathe while every clickable label stays inside its wedge.
const COIN_RADIAL_SIZE=152;
const COIN_RADIAL_OUTER_RADIUS=72;
const COIN_RADIAL_INNER_RADIUS=27;
const COIN_RADIAL_LABEL_RADIUS=52;
const coinSector=(index:number)=>{
  const center=COIN_RADIAL_SIZE/2;
  const coord=(angle:number,r:number)=>({x:center+r*Math.cos(angle*Math.PI/180),
    y:center-r*Math.sin(angle*Math.PI/180)});
  const a=180-index*36,half=17.5;
  const p=coord(a+half,COIN_RADIAL_OUTER_RADIUS),q=coord(a-half,COIN_RADIAL_OUTER_RADIUS);
  const innerStart=coord(a+half,COIN_RADIAL_INNER_RADIUS);
  const innerEnd=coord(a-half,COIN_RADIAL_INNER_RADIUS);
  const labelPosition=coord(a,COIN_RADIAL_LABEL_RADIUS);
  return {d:`M${innerStart.x} ${innerStart.y} L${p.x} ${p.y} A${COIN_RADIAL_OUTER_RADIUS} ${COIN_RADIAL_OUTER_RADIUS} 0 0 1 ${q.x} ${q.y} L${innerEnd.x} ${innerEnd.y} A${COIN_RADIAL_INNER_RADIUS} ${COIN_RADIAL_INNER_RADIUS} 0 0 0 ${innerStart.x} ${innerStart.y} Z`,
    x:labelPosition.x,y:labelPosition.y};
};
import {makeDie,DICE_TYPES,diceLabel} from './DiceArt';
import {eyeHitBounds} from '../lib/eyeHitArea';
import {rotateFlightQuaternion} from '../lib/sharedDiceFlight';
import type {DiceFlightFrame} from '@seneternal/core';
import type {StaticDice3DRenderer,StaticDiePlacement} from '../lib/Dice3DStatic';
import {roll3DDice} from '../lib/Dice3D';
import {prepareDiceFlight,clearPreparedDiceFlights} from '../lib/Dice3D';
import {tablePolygon,insideTable,containTablePoint,type TablePoint} from '../lib/tableEdge';
import {warmThrowRenderer,disposeIdleThrowRenderer} from '../lib/throwRendererPool';
import {measureDieRelease,recordPointerSamples,pointerSampleTime,type DiePointerSample} from '../lib/diceThrowEngine';
import {formatDiceSelection} from '../lib/actionDisplay';
import {fallbackDiceResults,type RollFallbackResult} from '../lib/diceFallback';
import {expandDiceSources} from '../lib/diceSourceExpansion';
import {DICE_SOURCE_RACK_SCALE,DICE_RACK_LABEL_OFFSET,DICE_RACK_LABEL_HEIGHT,diceRackLocations} from '../lib/diceCoordinates';
import {tableBookHome,rightBookDock,nearRightBookDock,normalizeBookFreeScale,type BookFreeScale} from '../lib/bookDrawerPlacement';
import {customFloorTexture,preloadCustomFloorTexture,preloadEmeraldFeltTexture,preloadGrayFeltTexture,releaseUnusedMaterialTextures,tableMaterialTexture,playmatFeltTexture,playmatEdgeTexture,playmatGlossTexture,type TableMaterials,type TextureQuality} from '../lib/tableMaterials';
// The coin simulator is in the initial bundle. Deploying a new build must
// never invalidate an already-open table's asynchronously fetched Coin3D hash.
import {tossCoin3D} from '../lib/Coin3D';
import {prepareCoinArtwork,clearPreparedCoinFlights} from '../lib/Coin3D';
import {actionScreenContactCenter,ACTION_LCD_HEIGHT} from '../lib/actionScreenFit';
import {fitMatAttachedRadial,fitSelfMatWithHud,
  EYE_CONTROL_DIAMETER_PX} from '../lib/actionRadialFit';
import {TABLE_PAINT_ORDER,playmatPaintLayer} from '../lib/castlePaintOrder';
import {DICE_THEMES,resolveDiceTheme,normalizeDiceAppearance,type DiceAppearance} from '../lib/diceThemes';
import {makePseudo3DBook,bookSolidBounds} from './Pseudo3DBook';
import {makeDrawerDeckbox} from './DrawerDeckbox';
import {DECKBOX_HOLD_MS,DECKBOX_DRAG_SLOP,DECKBOX_RETURN_HOLD_MS,deckboxReturnReady,deckboxIntent,type DeckboxIntent} from '../lib/deckboxGesture';
import {bookScaleFrame,BOOK_SCALE_DURATION_MS} from '../lib/bookScaleMotion';
import {slideDrag,bookAgainstDie,dieAgainstBook,dieAgainstDie,overlapsDragObstacle,coinContactRadius,drawerCoinScale,leavingCoinSource,dieContactRadius,softWallDrag,type SoftWallContact,type DragObstacle} from '../lib/dragCollision';
import {duelDragPressure,duelThrowWall} from '../lib/duelThrowWall';
import {DUEL_WALL_DEPTH,clampBattleScorePosition} from '../lib/scoreOrbDimensions';
import {wheelPosition,radialMembership,radialTapMembership,type RadialAction} from '../lib/radialWheel.ts';
import {cardGestureOptions,isDoubleCardTap,completeMatFocusClick,GESTURE_HOLD_MS,GESTURE_MOVE_THRESHOLD,type CardGestureAction} from '../lib/cardGestures';
import {turnOrbStatus,tabletopDragPositions,cardStackMembers,nearestFrameIndex,playerSeatRotation,viewerTableRotation,tcgMatCells,tcgMatRegions,tcgMatOrigin,opponentAtTablePoint,oneOnOneMatchupLayout,castleIndependentFocusLayout,castleArrowsVisible,nextCastleAllySeat,nextCastleFocusedSeat,type CastleSideFocus,opponentAcrossDivider,SCORE_BATTLEFIELD_PADDING,battlefieldFitBounds,toggleOpponentRelation,type OpponentRelation,type CastleMode,neighboringOpponentSeat,centerMergeKey,tcgSnapPoint,tcgPlacementPoint,resolveCardStackLanding,tcgDropZone,TCG_MAT,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_ROW_COLORS,isTcgRemoveDrop,tcgRegionLabel,tcgMatLocal,tcgMatWorld,THROWN_DIE_LIFETIME_MS,BOARD_CENTER,BOARD_W,TABLE_APOTHEM,TABLE_SEAT_RADIUS,TABLE_VIEW_RADIUS,MIN_TABLE_ZOOM,clampTableZoom,clampTablePan,type GameState,type Player,type TableObject,type PlaymatAppearance,type PlaymatSectionStyle,playmatSectionIndex,playmatAppearanceForSeat,opponentRelationButtonPosition,OPPONENT_RELATION_BUTTON_RADIUS,OPPONENT_RELATION_BUTTON_HIT_RADIUS,viewButtonPosition,VIEW_BUTTON_RADIUS,VIEW_BUTTON_HIT_RADIUS,tcgSettingsButtonPosition,coinNumericValue,validCoinText} from '@seneternal/core';
interface Props{onDrawerState?:(value:{left:boolean;right:boolean})=>void;onHandLayout?:(items:{id:string;anchor:number}[])=>void;onPlayerScore:(payload:Record<string,unknown>)=>void;suspendRendering?:boolean;tableMaterials:TableMaterials;textureQuality:TextureQuality;customFloorPattern:string|null;autoDeselect:boolean;deselectMs:number;cardViewHoldMs:number;handHoldView:boolean;heldHandPrefs?:HeldHandPrefs;holdSelectStacks:boolean;handPlayMode:boolean;diceHoldMs:number;diceFadeMs:number;latestAction:string;canUndo:boolean;canRedo:boolean;onUndo:()=>void;onRedo:()=>void;onOpenReceipt:()=>void;onInterfaceAction:(type:string,location:string,description:string)=>void;bookDesign:'tiny'|'dragon'|'journal'|'arcane'|'strapped';bookCoverRevision?:number;bookDock:'left'|'right'|'free'|'hidden';bookOffset:{x:number;y:number};bookFreeScale:BookFreeScale;onBookMove:(point:{x:number;y:number},dock:'left'|'right'|'free')=>void;onOpenDeckbuilder:(intent:DeckboxIntent)=>void;onBookOpen:()=>void;drawer?:ReactNode;wheelMode:'mobile'|'docked'|'hold';state:GameState;seat:number;playerName:string;actorId:string;selected:string|null;onSelect:(id:string|null)=>void;onMove:(id:string,x:number,y:number,motionId?:string)=>void;onMoveStack:(id:string,x:number,y:number)=>void;onMoveSelection:(ids:string[],anchorId:string,x:number,y:number)=>void;onMoveToHand:(ids:string[])=>void;onMoveToDeck:(ids:string[],bottom:boolean)=>void;onReturnToDeckbox:(ids:string[])=>void;onDrawMat:(anchorId?:string)=>void;onDrawReserve:(anchorId?:string)=>void;onOpenTcgSettings:()=>void;onCardAction:(id:string,action:"tap"|"flip")=>void;onGestureAction:(id:string,action:CardGestureAction)=>void;onRadialAction:(ids:string[],action:RadialAction,destination?:string)=>void;playmat:PlaymatAppearance;labelScale:number;diceAppearance:DiceAppearance;mergeOpacity:number;mergeHoverMs:number;onMergeCenter:(seat:number,boundary:number,merged:boolean)=>void;onViewChange?:(view:{x:number;y:number;scale:number})=>void;coinAppearance:CoinAppearance;customCoinValue:number;customCoinText:string;onCustomCoinText:(text:string)=>void;onCustomCoinValue:(value:number)=>void;onTokenPlace:(value:number,sign:1|-1,x:number,y:number,carrierId?:string,color?:string,coinText?:string,motionId?:string)=>void;onCoinModify:(id:string,changes:{delta?:number;color?:string;coinText?:string})=>void;onCoinDuplicate:(id:string)=>void;onTokenAdjust:(ids:string[],value:number,sign:1|-1)=>void;onDicePlace:(sides:number,x:number,y:number)=>void;onDiceThrow:(throws:{sides:number;rolls:number[];x:number;y:number;rotation:number;quaternion?:[number,number,number,number];altitude?:number;flight?:DiceFlightFrame[]}[],motionId?:string)=>void;
onDiceReroll:(id:string,rolls:number[],x:number,y:number,rotation:number,quaternion?:[number,number,number,number],altitude?:number,flight?:DiceFlightFrame[],motionId?:string)=>void;onLiveMotion?:(motion:LiveMotion)=>void;showOpponentDrawers?:boolean;showOpponentDrawerContents?:boolean;onTableRadialAction?:(action:TableRadialAction)=>void;radialMuted?:boolean;radialPaused?:boolean;radialChatOpen?:boolean;tableControlPrefs?:TableControlPrefs;viewRequest?:{kind:'me'|'single'|'multiple';serial:number};onFocusChange?:(kind:'me'|'single'|'multiple',view:EyeView['kind'])=>void;remoteReveal?:RoomReveal|null;onDismissReveal?:()=>void;onRevealCards?:(ids:string[],target:string)=>void;readonly?:boolean}
/** Draw ordering is global across all seats, even when Castle mats overlap.
 * Separate opponent backings from the viewer's mat and every interactable:
 * no Castle opponent playmat can paint over a card, die, drawer or control.
 * Logical Pixi parents (hit tests, transforms) are never changed. */
type TablePaintLayers={castleOpponentPlaymats:RenderLayer;
  labels:RenderLayer;accessories:RenderLayer;playmats:RenderLayer;
  buttons:RenderLayer;objects:RenderLayer};
function createTablePaintLayers():TablePaintLayers{
  return {castleOpponentPlaymats:new RenderLayer(),
    labels:new RenderLayer(),accessories:new RenderLayer(),
    playmats:new RenderLayer(),buttons:new RenderLayer(),
    objects:new RenderLayer()};
}
const FONT='Inter, ui-sans-serif, system-ui, sans-serif';
// Printed pigment, not the core's saturated UI indicator colors.
// Keep the four row identities (blue, green, gold, rose) recognizable.
const PRINTED_ZONE_INK=[0xb4c9d1,0xb5c9aa,0xdac397,0xd5b2b0] as const;
const PLAYMAT_LABEL_INK=[0x00f5ff,0x00ff87,0xffd700,0xff006e] as const;
const PRINTED_ZONE_CLOTH=[0x42555d,0x485b4c,0x5b5140,0x59484c] as const;
// Pixi book gestures and DOM camera gestures must share one pointer guard.
let activeBookPointer:number|null=null;
const COLORS={wood:0x79593b,woodDark:0x342b23,felt:0x183d39,line:0x426761,gold:0xd6b681};
// One lightweight baked lighting texture per surface, shared across board
// rebuilds. The alpha-only lighting does not modify any chosen material,
// tile dimensions, or artwork. All lighting sprites are non-interactive.
const tabletopLightCache=new Map<'floor'|'felt'|'rim',Texture>();
function tabletopLight(surface:'floor'|'felt'|'rim'):Texture|null{
  const cached=tabletopLightCache.get(surface);
  if(cached&&!cached.destroyed)return cached;
  const size=512,canvas=document.createElement('canvas');
  canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const pool=ctx.createRadialGradient(size*.35,size*.25,0,size*.47,size*.43,size*.75);
  pool.addColorStop(0,surface==='floor'?'rgba(255,225,170,.12)':surface==='felt'?'rgba(222,243,212,.09)':'rgba(255,233,195,.12)');
  pool.addColorStop(.42,'rgba(255,235,200,0)');
  pool.addColorStop(1,surface==='floor'?'rgba(4,8,11,.46)':surface==='felt'?'rgba(3,13,9,.29)':'rgba(4,8,11,.18)');
  ctx.fillStyle=pool;ctx.fillRect(0,0,size,size);
  const direction=ctx.createLinearGradient(0,0,size,size);
  direction.addColorStop(0,'rgba(255,237,202,.09)');
  direction.addColorStop(.48,'rgba(255,237,202,0)');
  direction.addColorStop(1,'rgba(0,0,0,.15)');
  ctx.fillStyle=direction;ctx.fillRect(0,0,size,size);
  if(surface==='floor'){
    // Ambient room falloff: the table's nearby floor remains readable,
    // while the distant corners fall into a quiet neutral shadow.
    const ambient=ctx.createRadialGradient(size*.49,size*.46,size*.22,size*.49,size*.46,size*.73);
    ambient.addColorStop(0,'rgba(0,0,0,0)');
    ambient.addColorStop(.65,'rgba(5,9,12,.055)');
    ambient.addColorStop(1,'rgba(5,9,12,.28)');
    ctx.fillStyle=ambient;ctx.fillRect(0,0,size,size);
  }
  const texture=Texture.from(canvas);tabletopLightCache.set(surface,texture);return texture;
}
// Baked soft ambient occlusion for the actual felt perimeter. The texture
// is transparent elsewhere, so it needs neither a Pixi mask nor a blur
// filter, and replaces the stack of hard concentric recess strokes.
let feltRecessTexture:Texture|null=null;
function feltRecessSprite(polygon:readonly number[]):Sprite|null{
  const xs=polygon.filter((_,i)=>i%2===0),ys=polygon.filter((_,i)=>i%2===1);
  const left=Math.min(...xs),top=Math.min(...ys);
  const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
  if(w<=0||h<=0)return null;
  if(!feltRecessTexture||feltRecessTexture.destroyed){
    const size=512,canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    const path=()=>{
      ctx.beginPath();
      for(let i=0;i<polygon.length;i+=2){
        const x=(polygon[i]-left)/w*size,y=(polygon[i+1]-top)/h*size;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
    };
    ctx.save();path();ctx.clip();
    // One offline raster of a physically darkened perimeter, with a
    // soft transition to untouched felt instead of a visible black ring.
    for(let i=12;i>=1;i--){
      path();ctx.lineWidth=i*.9;
      ctx.strokeStyle='rgba(3,12,9,'+(i<3?.11:.035)+')';
      ctx.stroke();
    }
    ctx.restore();
    feltRecessTexture=Texture.from(canvas);
  }
  const sprite=new Sprite({texture:feltRecessTexture});
  sprite.position.set(left,top);sprite.width=w;sprite.height=h;
  sprite.eventMode='none';return sprite;
}
// Cache the table's soft room-scale cast shadow. The shape is baked once
// with Canvas2D; subsequent board rebuilds only instantiate a sprite.
let roomShadowTexture:Texture|null=null;
function roomShadowSprite(points:readonly {x:number;y:number}[]):Sprite|null{
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const left=Math.min(...xs),top=Math.min(...ys);
  const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
  if(w<=0||h<=0)return null;
  const pad=Math.max(w,h)*.065;
  if(!roomShadowTexture||roomShadowTexture.destroyed){
    const size=512,canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    const sx=size/(w+pad*2),sy=size/(h+pad*2);
    const outline=(dx:number,dy:number)=>{
      ctx.beginPath();
      points.forEach((p,i)=>{
        const x=(p.x-left+pad)*sx+dx,y=(p.y-top+pad)*sy+dy;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      });
      ctx.closePath();
    };
    // Two broad soft shadows, rendered once, followed by a small tight
    // contact shadow. All are underneath the opaque tabletop.
    ctx.fillStyle='rgba(1,5,5,.32)';
    ctx.shadowColor='rgba(0,5,5,.65)';ctx.shadowBlur=15;
    ctx.shadowOffsetX=3;ctx.shadowOffsetY=7;
    outline(2,4);ctx.fill();
    ctx.shadowBlur=4;ctx.shadowColor='rgba(0,0,0,.68)';
    ctx.shadowOffsetX=1;ctx.shadowOffsetY=2;
    outline(1,2);ctx.fill();
    roomShadowTexture=Texture.from(canvas);
  }
  const sprite=new Sprite({texture:roomShadowTexture});
  sprite.position.set(left-pad,top-pad);
  sprite.width=w+pad*2;sprite.height=h+pad*2;
  sprite.eventMode='none';return sprite;
}
const rgb=(s:string)=>parseInt(s.replace('#',''),16)||0x95b7b2;
/** Unified walnut/brass button casing, matching the actual wooden side drawers
 * and the action-screen frame. Preserve original radii, hitboxes and gestures. */
/** The ORIGINAL tiny merge silhouette: the same concentric walnut rings,
 * rendered as a fixed screen-space overlay. Nothing here inherits camera scale. */
function createEyeStyleCounter(value:number,finish:string,selectable=true,held=false):HTMLButtonElement{
  const p=drawerPalette(finish),ns='http://www.w3.org/2000/svg';
  const button=document.createElement('button');
  button.type='button';
  button.className='seneternal-stack-count'+(held?' is-held':'');
  button.setAttribute('aria-label',selectable
    ?'Select all '+value+' cards in this stack'
    :'Card counter: '+value);
  button.title=button.getAttribute('aria-label')??'Card counter';
  if(!selectable){button.tabIndex=-1;button.style.pointerEvents='none';}
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 34 34');
  svg.setAttribute('width',String(TABLE_MEDALLION_DIAMETER));
  svg.setAttribute('height',String(TABLE_MEDALLION_DIAMETER));
  svg.setAttribute('aria-hidden','true');
  // Identical manufactured finish to the native Pixi playmat hardware.
  const face=document.createElementNS(ns,'image');
  face.setAttribute('href',physicalControlImage(finish,held));
  face.setAttribute('x','0');face.setAttribute('y','0');
  face.setAttribute('width','34');face.setAttribute('height','34');
  svg.appendChild(face);
   const text=document.createElementNS(ns,'text');
  const num=String(value);
  text.textContent=num;text.setAttribute('x','17');text.setAttribute('y','18');
  text.setAttribute('text-anchor','middle');text.setAttribute('dominant-baseline','middle');
  text.setAttribute('font-size',num.length>=4?'11':num.length===3?'14':'19');
  text.setAttribute('font-family','Inter,system-ui,sans-serif');
  text.setAttribute('font-weight','800');text.setAttribute('fill','#fff1d0');
  text.setAttribute('stroke',p.deep);text.setAttribute('stroke-width','.45');
  text.setAttribute('paint-order','stroke');
  svg.appendChild(text);button.appendChild(svg);
  return button;
}
function woodenControl(radius:number,finish:string,active=false):Sprite{
  const face=new Sprite({texture:physicalControlTexture(finish,active)});
  face.anchor.set(.5);
  // Preserve world-size, center and hit region; the backing raster includes
  // a very small contact shadow within the existing diameter.
  face.width=radius*2+2;face.height=radius*2+2;
  face.eventMode='none';
  return face;
}
// These are the actual approved medallions, isolated from the reference
// artwork rather than redrawn. Preserve their original colors, relief,
// glow and aspect ratio. Decode before the first tabletop frame.
const approvedViewControlUrls={
  castle:new URL('./castle-medallion.webp',import.meta.url).href,
  eye:new URL('./eye-medallion.webp',import.meta.url).href
};
type ApprovedViewControl=keyof typeof approvedViewControlUrls;
const approvedViewTextures:Partial<Record<ApprovedViewControl,Texture>>={};
const engravedMedallions=new EngravedMedallions();
async function preloadApprovedViewControl(kind:ApprovedViewControl){
  const texture=await Assets.load<Texture>(approvedViewControlUrls[kind]);
  texture.source.autoGenerateMipmaps=true;
  texture.source.maxAnisotropy=8;
  approvedViewTextures[kind]=texture;
  await engravedMedallions.loadReference(kind,approvedViewControlUrls[kind]);
  approvedViewTextures[kind]=engravedMedallions.referenceNormal(kind)??texture;
}
function approvedViewControl(kind:ApprovedViewControl,radius:number,finish:string):Sprite{
  const texture=approvedViewTextures[kind];
  if(!texture||texture.destroyed)return woodenControl(radius,finish);
  const face=new Sprite({texture});
  face.anchor.set(.5);
  face.width=radius*2+2;face.height=radius*2+2;
  face.eventMode='none';
  return face;
}
function bindMedallionHover(owner:Container,face:Sprite,hover:Texture|undefined){
  if(!hover)return;
  const normal=face.texture;
  owner.on('pointerover',()=>{face.texture=hover;});
  const reset=()=>{face.texture=normal;};
  owner.on('pointerout',reset);
  owner.on('pointerupoutside',reset);
  owner.on('pointercancel',reset);
}
function bindApprovedHover(owner:Container,kind:ApprovedViewControl){
  const face=owner.children[0];
  if(face instanceof Sprite)bindMedallionHover(owner,face,engravedMedallions.referenceHover(kind));
}
// Real mat anchors and original callbacks survive independently of their
// screen-space medallion. Neither camera can magnify the button artwork.
const zoneMergeMedallions=new WeakMap<Container,{seat:number;boundary:number;merged:boolean;editable:boolean;activate:()=>void}>();
function addEngravedControl(owner:Container,kind:EngravedSymbol,radius:number,active=false){
  const face=new Sprite({texture:engravedMedallions.texture(kind,active,false)});
  face.anchor.set(.5);
  face.width=radius*2+2;face.height=radius*2+2;
  face.eventMode='none';
  owner.addChild(face);
  bindMedallionHover(owner,face,engravedMedallions.texture(kind,active,true));
}
function label(text:string,size:number,color:number,weight:'normal'|'bold'='normal'){
  const t=new Text({text,resolution:Math.min(4,Math.max(2,window.devicePixelRatio||1)),style:{fontFamily:FONT,fontSize:size,fill:color,fontWeight:weight,align:'center'}});t.anchor.set(.5);return t;
}
/** Drawer engravings: a fine dark outline and offset shadow preserve
 * readability against walnut grain, felt, coin rims and every dice finish. */
function drawerLabel(text:string,size=8.8){
  const t=label(text,size,0xffedbe,'bold');
  // Preserve engraving dimensions; allocate more glyph samples before the lens.
  t.resolution=6;
  t.style.stroke={color:0x11150f,width:2.2,join:'round'};
  t.style.dropShadow={color:0x070906,alpha:.98,blur:2.2,distance:1.1,angle:Math.PI/2};
  t.style.letterSpacing=.25;
  t.eventMode='none';
  return t;
}
/** Procedure-generated finishes keep the mat crisp at any camera zoom.
 * Textures are drawn over the optional background image but under the label.
 */
function addPlaymatFinish(mat:Container,x:number,y:number,w:number,h:number,
  section:PlaymatSectionStyle,seed:number,isCenterColumn:boolean,cloth:number,hasArtwork:boolean){
  const matte=section.textureLayers.matte;
  const sandy=section.textureLayers.sandy;
  const glossy=section.textureLayers.glossy;
  const finish=new Graphics();
  finish.eventMode='none';
  // The base cloth is physical even when extra matte finish is disabled.
  // Imported artwork keeps its original colors and only receives optional
  // fine fabric modulation. One shared neutral texture serves every seat.
  if(!hasArtwork||(matte.enabled&&matte.opacity>0)){
    const texture=playmatFeltTexture();
    const thread=new TilingSprite({texture,width:Math.max(1,w-8),height:Math.max(1,h-8)});
    thread.position.set(x+4,y+4);
    thread.tileScale.set(72/texture.width);
    thread.tilePosition.set(seed*13,seed*7);
    thread.tint=hasArtwork?0xffffff:cloth;
    thread.alpha=hasArtwork?matte.opacity*.18:matte.enabled?.80+matte.opacity*.20:.80;
    thread.eventMode='none';mat.addChild(thread);
  }
  if(sandy.enabled&&sandy.opacity>0){
    // Deterministic micro-particles: no animation or random reshuffling.
    const num=Math.min(680,Math.ceil(w*h/100));
    for(let i=0;i<num;i++){
      const u=((i*73+seed*41)%997)/997,v=((i*197+seed*29)%991)/991;
      const px=x+6+u*(w-12),py=y+6+v*(h-12);
      finish.circle(px,py,i%8===0?1.35:.65);
    }
    finish.fill({color:0xc7d2b9,alpha:sandy.opacity*.6});
  }
  if(glossy.enabled&&glossy.opacity>0){
    const sheen=new Sprite({texture:playmatGlossTexture()});
    sheen.position.set(x+5,y+5);sheen.width=w-10;sheen.height=h-10;
    sheen.alpha=glossy.opacity;sheen.eventMode='none';mat.addChild(sheen);
  }
  mat.addChild(finish);
  const edge=new Sprite({texture:playmatEdgeTexture(w,h,8)});
  edge.position.set(x,y);edge.width=w;edge.height=h;
  edge.eventMode='none';mat.addChild(edge);
  if(section.innerShadow){
    const depth=section.shadowOpacity*.62;
    const shadow=new Graphics()
      .roundRect(x+3,y+3,w-6,h-6,5)
      .stroke({color:0x000000,alpha:depth*.7,width:5})
      .moveTo(x+6,y+7).lineTo(x+w-6,y+7)
      .stroke({color:0x000000,alpha:depth*.8,width:5})
      .moveTo(x+7,y+7).lineTo(x+7,y+h-7)
      .stroke({color:0x000000,alpha:depth*.65,width:4});
    shadow.eventMode='none';mat.addChild(shadow);
  }
  if(section.innerBevel){
    const bevel=new Graphics()
      .roundRect(x+2.5,y+2.5,w-5,h-5,6)
      .stroke({color:0xf4ebd2,alpha:section.bevelOpacity*.30,width:1})
      .moveTo(x+5,y+h-4).lineTo(x+w-5,y+h-4)
      .stroke({color:0x020c08,alpha:section.bevelOpacity*.75,width:2})
      .moveTo(x+w-4,y+5).lineTo(x+w-4,y+h-5)
      .stroke({color:0x02150f,alpha:section.bevelOpacity*.6,width:2});
    bevel.eventMode='none';mat.addChild(bevel);
  }
  if(section.outerBevel){
    // Both exposed outer edges and 4-unit gaps between regions are embossed.
    const outside=new Graphics()
      .roundRect(x-1,y-1,w+2,h+2,8)
      .stroke({color:isCenterColumn?0xb1a78e:0x767f70,
        alpha:section.bevelOpacity*.46,width:1.1})
      .roundRect(x-2,y-2,w+4,h+4,9)
      .stroke({color:0x000000,alpha:section.bevelOpacity*.36,width:1.8});
    outside.eventMode='none';mat.addChild(outside);
  }
}
/** The image is ALWAYS inserted directly above the base fill and below
 * procedural textures, the grid, shadows, bevels and text—even if the asset
 * loads after those layers were built. Repeat uses the current pocket's crop.
 * Span uses ONE shared mat-wide crop, masked individually by each pocket.
 */
function addPlaymatImage(mat:Container,base:Graphics,x:number,y:number,w:number,h:number,url:string,span:boolean){
  Assets.load(url).then(texture=>{
    if(mat.destroyed||base.destroyed||!texture.width||!texture.height)return;
    const sprite=new Sprite(texture);
    sprite.eventMode='none';
    const targetX=span?-TCG_MAT_WIDTH/2:x+2;
    const targetY=span?-TCG_MAT_HEIGHT/2:y+2;
    const targetW=span?TCG_MAT_WIDTH:w-4;
    const targetH=span?TCG_MAT_HEIGHT:h-4;
    const scale=Math.max(targetW/texture.width,targetH/texture.height);
    sprite.width=texture.width*scale;sprite.height=texture.height*scale;
    sprite.position.set(targetX+(targetW-sprite.width)/2,targetY+(targetH-sprite.height)/2);
    const mask=new Graphics().roundRect(x+2,y+2,w-4,h-4,6).fill(0xffffff);
    mask.eventMode='none';
    // Never append the sprite: asynchronous loading must not put a picture
    // on top of the matte/gravel/gloss, shadow, bevel or label overlays.
    mat.addChildAt(sprite,mat.getChildIndex(base)+1);
    mat.addChild(mask);
    sprite.mask=mask;
  }).catch(()=>{/* Preserve the procedural finish if a remote asset is blocked. */});
}
/** Recessed, bevel-edged TCG playing mat. Cards use exactly the same
 * cell coordinates on every client; drag release is snapped in core. */
/** A single unclipped tome for all game kinds and camera arrangements.
 * Move constraints are swept against both the permanent rack and loose dice. */
/** Project visible hardcover footprints to CSS pixels for the 3D solver. */
function bookDockGeometry(){
  const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
  const x=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
  // Keep the previous physical footprint independent of dice spacing.
  const labelBottom=top+68+3*39+DICE_RACK_LABEL_OFFSET+DICE_RACK_LABEL_HEIGHT/2;
  return rightBookDock(x,top,TCG_MAT_HEIGHT/2,TCG_MAT.cardWidth,labelBottom);
}
/** Exact visible physical deckbox hit, including drawer clipping and rotation. */
function deckboxDropAt(root:Container,point:Point):Container|null{
 const visit=(node:Container):Container|null=>{
  if(!node.visible||!node.renderable||node.destroyed||node.alpha<=0)return null;
  if(node.label==='seneternal-drawer-deckbox'&&node.hitArea instanceof Rectangle){
   const local=node.toLocal(point),hit=node.hitArea;
   if(!hit.contains(local.x,local.y))return null;
   if(node.parent?.label==='seneternal-right-drawer'&&local.x<TCG_MAT_WIDTH/2-node.parent.x-node.x)return null;
   return node;
  }
  for(const child of node.children)if(child instanceof Container){const match=visit(child);if(match)return match;}
  return null;
 };
 return visit(root);
}
const physicalPileColliders=new WeakSet<Container>();
const scoreColliderNodes=new WeakMap<Container,Map<number,Container>>();
function visibleBookColliders(root:Container,sx:number,sy:number,exclude?:Container,relativeTo?:Container,plinthOnly=false):{left:number;top:number;right:number;bottom:number;height?:number}[]{
  const colliders:{left:number;top:number;right:number;bottom:number;height?:number}[]=[];
  const visit=(node:Container)=>{
    if(!node.visible||node===exclude)return;
    if((node.label==='seneternal-physical-book'||node.label==='seneternal-drawer-deckbox'||node.label==='seneternal-score-collider'||physicalPileColliders.has(node))&&node.hitArea instanceof Rectangle){
      const hit=plinthOnly&&node.label==='seneternal-score-collider'?new Rectangle(-71,-23,142,46):bookSolidBounds.get(node)??node.hitArea;
      let left=hit.x,right=hit.x+hit.width;
      // A docked book is stencil-clipped when the drawer retracts.
      // Clip collision bounds by the same exposed local edge.
      if(node.parent?.label==='seneternal-right-drawer'){
        left=Math.max(left,TCG_MAT_WIDTH/2-node.parent.x-node.x);
      }else if(node.parent?.label==='seneternal-left-drawer'){
        right=Math.min(right,-TCG_MAT_WIDTH/2-node.parent.x-node.x);
      }
      if(left<right){
        const corners=[[left,hit.y],[right,hit.y],[right,hit.y+hit.height],[left,hit.y+hit.height]]
          .map(([x,y])=>{const global=node.toGlobal(new Point(x,y));return relativeTo?relativeTo.toLocal(global):global;});
        colliders.push({left:Math.min(...corners.map(p=>p.x))*sx,right:Math.max(...corners.map(p=>p.x))*sx,
          top:Math.min(...corners.map(p=>p.y))*sy,bottom:Math.max(...corners.map(p=>p.y))*sy,...(node.label==='seneternal-score-collider'?{height:129}:physicalPileColliders.has(node)?{height:Math.max(1,getNativeAssetHeight(node)||8)}:{})});
      }
    }
    for(const child of node.children)if(child instanceof Container)visit(child);
  };
  visit(root);return colliders;
}
const worldTableEdge=tablePolygon(BOARD_CENTER,BOARD_CENTER,TABLE_APOTHEM);
function projectedTableEdge(board:Container,sx:number,sy:number):TablePoint[]{
  return worldTableEdge.map(p=>{const at=board.toGlobal(new Point(p.x,p.y));return {x:at.x*sx,y:at.y*sy};});
}
function isOutsideTablePoint(board:Container,point:Point){return !insideTable(board.toLocal(point),worldTableEdge);}
function tableStagePoint(app:Application,x:number,y:number,height=0){
  const rect=tableCanvasRect(app.canvas),projection=activeTableProjection(app.canvas),host=app.canvas.closest<HTMLElement>('.pixi-host');
  const p=projection&&host?.dataset.nativePresented==='true'&&height>0?unprojectTableHeight(projection,x-rect.left,y-rect.top,height):tableLocalPointer(app.canvas,x,y);
  return new Point(p.x*app.screen.width/Math.max(1,rect.width),p.y*app.screen.height/Math.max(1,rect.height));
}
function pointerOutsideTable(board:Container,app:Application,event:{clientX:number;clientY:number}){
  const rect=tableCanvasRect(app.canvas);
  if(!rect.width||!rect.height)return false;
  return isOutsideTablePoint(board,tableStagePoint(app,event.clientX,event.clientY));
}
type BookSolidContacts=(mat:Container,halfWidth:number,halfHeight:number)=>DragObstacle[];
const physicalRadii=new WeakMap<Container,number>();
const sourceCoinOrigins=new WeakMap<Container,Container>();
const DRAWER_COIN_LABEL='seneternal-solid-drawer-coin';
/** Source coins are scene accessories, not persisted TableObjects. Walk
 * their live scene nodes so contact follows drawer motion and camera zoom. */
function drawerCoinNodes(root:Container):Container[]{
 const result:Container[]=[];
 const visit=(node:Container)=>{
  if(node.destroyed||!node.visible)return;
  if(node.label===DRAWER_COIN_LABEL&&node.parent?.label==='seneternal-right-drawer'){
   const exposed=node.x+node.parent.x+solidRadius(node)>TCG_MAT_WIDTH/2+4;
   if(exposed)result.push(node);
   return;
  }
  for(const child of node.children)if(child instanceof Container)visit(child);
 };
 visit(root);return result;
}
function drawerCoinSolids(root:Container,sx:number,sy:number){
 return drawerCoinNodes(root).flatMap(piece=>{const p=projectedSolid(piece,sx,sy);return p?[{...p,kind:'coin' as const}]:[];});
}
function solidRadius(piece:Container){return physicalRadii.get(piece)??0;}
function projectedRadius(piece:Container,sx:number,sy:number){
 const p=piece.toGlobal(new Point(0,0)),q=piece.toGlobal(new Point(1,0)),r=piece.toGlobal(new Point(0,1));
 return solidRadius(piece)*Math.max(Math.hypot((q.x-p.x)*sx,(q.y-p.y)*sy),Math.hypot((r.x-p.x)*sx,(r.y-p.y)*sy));
}
function projectedSolid(piece:Container,sx:number,sy:number){
 if(piece.destroyed||!piece.visible||!solidRadius(piece))return null;
 const p=piece.toGlobal(new Point(0,0));return {x:p.x*sx,y:p.y*sy,radius:projectedRadius(piece,sx,sy)};
}
function solidDragObstacles(board:Container,pieces:ReadonlyMap<string,Container>,sx:number,sy:number,radius:number,exclude?:string,emerging?:Container){
 const result=visibleBookColliders(board,sx,sy,exclude?pieces.get(exclude):undefined).map(book=>dieAgainstBook(book,radius));
 const origin=emerging?sourceCoinOrigins.get(emerging):undefined;
 for(const source of drawerCoinNodes(board)){
  const other=projectedSolid(source,sx,sy);if(!other)continue;
  if(origin===source&&emerging){
   const p=emerging.toGlobal(new Point(0,0));
   if(leavingCoinSource({x:p.x*sx,y:p.y*sy},other,radius,other.radius))continue;
   sourceCoinOrigins.delete(emerging);
  }
  result.push(dieAgainstDie(other,radius+other.radius));
 }
 for(const [id,piece] of pieces){if(id===exclude)continue;const other=projectedSolid(piece,sx,sy);if(other)result.push(dieAgainstDie(other,radius+other.radius));}
 return result;
}
// Keep the last displayed scale on the stable table root, not the
// disposable book node. A React/Pixi rebuild must never restart at 1x
// or jump to the final size in the middle of a transition.
const bookScaleHistory=new WeakMap<Container,Map<string,number>>();
function animatedBookScale(board:Container,key:string,book:Container,initialTarget:number){
  let history=bookScaleHistory.get(board);
  if(!history){history=new Map();bookScaleHistory.set(board,history);}
  const scales=history;
  const initial=scales.get(key)??initialTarget;
  let target=initial,raf:number|null=null;
  const apply=(value:number)=>{
    if(book.destroyed)return;
    book.scale.set(value);scales.set(key,value);
  };
  const stop=()=>{if(raf!==null){cancelAnimationFrame(raf);raf=null;}};
  apply(initial);
  const resizeTo=(next:number)=>{
    if(book.destroyed||target===next)return;
    stop();target=next;
    const from=book.scale.x;
    if(Math.abs(from-next)<.0001){
      apply(next);return;
    }
    let previous=performance.now(),elapsed=0;
    const tick=(now:number)=>{
      raf=null;if(book.destroyed)return;
      elapsed+=Math.max(0,Math.min(34,now-previous));previous=now;
      apply(bookScaleFrame(from,next,elapsed));
      if(elapsed<BOOK_SCALE_DURATION_MS)raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
  };
  book.on('destroyed',stop);
  resizeTo(initialTarget);
  return resizeTo;
}
function placePersistentBook(board:Container,bookKey:string,mat:Container,layers:TablePaintLayers,
  design:Props['bookDesign'],offset:Props['bookOffset'],state:GameState,
  readonly:boolean,onOpen:()=>void,onMove:Props['onBookMove'],
  getSolidContacts:BookSolidContacts,dock:Props['bookDock'],freeScale:BookFreeScale,drawer?:Container,deckbox=false,onHold?:()=>void):void{
  const rightSlot=bookDockGeometry(),slot={...rightSlot,x:deckbox?rightSlot.x:-rightSlot.x},width=slot.width,height=slot.height;
  const home=tableBookHome(TCG_MAT_WIDTH,TCG_MAT_HEIGHT,width*freeScale,height*freeScale);
  const docked=Boolean(drawer&&(deckbox?dock==='right':dock==='left'||dock==='right'));
  const book=deckbox?makeDrawerDeckbox(width,height):makePseudo3DBook(design,width,height);
  book.label=deckbox?'seneternal-drawer-deckbox':'seneternal-physical-book';
  const physical=bookSolidBounds.get(book)??new Rectangle(-width/2,-height/2,width,height);
  const halfWidth=physical.width/2,halfHeight=physical.height/2;
  const resizeTo=deckbox?(_scale:number)=>book.scale.set(1):animatedBookScale(board,bookKey,book,docked?1:freeScale);
  const attach=(toDrawer:boolean)=>{
    if(toDrawer&&drawer){
      if(book.parent===mat)layers.objects.detach(book);
      drawer.addChild(book);resizeTo(1);book.position.set(slot.x,slot.y);
    }else{
      mat.addChild(book);layers.objects.attach(book);resizeTo(freeScale);
    }
  };
  attach(docked);
  if(!docked)book.position.set(home.x+offset.x,home.y+offset.y);
  if(readonly){book.eventMode='none';return;}
  book.eventMode='static';book.cursor='grab';
  book.on('pointerdown',event=>{
    if(event.button!==0)return;
    event.stopPropagation();activeBookPointer=event.pointerId;
    const stage=document.querySelector<HTMLCanvasElement>('.pixi-host canvas');
    if(!stage){activeBookPointer=null;return;}
    const rect=tableCanvasRect(stage);
    const from=new Point(event.global.x,event.global.y);
    const origin=mat.toLocal(book.toGlobal(new Point(0,0)));
    let moved=false,dockCandidate=false,holdTimer:number|undefined;
    const wallGesture={};
    const pressedAt=performance.now();
    const rack=(scale:number)=>{
      const rightDrawer=mat.children.find(child=>child.label==='seneternal-right-drawer');
      const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
      const dice=rightDrawer&&Math.abs(rightDrawer.x)<2?diceRackLocations(rightSlot.x+rightDrawer.x,top,rightSlot.y-rightSlot.height*1.06/2)
        .map(p=>bookAgainstDie(p,dieContactRadius(6)*DICE_SOURCE_RACK_SCALE,halfWidth*scale,halfHeight*scale)):[];
      const solids=visibleBookColliders(board,1,1,book,mat).map(o=>({
        left:o.left-halfWidth*scale,right:o.right+halfWidth*scale,
        top:o.top-halfHeight*scale,bottom:o.bottom+halfHeight*scale,radius:0.001
      }));
      return [...dice,...solids];
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==event.pointerId)return;
      e.stopPropagation();if(e.cancelable)e.preventDefault();
      const projected=tableLocalPointer(stage,e.clientX,e.clientY);
      const global=activeTableProjection(stage)?new Point(projected.x*stage.clientWidth/rect.width,projected.y*stage.clientHeight/rect.height):new Point(from.x+(e.clientX-event.clientX)*stage.clientWidth/rect.width,
        from.y+(e.clientY-event.clientY)*stage.clientHeight/rect.height);
      const start=mat.toLocal(from),target=mat.toLocal(global);
      const destination={x:origin.x+target.x-start.x,y:origin.y+target.y-start.y};
      if(!moved&&(deckbox?Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<=DECKBOX_DRAG_SLOP:Math.hypot(destination.x-origin.x,destination.y-origin.y)<=4))return;
      if(!moved){
        moved=true;if(holdTimer!==undefined)window.clearTimeout(holdTimer);
        if(docked){attach(false);book.position.set(origin.x,origin.y);}
      }
      dockCandidate=Boolean(drawer&&nearRightBookDock(destination.x,destination.y,slot,drawer.x));
      // Only change the animation target when crossing the dock boundary.
      // Reversals start at the current rendered size, not an old endpoint.
      const nearSlot=!!drawer&&Math.abs(destination.x-slot.x-drawer.x)<=slot.width*.5&&Math.abs(destination.y-slot.y)<=slot.height*.5;
      const targetScale=nearSlot?1:freeScale;
      resizeTo(targetScale);
      // Reserve the larger of current and destination footprints so the
      // animated cover cannot grow through a stationary coin or die.
      const scale=Math.max(book.scale.x,targetScale);
      const current={x:book.x,y:book.y};
      let adjusted=destination;
      const host=stage.closest<HTMLElement>('.pixi-host');
      if(host?.dataset.tableView==='versus'&&rect.width>0&&rect.height>0){
        const worldFrom=mat.toGlobal(new Point(current.x,current.y)),worldTo=mat.toGlobal(new Point(destination.x,destination.y));
        const axisX=mat.toGlobal(new Point(current.x+halfWidth*scale,current.y)),axisY=mat.toGlobal(new Point(current.x,current.y+halfHeight*scale));
        const sx=rect.width/Math.max(1,stage.clientWidth),sy=rect.height/Math.max(1,stage.clientHeight);
        const goal={x:worldTo.x*sx,y:worldTo.y*sy};
        const resisted=resistDuelWall(host,wallGesture,{x:worldFrom.x*sx,y:worldFrom.y*sy},goal,(Math.abs(axisX.y-worldFrom.y)+Math.abs(axisY.y-worldFrom.y))*sy);
        if(resisted!==goal)adjusted=mat.toLocal(new Point(resisted.x/sx,resisted.y/sy));
      }
      const travel=Math.hypot(adjusted.x-current.x,adjusted.y-current.y);
      const next=slideDrag(current,adjusted,[...rack(scale),...getSolidContacts(mat,halfWidth*scale,halfHeight*scale)],
        Math.max(42,Math.min(2000,travel*2.2+80)));
      book.position.set(next.x,next.y);
    };
    const cleanup=()=>{
      if(holdTimer!==undefined)window.clearTimeout(holdTimer);
      window.removeEventListener('pointermove',move,true);
      window.removeEventListener('pointerup',finish,true);
      window.removeEventListener('pointercancel',finish,true);
      book.off('destroyed',cleanup);
      if(activeBookPointer===event.pointerId)activeBookPointer=null;
    };
    const finish=(e:PointerEvent)=>{
      if(e.pointerId!==event.pointerId)return;
      e.stopPropagation();cleanup();
      if(e.type==='pointercancel'){
        if(moved){if(docked)attach(true);else{resizeTo(freeScale);book.position.set(origin.x,origin.y);}}
        return;
      }
      if(!moved){if(deckbox&&onHold&&deckboxIntent(performance.now()-pressedAt,false)==='hold')onHold();else onOpen();return;}
      if(mat.parent===board&&(isOutsideTablePoint(board,book.toGlobal(new Point(0,0)))||isOutsideTablePoint(board,new Point(from.x+(e.clientX-event.clientX)*stage.clientWidth/rect.width,from.y+(e.clientY-event.clientY)*stage.clientHeight/rect.height)))){
        if(docked)attach(true);else{resizeTo(freeScale);book.position.set(origin.x,origin.y);}
        return;
      }
      if(drawer&&dockCandidate&&Math.abs(drawer.x)<2&&
         ![...rack(1),...getSolidContacts(mat,halfWidth,halfHeight)].some(o=>overlapsDragObstacle(slot,o))){
        attach(true);onMove({x:0,y:0},deckbox?'right':'left');return;
      }
      resizeTo(freeScale);
      const point={x:book.x,y:book.y};
      const scale=Math.max(book.scale.x,freeScale);
      const safe=slideDrag(point,point,[...rack(scale),...getSolidContacts(mat,halfWidth*scale,halfHeight*scale)]);
      book.position.set(safe.x,safe.y);
      onMove({x:safe.x-home.x,y:safe.y-home.y},'free');
    };
    window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',finish,true);window.addEventListener('pointercancel',finish,true);
    book.on('destroyed',cleanup);
    if(deckbox&&onHold)holdTimer=window.setTimeout(()=>{if(!moved&&!book.destroyed){cleanup();onHold();}},DECKBOX_HOLD_MS);
  });
}
const tableSettingsGears=new WeakSet<Container>();
function drawTcgMats(
  board:Container,layers:TablePaintLayers,state:GameState,viewerSeat:number,readonly:boolean,
  opacity:number,hoverMs:number,playmat:PlaymatAppearance,labelScale:number,
  bookDesign:Props['bookDesign'],bookDock:Props['bookDock'],bookOffset:Props['bookOffset'],bookFreeScale:BookFreeScale,onBookOpen:()=>void,onBookMove:Props['onBookMove'],
  onToggleRelation:(seat:number,choice:'enemy'|'ally')=>void,
  onFocusCastleSeat:(seat:number)=>void,
  selectedOpponent:number|null,relations:Readonly<Record<number,OpponentRelation>>,
  onMerge:(seat:number,boundary:number,merged:boolean)=>void,
  onEyeTap:()=>void,onEyeHold:()=>void,onCastleTap:()=>void,onCastleHold:()=>void,onOpenTcgSettings:()=>void,castleActive:boolean,castleMode:CastleMode|'focus',castleBaseMode:CastleMode,focused:Readonly<CastleSideFocus>,onCycleOpponent:(direction:'left'|'right',sourceSeat:number)=>void,onControlDown:(pointerId:number)=>void,
  hoverTimers:Set<number>,seatLayers:Map<number,Container>|null,
  eyeHoldMs:number,selectedEnemy:number|null,
  drawerState:{left:boolean;right:boolean},drawerGroups:Map<number,Container>,drawerTabs:Map<number,Container>,onToggleDrawer:(side:-1|1)=>void,onEyeReady:(button:Container)=>void,
  onCastleReady:(button:Container)=>void,onMergeReady:(button:Container)=>void,handPlayMode:boolean,
  getSolidContacts:BookSolidContacts,onOpenDeckbuilder:(intent:DeckboxIntent)=>void,showOpponentDrawers=false,showOpponentDrawerContents=false
){
  const drawnSeats=seatLayers
    ? [...seatLayers.keys()]
    : Array.from({length:12},(_,i)=>i);
  for(const seat of drawnSeats){
    // Personal appearance belongs only to the current viewer's own mat.
    // Opponents use the default appearance in both table and versus views.
    const seatActor=state.players.find(p=>p.seat===seat)?.id;
    const remoteAppearance=seatActor?state.appearances?.[seatActor]:undefined;
    const seatPlaymat=seat===viewerSeat?playmat:
      remoteAppearance?.playmat??playmatAppearanceForSeat(playmat,viewerSeat,seat);
    const inactive=seat!==viewerSeat&&!state.players.some(p=>p.seat===seat);
    const regionTextScale=seat===viewerSeat?labelScale:remoteAppearance?.labelScale??1.25;
    const parent=seatLayers?.get(seat)??board;
    const cells=tcgMatCells(seat);
    const topLeft=cells.find(c=>c.column===0&&c.row===0)!;
    const bottomRight=cells.find(c=>c.column===2&&c.row===3)!;
    const mat=new Container();
    const seatDrawers=new Map<number,Container>();
    mat.position.set((topLeft.x+bottomRight.x)/2,(topLeft.y+bottomRight.y)/2);
    mat.rotation=topLeft.angle;
    parent.addChild(mat);
    // A transform-only mat owns separate painter surfaces. Its masked
    // drawers must not be nested inside the playmat's render layer.
    const surface=new Container();surface.label='canonical-playmat:'+seat;
    mat.addChild(surface);
    layers[playmatPaintLayer(castleActive,seat,viewerSeat)].attach(surface);
    if(castleActive&&seat!==viewerSeat){
      // The actual playmat surface focuses a classified Castle opponent.
      // Child controls and draggable cards retain their own pointer input.
      // Using the transformed Pixi hit area also works for scaled All grids.
      mat.eventMode='static';
      // Navigation arrows sit ON the mat's side borders. A hit area
      // confined to the backing rectangle cuts off the outer half of
      // each arrow, causing taps to be missed after Castle focus.
      // Keep the full arrows hittable while checking the mat bounds when
      // the background itself (rather than a control) receives the tap.
      const hitMargin=19;
      mat.hitArea=new Rectangle(-TCG_MAT_WIDTH/2-hitMargin,
        -TCG_MAT_HEIGHT/2-hitMargin,
        TCG_MAT_WIDTH+2*hitMargin,TCG_MAT_HEIGHT+2*hitMargin);
      mat.cursor='pointer';
      mat.on('pointertap',event=>{
        // Interactive arrows/Sword/Shield stop propagation themselves.
        // Do not treat taps in their outside hit-circle clearance as
        // a second click on the mat; only the actual backing selects it.
        const at=mat.toLocal(event.global);
        if(Math.abs(at.x)>TCG_MAT_WIDTH/2||
           Math.abs(at.y)>TCG_MAT_HEIGHT/2)return;
        event.stopPropagation();
        onFocusCastleSeat(seat);
      });
    }
    // In enemy view, opposite edges touch the central dividing line
    // without overlap. Ally view uses normal full-height mat backings.
    const duel=seatLayers!==null;
    // The bottom side (viewer and all allies) never extends over the
    // divider; every enemy pocket stops at it, regardless of selection.
    const isEnemy=duel&&seat!==viewerSeat&&
      opponentAcrossDivider(castleActive?'castle':'eye',relations[seat]??null);
    const backingTop=duel&&!isEnemy
      ?-TCG_MAT_HEIGHT/2
      :-TCG_MAT_HEIGHT/2-8;
    const backingBottom=isEnemy
      ?TCG_MAT_HEIGHT/2
      :playmatRadialDockLine(TCG_MAT_HEIGHT);
    // A physical stitched mat backing, with a tight contact edge. In
    // versus mode keep the established divider and exact backing bounds.
    const backing=new Graphics()
      .roundRect(-TCG_MAT_WIDTH/2-8,backingTop,TCG_MAT_WIDTH+16,
        backingBottom-backingTop,duel?7:12)
      .fill({color:0x161b19})
      .stroke({color:0x080e0c,width:1.7,alpha:.84})
      .roundRect(-TCG_MAT_WIDTH/2-6,backingTop+2,TCG_MAT_WIDTH+12,
        backingBottom-backingTop-4,duel?5:10)
      .stroke({color:0x9a9580,width:.9,alpha:.55});
    backing.eventMode='none';surface.addChild(backing);
    // A stitched perimeter and narrow rubber edge are part of the physical
    // mat, with no extra geometry outside the established duel divider.
    const binding=new Sprite({texture:playmatEdgeTexture(TCG_MAT_WIDTH+16,backingBottom-backingTop,duel?7:12,true)});
    binding.position.set(-TCG_MAT_WIDTH/2-8,backingTop);
    binding.width=TCG_MAT_WIDTH+16;binding.height=backingBottom-backingTop;
    binding.eventMode='none';surface.addChild(binding);
    // Two empty trays are siblings of the mat pockets in the SAME transformed
    // container, so Castle/Eye/ordinary views all carry them automatically.
    if(seat===viewerSeat||(seatActor||seatLayers)&& (showOpponentDrawers||seatLayers)){
      const trayW=TCG_MAT.cardWidth;
      // Exact zone edges: row 1 = PLAY 02; row 3 = HAND.
      // Match the pockets, including the gaps between their rows.
      const trayTop=-TCG_MAT_HEIGHT/2+(TCG_MAT.rowHeight+TCG_MAT.gap);
      const trayBottom=TCG_MAT_HEIGHT/2;
      const trayH=trayBottom-trayTop;
      const woodFinish=seatPlaymat.sideBoxStyle??'walnut';
      for(const side of [-1,1]){
        const cx=side*(TCG_MAT_WIDTH/2+trayW/2+3),cy=(trayTop+trayBottom)/2;
        // High-resolution wood, hand-worked chamfers, brass corner pins,
        // recessed velvet, and stable baked light/shadow. The drawer remains
        // one Pixi object in the SAME tabletop coordinate system as cards.
        const tray=createDrawerBody(cx,cy,trayW,trayH,woodFinish);tray.label='canonical-drawer-body';
        const drawerGroup=new Container();
        drawerGroup.label=side===1?'seneternal-right-drawer':'seneternal-left-drawer';
        drawerGroup.eventMode='auto';
        drawerGroup.addChild(tray);
        mat.addChild(drawerGroup);
        seatDrawers.set(side,drawerGroup);
        layers.accessories.attach(drawerGroup);
        // All drawers keep a physical transform keyed by seat and side.
        drawerGroups.set(seat===viewerSeat?side:(seat+1)*10+side,drawerGroup);
        // The drawer slides UNDER the mat. Only the genuine outer wooden
        // sidewall remains uncovered (~10 tabletop units) when fully shut.
        // A stencil clips everything else behind the playmat, including
        // the dice, coins, and the book. No handles or separate controls.
        const mask=new Graphics();
        const clipWidth=Math.max(180,trayW+24+DRAWER_PULL_WIDTH+12);
        const clipX=side===1?TCG_MAT_WIDTH/2:-TCG_MAT_WIDTH/2-clipWidth;
        mask.rect(clipX,-TCG_MAT_HEIGHT/2-25,clipWidth,TCG_MAT_HEIGHT+50)
          .fill(0xffffff);
        mask.eventMode='none';
        mat.addChild(mask);
        // A regular scene-tree stencil clips the drawer in accessory layer 4.
        drawerGroup.mask=mask;
        const bodyOuterX=cx+side*(trayW+24)/2;
        const wallX=side===1?bodyOuterX-12:bodyOuterX;
        const wall=new Graphics().rect(wallX,
          cy-trayH/2-8,12,trayH+16).fill({color:0xffffff,alpha:.001});
        // This is the EXISTING outer wall: clicking it opens/closes the
        // drawer, while its wood grain remains the only visible artwork.
        wall.eventMode=seat===viewerSeat?'static':'none';
        wall.cursor=seat===viewerSeat?'pointer':'default';
        wall.on('pointerdown',e=>{
          e.stopPropagation();onControlDown(e.pointerId);
        });
        wall.on('pointertap',e=>{
          e.stopPropagation();onToggleDrawer(side as -1|1);
        });
        if(side===1&&(seat===viewerSeat||showOpponentDrawerContents)){
          const key='seneternal.deckbox.position.v1:'+state.roomId+':'+seat;
          let saved:{dock:'right'|'free';offset:{x:number;y:number}}={dock:'right',offset:{x:0,y:0}};
          if(seat===viewerSeat){try{const value=JSON.parse(localStorage.getItem(key)||'null');
            if(value?.dock==='free'&&Number.isFinite(value.offset?.x)&&Number.isFinite(value.offset?.y))saved=value;
          }catch{/* Default dock is always available. */}}
          placePersistentBook(board,key,mat,layers,bookDesign,saved.offset,state,readonly||seat!==viewerSeat,
            ()=>onOpenDeckbuilder('tap'),(point,dock)=>{try{localStorage.setItem(key,JSON.stringify({dock,offset:point}));}catch{}},
            getSolidContacts,saved.dock,1,drawerGroup,true,()=>onOpenDeckbuilder('hold'));
        }
        wall.label='canonical-invisible-hit';drawerGroup.addChild(wall);
        if(seat===viewerSeat){
          // The tab overlaps the real wooden edge by its narrow mounting
          // root; the shaped grip extends out into free tabletop space.
          const pull=new Container();pull.label='seneternal-drawer-pull';
          pull.position.set(bodyOuterX-side*5,cy);
          const closed=side===-1?drawerState.left:drawerState.right;
          const oppositionRelief=duel&&!castleActive;
          const face=createDrawerPull(woodFinish,side as -1|1,closed,oppositionRelief);
          pull.addChild(face);
          pull.on('drawer-state',(nextClosed:boolean)=>{const next=createDrawerPull(woodFinish,side as -1|1,nextClosed,oppositionRelief);face.texture=next.texture;next.destroy();});
          pull.hitArea=new Rectangle(side===1?-DRAWER_PULL_ROOT:-(DRAWER_PULL_WIDTH-DRAWER_PULL_ROOT),-DRAWER_PULL_HEIGHT/2,DRAWER_PULL_WIDTH,DRAWER_PULL_HEIGHT);
          pull.eventMode='static';pull.cursor='pointer';
          pull.on('pointerover',()=>{face.tint=0xfff2dd;});
          pull.on('pointerout',()=>{face.tint=0xffffff;});
          pull.on('pointerdown',ev=>{ev.stopPropagation();onControlDown(ev.pointerId);});
          pull.on('pointertap',ev=>{ev.stopPropagation();onToggleDrawer(side as -1|1);});
          drawerGroup.addChild(pull);drawerTabs.set(side,pull);
        }
        if(seat!==viewerSeat&&side===1&&showOpponentDrawerContents){
          const rightX=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
          const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
          const slot=bookDockGeometry();
          const locations=diceRackLocations(rightX,top,slot.y-slot.height*1.06/2);
          DICE_TYPES.forEach((sides,index)=>{
            const selectedTheme=remoteAppearance?.dice?
              DICE_THEMES.find(theme=>theme.id===resolveDiceTheme(
                normalizeDiceAppearance(remoteAppearance.dice),sides)):undefined;
            // Keep this die AND its caption within one drawer-local object:
            // no independently sorted label layer or unmasked text siblings.
            const source=new Container();
            source.position.set(locations[index].x,locations[index].y);
            source.eventMode='none';
            source.label='remote-die:'+seat+':'+sides;
             const die=makeDie(sides,undefined,0,selectedTheme?.base);
            die.scale.set(DICE_SOURCE_RACK_SCALE);
            source.addChild(die);
            const mark=drawerLabel(diceLabel(sides));
            mark.position.set(0,DICE_RACK_LABEL_OFFSET);
            source.addChild(mark);
            drawerGroup.addChild(source);
          });
          const c=remoteAppearance?.coin;
          const coinStyle:CoinAppearance={
            finish:(c?.finish as CoinAppearance['finish'])??'polished',
            shine:c?.shine??65,bevel:c?.bevel??50,size:c?.size??1
          };
          [remoteAppearance?.coinText??'1',remoteAppearance?.coinValue??10].forEach((value,index)=>{
            const source=new Container();
            source.position.set(rightX+(index===0?-15:15),top+25);
            source.eventMode='none';
            const coin=makeCoin(value,coinStyle,true,1,index===0?'#c4d8d9':'#d8b979',index===0);
            coin.scale.set(.68);source.addChild(coin);
            source.label=DRAWER_COIN_LABEL;physicalRadii.set(source,17*.68);
            const mark=drawerLabel(index===0?'∞':'∑',index===0?17.6:8.8);
            mark.position.set(0,18);mark.label='native-drawer-caption';
            source.addChild(mark);
            drawerGroup.addChild(source);
          });
        }

      }
      if(seat!==viewerSeat&&seatActor&&showOpponentDrawerContents){
        // Every player's own book remains on exposed tabletop instead of
        // disappearing beneath a closed drawer or a legacy Hidden setting.
        const remoteDesign=remoteAppearance?.bookDesign??'dragon';
        const slot=bookDockGeometry(),bw=slot.width,bh=slot.height;
        const scale=normalizeBookFreeScale(remoteAppearance?.bookFreeScale);
        const home=tableBookHome(TCG_MAT_WIDTH,TCG_MAT_HEIGHT,bw*scale,bh*scale);
        const old=remoteAppearance?.bookDock==='free'?remoteAppearance?.bookOffset:undefined;
        const remote=makePseudo3DBook(remoteDesign,bw,bh);
        remote.label='seneternal-physical-book';
        remote.eventMode='none';
        const leftDrawer=seatDrawers.get(-1);
        const remoteDocked=remoteAppearance?.bookDock!=='free'&&Boolean(leftDrawer);
        animatedBookScale(board,state.roomId+':'+seat,remote,remoteDocked?1:scale);
        if(remoteDocked&&leftDrawer){
          remote.position.set(-slot.x,slot.y);leftDrawer.addChild(remote);
        }else{
          remote.position.set(home.x+(old?.x??0),home.y+(old?.y??0));
          mat.addChild(remote);layers.objects.attach(remote);
        }
      }
    }
    if(seat===viewerSeat){
      placePersistentBook(board,state.roomId+':'+seat,mat,layers,bookDesign,bookOffset,state,readonly,onBookOpen,onBookMove,getSolidContacts,bookDock,bookFreeScale,seatDrawers.get(-1));
    }
    const cos=Math.cos(topLeft.angle),sin=Math.sin(topLeft.angle);
    // Joined center rows are rendered as ONE pocket. The side columns
    // remain four separate single-card rectangles.
    for(const cell of tcgMatRegions(seat,state.centerMerges)){
      const dx=cell.x-mat.x,dy=cell.y-mat.y;
      const x=dx*cos+dy*sin-cell.width/2;
      const y=-dx*sin+dy*cos-cell.height/2;
      const w=cell.width,h=cell.height;
      const merged=cell.column===1&&cell.lastRow>cell.row;
      const isCenterColumn=cell.column===1;
      const row=merged&&cell.row===0&&cell.lastRow===2?1:cell.row;
      const accent=PRINTED_ZONE_INK[row]??TCG_ROW_COLORS[cell.row];
      const cloth=PRINTED_ZONE_CLOTH[row]??0x3a413d;
      const section=seatPlaymat.sections[playmatSectionIndex(cell.row,cell.column)];
      // The pocket now resembles a real fabric-lined insert with a
      // thin rubber edge, instead of an illuminated black UI panel.
      const base=new Graphics()
        .roundRect(x,y,w,h,8).fill({color:0x151b19})
        .stroke({color:0x0b110e,width:1.3,alpha:.85})
        .roundRect(x+2,y+2,w-4,h-4,6)
        .fill({color:isCenterColumn?cloth:0x3a413c})
        .stroke({color:isCenterColumn?accent:0x9f9b87,
          width:merged?1.2:.8,alpha:isCenterColumn?.40:.28});
      base.eventMode='none';surface.addChild(base);
      const spanImage=seatPlaymat.imageMode==='span';
      const imageId=spanImage?seatPlaymat.spanningImageId:section.imageId;
      const image=seatPlaymat.images[imageId];
      if(image)addPlaymatImage(surface,base,x,y,w,h,image,spanImage);
      addPlaymatFinish(surface,x,y,w,h,section,seat*12+cell.row*3+cell.column,isCenterColumn,isCenterColumn?cloth:0x3a413c,Boolean(image));
      // Remove colored grid lines from both OUTER columns. Keep the
      // colored guide lines in the middle playing area unchanged.
      if(isCenterColumn){
        const grid=new Graphics();
        for(let gx=x+10;gx<x+w-5;gx+=10)grid.moveTo(gx,y+5).lineTo(gx,y+h-5);
        for(let gy=y+10;gy<y+h-5;gy+=10)grid.moveTo(x+5,gy).lineTo(x+w-5,gy);
        grid.stroke({color:accent,alpha:merged?.065:.025,width:.5});
        grid.eventMode='none';surface.addChild(grid);
      }
      const regionName=handPlayMode&&seat===viewerSeat&&cell.row===3&&cell.column===1&&cell.lastRow===3
        ?'PLAY 00':tcgRegionLabel(cell.row,cell.column,cell.lastRow);
      const ink=PLAYMAT_LABEL_INK[row]??0xfff5dc;
      const text=label(regionName,(cell.column!==1?10:merged?14:12)*regionTextScale,ink,'bold');
      // Restore strong legibility on felt and arbitrary custom artwork.
      text.resolution=4;
      text.style.fontFamily=FONT;
      text.style.letterSpacing=.65;
      text.style.stroke={color:0x0a100e,width:2.1,join:'round'};
      text.style.dropShadow={color:0x050a07,alpha:.95,blur:1.6,distance:.9,angle:Math.PI/2};
      text.alpha=1;text.eventMode='none';
      // Center EVERY center-column label. Side labels face toward the
      // middle: left reads one way, right reads the opposite way.
      text.position.set(x+w/2,y+h/2);
      if(cell.column===0)text.rotation=-Math.PI/2;
      if(cell.column===2)text.rotation=Math.PI/2;
      surface.addChild(text);
    }
    // The procedural artwork is deterministic by seat, exact appearance,
    // region geometry, local hand label and font scale. Never cache custom
    // imagery: its decoded content can change independently of preferences.
    if(inactive){const shade=new Graphics().roundRect(-TCG_MAT_WIDTH/2-8,backingTop,TCG_MAT_WIDTH+16,backingBottom-backingTop,duel?7:12).fill({color:0x92958e,alpha:.22});shade.eventMode='none';surface.addChild(shade);}
    if(!Object.keys(seatPlaymat.images??{}).length){
      setProceduralMatKey(surface,JSON.stringify(['mat-v2',seat,seat!==viewerSeat&&!state.players.some(p=>p.seat===seat),seatPlaymat.sections,regionTextScale,backingTop,backingBottom,duel,handPlayMode&&seat===viewerSeat,tcgMatRegions(seat,state.centerMerges).map(c=>[c.row,c.column,c.lastRow,c.width,c.height])]));
    }
    // No separate gold/yellow outer border beneath the mat: only the
    // central playing area keeps its colored guide lines.

    // Three lightweight hover-to-arm controls sit in the center-column
    // gutters. A merge keeps its control (shown as minus) for reversal.
    for(let boundary=0;boundary<3;boundary++){
      const index=centerMergeKey(seat,boundary);
      const merged=Boolean(state.centerMerges?.includes(index));
      const marker=new Container();
      marker.label='table-scale-control';
      const gapCenter=-TCG_MAT_HEIGHT/2+(boundary+1)*TCG_MAT.rowHeight+
        (boundary+.5)*TCG_MAT.gap;
      marker.position.set(0,gapCenter);
      marker.alpha=opacity;
      marker.eventMode=seat===viewerSeat&&!readonly?'static':'none';
      marker.hitArea=new Circle(0,0,19);
      marker.cursor='default';
      addEngravedControl(marker,merged?'minus':'plus',VIEW_BUTTON_RADIUS,merged);
      zoneMergeMedallions.set(marker,{seat,boundary,merged,editable:seat===viewerSeat&&!readonly,activate:()=>onMerge(seat,boundary,!merged)});
      onMergeReady(marker);
      if(seat===viewerSeat&&!readonly){
        let armed=false;
        let timer:number|null=null;
        const disarm=()=>{
          if(timer!==null){window.clearTimeout(timer);hoverTimers.delete(timer);timer=null;}
          armed=false;fadeControl(marker,opacity);marker.cursor='default';
        };
        const arm=()=>{
          fadeControl(marker,1);
          if(timer!==null){window.clearTimeout(timer);hoverTimers.delete(timer);}
          timer=window.setTimeout(()=>{
            if(marker.destroyed)return;
            hoverTimers.delete(timer!);timer=null;armed=true;
            fadeControl(marker,1);marker.cursor='pointer';
          },hoverMs);
          hoverTimers.add(timer);
        };
        marker.on('pointerover',arm);
        marker.on('pointerout',disarm);
        marker.on('pointercancel',disarm);
        marker.on('pointerupoutside',disarm);
        marker.on('pointerdown',e=>{
          if(!armed)return;
          e.stopPropagation();onControlDown(e.pointerId);
        });
        marker.on('pointertap',e=>{
          if(!armed)return;
          e.stopPropagation();
          disarm();
          onMerge(seat,boundary,!merged);
        });
      }
      mat.addChild(marker);
      layers.buttons.attach(marker);
      // The original artwork is presented by one screen-space medallion above the
      // native scene. Do not also render a tiny occluded mesh or hit target.
      marker.renderable=false;marker.eventMode='none';
    }

    // These are visual-view controls, not game commands. On the opponent's
    // rotated mat, positive local X appears on the LEFT of the screen.
    // Left = seat number decrement (counter-clockwise in full-table view).
    // Right = seat number increment (clockwise), always skipping our seat.
    if(seatLayers&&(
      !castleActive&&seat===selectedOpponent||
      castleActive&&castleArrowsVisible(viewerSeat,seat,castleMode,
        castleBaseMode,selectedOpponent,selectedEnemy,focused,relations)
    )){
      const allyHere=castleActive&&relations[seat]==='ally';
      for(const direction of ['left','right'] as const){
        const left=direction==='left';
        const button=new Container();
        // On enemy mats local +X points screen-left; on allied mats
        // the same local axis points right. Keep arrow signs consistent
        // with the screen and the numbered table seating order.
        button.position.set((left?(allyHere?-1:1):(allyHere?1:-1))*TCG_MAT_WIDTH/2,0);
        button.eventMode='static';
        button.hitArea=new Circle(0,0,19);
        button.cursor='pointer';
        button.label='table-scale-control';
        onMergeReady(button);
        // Preserve the local arrow direction on rotated opponent mats.
        const tip=allyHere?(left?-5:5):(left?5:-5);
        addEngravedControl(button,tip<0?'left':'right',16);
        button.on('pointerdown',e=>{
          if(e.button!==0)return;
          e.stopPropagation();onControlDown(e.pointerId);
        });
        button.on('pointertap',e=>{
          e.stopPropagation();
          onCycleOpponent(direction,seat);
        });
        mat.addChild(button);
        layers.buttons.attach(button);
      }
    }

    // Eye and Castle centers straddle the PLAY 03 top border,
    // symmetrically around the owning player's local mat center.
    if(seat===viewerSeat){
      // Eye and Castle inherit the table transform together, including spacing.
      const controls=new Container();
      controls.label='table-scale-control';
      const eyePosition=viewButtonPosition('eye');
      controls.position.set(0,eyePosition.y);
      mat.addChild(controls);
      const eye=new Container();
      eye.position.set(eyePosition.x,0);
      eye.eventMode='static';
      // The artwork and hit region zoom naturally with the table.
      eye.hitArea=new Circle(0,0,VIEW_BUTTON_HIT_RADIUS);
      onEyeReady(eye);
      eye.cursor='pointer';
      eye.addChild(approvedViewControl('eye',VIEW_BUTTON_RADIUS,seatPlaymat.sideBoxStyle??'walnut'));
      bindApprovedHover(eye,'eye');
      // Hold and tap are captured on the stable host, not this disposable
      // Pixi node. Multiplayer snapshots can rebuild it during a press.
      controls.addChild(eye);
      layers.buttons.attach(eye);
      // Same size as the eye and merge controls. Castle switches to the
      // classified-only battlefield, excluding every unmarked opponent.
      const castle=new Container();
      const castlePosition=viewButtonPosition('castle');
      castle.position.set(castlePosition.x,0);
      castle.eventMode='static';
      castle.cursor='pointer';
      castle.hitArea=new Circle(0,0,VIEW_BUTTON_HIT_RADIUS);
      castle.addChild(approvedViewControl('castle',VIEW_BUTTON_RADIUS,seatPlaymat.sideBoxStyle??'walnut'));
      bindApprovedHover(castle,'castle');
      onCastleReady(castle);
      // Tap retains the existing enter/exit behavior. A stationary
      // 250-ms hold toggles Castle Single / All without also tapping.
      let castleTimer:number|null=null;
      let castlePointer:number|null=null;
      let castleHeld=false;
      let castleX=0,castleY=0;
      const cancelCastleTimer=()=>{
        if(castleTimer!==null){
          window.clearTimeout(castleTimer);
          hoverTimers.delete(castleTimer);
          castleTimer=null;
        }
      };
      castle.on('pointerdown',e=>{
        if(e.button!==0)return;
        e.stopPropagation();onControlDown(e.pointerId);
        cancelCastleTimer();
        castlePointer=e.pointerId;castleHeld=false;
        castleX=e.clientX;castleY=e.clientY;
        castleTimer=window.setTimeout(()=>{
          if(castlePointer===null||castle.destroyed)return;
          hoverTimers.delete(castleTimer!);castleTimer=null;
          castleHeld=true;onCastleHold();
        },eyeHoldMs);
        hoverTimers.add(castleTimer);
      });
      castle.on('globalpointermove',e=>{
        if(castlePointer!==e.pointerId||castleTimer===null)return;
        if(Math.hypot(e.clientX-castleX,e.clientY-castleY)>7){
          castlePointer=null;cancelCastleTimer();
        }
      });
      castle.on('pointerup',e=>{
        if(castlePointer!==e.pointerId)return;
        const held=castleHeld;
        castlePointer=null;cancelCastleTimer();
        e.stopPropagation();
        if(!held)onCastleTap();
      });
      castle.on('pointerupoutside',()=>{castlePointer=null;cancelCastleTimer();});
      castle.on('pointercancel',()=>{castlePointer=null;cancelCastleTimer();});
      controls.addChild(castle);
      layers.buttons.attach(castle);
      // The gear circle is CENTERED on the exact bottom-right corner
      // where the viewer's HAND bottom border meets its right edge.
      // It stays on the mat in every view, with the same 32-unit diameter
      // and 19-unit hit radius as Eye and Castle.
      const settings=new Container();
      settings.label='table-scale-control';tableSettingsGears.add(settings);
      const position=tcgSettingsButtonPosition();
      settings.position.set(position.x,position.y);
      settings.eventMode='static';
      settings.cursor='pointer';
      settings.hitArea=new Circle(0,0,VIEW_BUTTON_HIT_RADIUS);
      addEngravedControl(settings,'settings',VIEW_BUTTON_RADIUS);
      onMergeReady(settings);
      settings.on('pointerdown',e=>{
        if(e.button!==0)return;
        e.stopPropagation();
        onControlDown(e.pointerId); // Never pan or drag the tabletop.
      });
      settings.on('pointertap',e=>{
        if(e.button!==0)return;
        e.stopPropagation();
        onOpenTcgSettings();
      });
      mat.addChild(settings);
      layers.buttons.attach(settings);
    }
    // Every other mat in Opponent Mode owns its own centered Sword and
    // Shield controls. The Eye remains exclusive to the viewer's mat.
    // These are local display choices, not multiplayer game commands.
    if(seatLayers&&seat!==viewerSeat){
        for(const choice of ['enemy','ally'] as const){
          const isSword=choice==='enemy';
          const active=relations[seat]===choice;
          const button=new Container();
          const enemySide=opponentAcrossDivider(
            castleActive?'castle':'eye',relations[seat]??null);
          // Anchor to THIS opponent's own PLAY 03 top line, not the
          // viewer's screen edge or central battlefield divider.
          const position=opponentRelationButtonPosition(choice,enemySide);
          button.position.set(position.x,position.y);
          button.eventMode='static';
          button.cursor='pointer';
          button.hitArea=new Circle(0,0,OPPONENT_RELATION_BUTTON_HIT_RADIUS);
          addEngravedControl(button,isSword?'sword':'shield',OPPONENT_RELATION_BUTTON_RADIUS,active);
          button.label='table-scale-control';
          onMergeReady(button);
          button.on('pointerdown',e=>{
            if(e.button!==0)return;
            e.stopPropagation();
            onControlDown(e.pointerId);
          });
          button.on('pointertap',e=>{
            e.stopPropagation();
            onToggleRelation(seat,choice);
          });
          mat.addChild(button);
          layers.buttons.attach(button);
        }
    }
  }
}
/** Reframe arbitrary opponent into the opposing (top) position without
 * changing a single game coordinate. Pieces remain logically at their seats.
 */
// The divider is a world-plane anchor, so zoom and pan move it with the mats.
const battleDividerOffsets=new WeakMap<Container,number>();
// Each active gesture owns its own contact state; ordinary views and
// remote motion never enter this local, visual drag response.
const duelWallContacts=new WeakMap<object,SoftWallContact>();
function resistDuelWall(host:HTMLElement|null,gesture:object,from:{x:number;y:number},target:{x:number;y:number},footprint:number){
 if(host?.dataset.tableView!=='versus'||host.dataset.battleWallY===undefined)return target;
 const center=Number(host.dataset.battleWallY),zoom=Number(host.dataset.battleWallZoom)||1;
 let contact=duelWallContacts.get(gesture);
 if(!contact){contact={};duelWallContacts.set(gesture,contact);}
 return softWallDrag(from,target,center,DUEL_WALL_DEPTH*zoom/2,footprint,duelDragPressure(zoom),contact);
}
function makeDuelSeatLayers(
  board:Container,viewerSeat:number,opponentSeat:number|null,
  relations:Readonly<Record<number,OpponentRelation>>,castleActive:boolean,
  castleMode:CastleMode|'focus',castleBaseMode:CastleMode,
  focused:Readonly<CastleSideFocus>,viewport:{width:number;height:number},
  selectedEnemy:number|null
){
  const layers=new Map<number,Container>();
  // Each Castle half is independent. Focusing one role never removes or
  // shrinks the unfocused role's grid; two focuses leave exactly three mats.
  const layout=castleActive
    ?castleIndependentFocusLayout(viewerSeat,relations,
      castleMode==='focus'?castleBaseMode:castleMode,opponentSeat,
      castleMode==='focus'?focused:{ally:null,enemy:null},
      viewport,SCORE_BATTLEFIELD_PADDING,selectedEnemy)
    :oneOnOneMatchupLayout(viewerSeat,opponentSeat!,relations,SCORE_BATTLEFIELD_PADDING);
  // Keep the existing role/focus selection, but fit the visible seats
  // against the real angled camera rather than symmetric overhead padding.
  const shown=[...layout.mats.keys()];
  const near=[viewerSeat,...shown.filter(s=>s!==viewerSeat&&castleActive&&relations[s]==='ally')];
  const far=shown.filter(s=>!near.includes(s));
  const packed=fitScoreBattlefield(viewport.width,viewport.height,near,far,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,TCG_MAT.cardWidth+18,!castleActive);
  const fitted=new Map(packed.mats.map(p=>[p.seat,p]));
  const rotation=viewerTableRotation(viewerSeat),cos=Math.cos(rotation),sin=Math.sin(rotation);
  battleDividerOffsets.set(board,(packed.dividerPlaneY-viewport.height/2)/packed.baseScale);
  // Render the viewer last so Eye/Castle controls stay on top.
  const order=[...layout.mats.keys()].filter(seat=>seat!==viewerSeat);
  order.push(viewerSeat);
  for(const which of order){
    const origin=tcgMatOrigin(which);
    const target=layout.mats.get(which)!;
    const group=new Container();
    group.pivot.set(origin.x,origin.y);
    const fit=fitted.get(which);
    if(fit){
      const x=(fit.x-viewport.width/2)/packed.baseScale,y=(fit.y-viewport.height/2)/packed.baseScale;
      group.position.set(BOARD_CENTER+x*cos+y*sin,BOARD_CENTER-x*sin+y*cos);
      group.scale.set(fit.scale/packed.baseScale);
    }else{
      group.position.set(target.x,target.y);
      group.scale.set('scale' in target&&typeof target.scale==='number'?target.scale:1);
    }
    group.rotation=target.rotation;
    board.addChild(group);layers.set(which,group);
  }
  return layers;
}
function drawBackground(board:Container,layers:TablePaintLayers,state:GameState,seat:number,playerName:string,readonly:boolean,
  opacity:number,hoverMs:number,onMerge:(seat:number,boundary:number,merged:boolean)=>void,
  onEyeTap:()=>void,onEyeHold:()=>void,onCastleTap:()=>void,onCastleHold:()=>void,onOpenTcgSettings:()=>void,onCycleOpponent:(direction:'left'|'right',sourceSeat:number)=>void,onToggleRelation:(seat:number,choice:'enemy'|'ally')=>void,onFocusCastleSeat:(seat:number)=>void,onControlDown:(id:number)=>void,hoverTimers:Set<number>,playmat:PlaymatAppearance,labelScale:number,
  bookDesign:Props['bookDesign'],bookDock:Props['bookDock'],bookOffset:Props['bookOffset'],bookFreeScale:BookFreeScale,onBookOpen:()=>void,onBookMove:Props['onBookMove'],
  duelOpponent:number|null,castleActive:boolean,castleMode:CastleMode|'focus',
  castleBaseMode:CastleMode,focused:Readonly<CastleSideFocus>,
  viewport:{width:number;height:number},
  relations:Readonly<Record<number,OpponentRelation>>,eyeHoldMs:number,
  selectedEnemy:number|null,
  drawerState:{left:boolean;right:boolean},drawerGroups:Map<number,Container>,drawerTabs:Map<number,Container>,onToggleDrawer:(side:-1|1)=>void,onEyeReady:(button:Container)=>void,
  onCastleReady:(button:Container)=>void,onMergeReady:(button:Container)=>void,handPlayMode:boolean,
  tableMaterials:TableMaterials,textureQuality:TextureQuality,customFloorPattern:string|null,getSolidContacts:BookSolidContacts,onOpenDeckbuilder:(intent:DeckboxIntent)=>void,showOpponentDrawers=false,showOpponentDrawerContents=false):Map<number,Container>|null{
  const backdrop=new Graphics().rect(0,0,BOARD_W,BOARD_W).fill(0x142723);
  backdrop.label='canonical-floor-backdrop';board.addChild(backdrop);
  const overlay=(surface:keyof TableMaterials,polygon?:number[])=>{
    const selected=tableMaterials[surface];
    const custom=surface==='floor'&&selected==='custom-pattern'&&!!customFloorPattern;
    const id=custom?selected:selected==='custom-pattern'?'slate':selected;
    const texture=custom?customFloorTexture(customFloorPattern!):
      tableMaterialTexture(id,textureQuality);
    // Every finish is a real world-space repeating material, never a
    // single enlarged raster stretched over the entire octagonal table.
    const sprite=new TilingSprite({texture,width:BOARD_W,height:BOARD_W});
    sprite.label='canonical-'+surface+'-texture';
    if(surface==='floor'){sprite.width=BOARD_W*2;sprite.height=BOARD_W*2;sprite.position.set(-BOARD_CENTER,-BOARD_CENTER);}
    sprite.eventMode='none';
    const targetTileWidth=custom?Math.min(800,texture.width*.36):
      id==='gray-felt-tile'?240:
      id==='emerald-felt-tile'?320:
      ['walnut','oak','mahogany','wood'].some(wood=>id.includes(wood))?910:
      id==='slate'||id==='marble'?1040:
      id.includes('slate')||id.includes('marble')?860:
      id.startsWith('brushed-')?670:
      id.includes('felt')?240:720;
    // Keep the exact same apparent grain scale in Balanced, High and Ultra:
    // quality controls texels per inch, NOT how big the material pattern is.
    const pixelScale=targetTileWidth/Math.max(1,texture.width);
    sprite.tileScale.set(pixelScale);
    sprite.alpha=1;
    board.addChild(sprite);
    if(polygon){
      const mask=new Graphics().poly(polygon).fill(0xffffff);
      mask.eventMode='none';board.addChild(mask);sprite.mask=mask;
    }
  };
  const illuminate=(surface:'floor'|'felt'|'rim',polygon?:number[])=>{
    const texture=tabletopLight(surface);if(!texture)return;
    const light=new Sprite({texture});light.width=BOARD_W;light.height=BOARD_W;
    if(surface==='floor')light.label='canonical-floor-light';
    light.eventMode='none';board.addChild(light);
    if(polygon){const mask=new Graphics().poly(polygon).fill(0xffffff);
      mask.eventMode='none';board.addChild(mask);light.mask=mask;}
  };
  overlay('floor');
  illuminate('floor');
  if(duelOpponent!==null||castleActive){
    // The classified-only Castle and Eye opponent modes share one divider.
    // Wide felt planes fill spare screen width without deforming cards.
    const panels=new Container();
    panels.position.set(BOARD_CENTER,BOARD_CENTER);
    panels.rotation=-viewerTableRotation(seat);
    // Extend both colored player areas beyond any possible viewport.
    // The halves remain full-screen even on very narrow screens where
    // fitting the side arrows forces a smaller camera magnification.
    const span=BOARD_W*2;
    panels.addChild(new Graphics()
      .rect(-span/2,-BOARD_W,span,BOARD_W)
        .fill({color:0x203b35})
      .rect(-span/2,0,span,BOARD_W)
        .fill({color:0x24443b}));
    // Unlike the old flat green rectangles, both sides now show the
    // same physical wool grain at identical scale, including Castle view.
    const feltId=tableMaterials.table.includes('felt')?tableMaterials.table:'emerald-felt';
    const feltTexture=tableMaterialTexture(feltId,textureQuality);
    for(const side of [-1,1]){
      const plane=new TilingSprite({texture:feltTexture,width:span,height:BOARD_W});
      plane.position.set(-span/2,side<0?-BOARD_W:0);
      const tileWidth=feltId==='gray-felt-tile'?240:feltId==='emerald-felt-tile'?320:240;
      plane.tileScale.set(tileWidth/Math.max(1,feltTexture.width));
      plane.tileRotation=viewerTableRotation(seat);
      plane.tint=side<0?0xb8c5bf:0xffffff;
      plane.eventMode='none';panels.addChild(plane);
    }
    board.addChild(panels);
    illuminate('felt');
  }else{
    const radius=TABLE_APOTHEM/Math.cos(Math.PI/12);
    const points=Array.from({length:12},(_,i)=>{
      const a=(i*Math.PI/6)-Math.PI/2-Math.PI/12;
      return {x:BOARD_CENTER+radius*Math.cos(a),y:BOARD_CENTER+radius*Math.sin(a)};
    });
    const pts=points.flatMap(p=>[p.x,p.y]);
    const rimPts=points.map(p=>[
      BOARD_CENTER+(p.x-BOARD_CENTER)*.991,
      BOARD_CENTER+(p.y-BOARD_CENTER)*.991]).flat();
    const feltPts=points.map(p=>[
      BOARD_CENTER+(p.x-BOARD_CENTER)*.972,
      BOARD_CENTER+(p.y-BOARD_CENTER)*.972]).flat();
    // Broad soft cast shadow and tighter contact shadow give the table
    // believable elevation. The original twelve-sided footprint is intact.
    const shadow=roomShadowSprite(points);
    if(shadow){shadow.label='canonical-room-shadow';board.addChild(shadow);}
    const apron=points.flatMap(p=>[p.x+5,p.y+12]);
    const flatApron=new Graphics().poly(apron).fill(0x17120e).stroke({color:0x080809,width:7});
    flatApron.label='canonical-flat-apron';board.addChild(flatApron);
    board.addChild(new Graphics().poly(pts).fill(COLORS.woodDark)
      .stroke({color:0x110f0c,width:10}));
    board.addChild(new Graphics().poly(rimPts).fill(COLORS.wood));
    overlay('rim',rimPts);
    illuminate('rim',rimPts);
    // Directional rim bevel, using the same upper-left key light as the
    // fabric shading. Restrained metal inlay sits inside the wooden edge.
    const bevel=new Graphics();
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const nx=(a.x+b.x)/2-BOARD_CENTER,ny=(a.y+b.y)/2-BOARD_CENTER;
      const facing=-(nx+ny)/Math.max(1,Math.hypot(nx,ny)*Math.SQRT2);
      bevel.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({
        color:facing>0?0xffdfab:0x08090a,width:3,
        alpha:.18+Math.abs(facing)*.42});
      // Fine miter joinery is visible on each timber segment. Keep it in
      // the existing bevel geometry rather than adding decorative objects.
      const ix=BOARD_CENTER+(a.x-BOARD_CENTER)*.973;
      const iy=BOARD_CENTER+(a.y-BOARD_CENTER)*.973;
      const ox=BOARD_CENTER+(a.x-BOARD_CENTER)*.991;
      const oy=BOARD_CENTER+(a.y-BOARD_CENTER)*.991;
      bevel.moveTo(ox,oy).lineTo(ix,iy)
        .stroke({color:0x21150f,width:1.3,alpha:.65});
      bevel.moveTo(ox+.8,oy+.8).lineTo(ix+.8,iy+.8)
        .stroke({color:0xffdba2,width:.65,alpha:.18});
    }
    bevel.eventMode='none';board.addChild(bevel);
    board.addChild(new Graphics().poly(rimPts)
      .stroke({color:0x342516,width:5,alpha:.85})
      .poly(rimPts).stroke({color:COLORS.gold,width:2,alpha:.84}));
    board.addChild(new Graphics().poly(feltPts).fill(COLORS.felt));
    overlay('table',feltPts);
    illuminate('felt',feltPts);
    const recess=feltRecessSprite(feltPts);
    if(recess)board.addChild(recess);
  }
  const seatLayers=duelOpponent===null&&!castleActive
    ?null:makeDuelSeatLayers(board,seat,duelOpponent,relations,castleActive,
      castleMode,castleBaseMode,focused,viewport,selectedEnemy);
  if(state.kind==='tcg')drawTcgMats(board,layers,state,seat,readonly,opacity,hoverMs,playmat,labelScale,
    bookDesign,bookDock,bookOffset,bookFreeScale,onBookOpen,onBookMove,
    onToggleRelation,onFocusCastleSeat,duelOpponent,relations,onMerge,
    onEyeTap,onEyeHold,onCastleTap,onCastleHold,onOpenTcgSettings,castleActive,castleMode,
    castleBaseMode,focused,onCycleOpponent,onControlDown,hoverTimers,seatLayers,
    eyeHoldMs,selectedEnemy,drawerState,drawerGroups,drawerTabs,onToggleDrawer,onEyeReady,onCastleReady,onMergeReady,handPlayMode,getSolidContacts,onOpenDeckbuilder,showOpponentDrawers,showOpponentDrawerContents);
  else{
    // Sandbox, dice, boardgame, RPG, wargame, party and custom all share
    // exactly the same player-seat origin and saved book offset as TCG.
    const at=tcgMatOrigin(seat),holder=new Container();
    holder.position.set(at.x,at.y);holder.rotation=at.angle;
    board.addChild(holder);
    placePersistentBook(board,state.roomId+':'+seat,holder,layers,bookDesign,bookOffset,state,readonly,onBookOpen,onBookMove,getSolidContacts,'free',bookFreeScale);
  }
  for(let i=0;i<12;i++){
    // Retractable HTML edge labels replace physical chair/name blocks
    // in the versus mode, preserving the full play area for cards.
    if(seatLayers)continue;
    const angle=i*Math.PI/6-Math.PI/2;
    const x=BOARD_CENTER+(TABLE_APOTHEM+34)*Math.cos(angle);
    const y=BOARD_CENTER+(TABLE_APOTHEM+34)*Math.sin(angle);
    // Draw every seat, including the local one, as IDENTICAL plain text.
    // A transparent HTML target over the local caption keeps its book
    // shelf clickable without painting another visible nameplate.
    const chair=new Container();
    chair.position.set(x,y);
    chair.rotation=playerSeatRotation(i);
    chair.addChild(new Graphics().roundRect(-78,-25,156,50,10)
      .fill(0x38271d).stroke({color:0x9f8051,width:2})
      .roundRect(-74,-21,148,42,7).fill(0x211c16).stroke({color:0x6b5131,width:1})
      .circle(-69,0,2.5).circle(69,0,2.5).fill(0xb89a61));
    const display=playerSeatName(i,i===seat?playerName:state.players.find(p=>p.seat===i)?.name);
    const seatText=label(display,22,0xf4deb0,'bold');
    if(seatText.width>138)seatText.scale.set(138/seatText.width);
    seatText.position.set(0,-1);
    chair.addChild(seatText);
    board.addChild(chair);
    layers.labels.attach(chair);
  }
  return seatLayers;
}
function recordSharedFlight(traces:DiceFlightFrame[][],parent:Container,app:Application,sx:number,sy:number,ms:number,frames:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]}[]){
  if(parent.destroyed)return;
  const origin=parent.toGlobal(new Point(0,0)),right=parent.toGlobal(new Point(1,0));
  const angle=Math.atan2((right.y-origin.y)*sy,(right.x-origin.x)*sx);
  frames.forEach((frame,i)=>{
    const trace=traces[i]??(traces[i]=[]);
    const time=Math.max(0,Math.min(6999,Math.round(ms)));
    if(trace.length>=80||trace.length&&time<trace[trace.length-1][0])return;
    const point=parent.toLocal(new Point(frame.x/sx,frame.y/sy),app.stage);
    const q=rotateFlightQuaternion(frame.quaternion,angle);
    const bounded=(v:number,max:number)=>Math.max(0,Math.min(max,v));
    const next:DiceFlightFrame=[trace.length?time:0,bounded(point.x,BOARD_W),bounded(point.y,BOARD_W),bounded(frame.altitude,500),...q];
    if(trace.length&&time===trace[trace.length-1][0])trace[trace.length-1]=next;else trace.push(next);
  });
}
function markHeldStack(piece:Container,count:number){
  const indicator=new Graphics().ellipse(0,0,44,58)
    .stroke({color:0xffdd88,width:3,alpha:.98});
  indicator.eventMode='none';
  piece.addChild(indicator);
  const text=label(String(count)+' cards',14,0xffe5a0,'bold');
  text.position.set(0,-64);text.eventMode='none';piece.addChild(text);
}
/** Fixed-elevation, top-down 2.5D deck box. Every face is procedural:
 * slight extrusion, contact shadow, inset lid, brushed edge, latch, and
 * highlights. No perspective camera or network asset is required.
 * The entire object turns as one sprite with its player's seat.
 */
function deckBoxArt(o:TableObject):Container{
  const art=new Container();
  const casing=rgb(o.color);
  // Diffuse contact shadow falls down-right; the raised base is darker
  // than the lid, giving the impression of thickness from directly above.
  art.addChild(new Graphics()
    .roundRect(-34+5,-45+12,68,94,11)
    .fill({color:0x020908,alpha:.18})
    .roundRect(-33+3,-45+9,67,94,10)
    .fill({color:0x020908,alpha:.23})
    .roundRect(-34,-41,68,94,10)
    .fill(0x0c1917)
    .stroke({color:0x101c19,width:1.5}));
  // Dark edge of the box is visible below the beveled top shell.
  art.addChild(new Graphics()
    .roundRect(-34,-45,68,93,10)
    .fill({color:0x18322e})
    .stroke({color:0x081814,width:2})
    .moveTo(-29,43).lineTo(28,43)
    .stroke({color:0x53675b,alpha:.55,width:1.4})
    .moveTo(31,-35).lineTo(31,37)
    .stroke({color:0x020b0a,alpha:.6,width:4}));
  // Soft leather/plastic lid, framed by a thin satin-brass perimeter.
  art.addChild(new Graphics()
    .roundRect(-32,-47,64,87,9)
    .fill({color:casing})
    .stroke({color:0xc4ae83,width:1.7,alpha:.85})
    .roundRect(-28,-43,56,79,7)
    .stroke({color:0xf7e3b6,width:1,alpha:.26})
    .roundRect(-25,-39,50,71,6)
    .fill({color:0x091c17,alpha:.26})
    .stroke({color:0x0c2420,width:1.5,alpha:.6}));
  // Top-left rim catches light; the far rim drops into shadow.
  art.addChild(new Graphics()
    .moveTo(-29,26).lineTo(-29,-37).quadraticCurveTo(-28,-43,-21,-43)
    .lineTo(22,-43)
    .stroke({color:0xf1e4c0,width:1.5,alpha:.44,cap:'round'})
    .moveTo(28,-36).lineTo(28,30)
    .stroke({color:0x020b0a,width:3,alpha:.45})
    .moveTo(-22,35).lineTo(24,35)
    .stroke({color:0x020c0b,width:2.2,alpha:.56}));
  // Raised hinge/seam and a centered understated Seneternal crest.
  art.addChild(new Graphics()
    .moveTo(-24,-23).lineTo(24,-23)
    .stroke({color:0x020b09,width:2.5,alpha:.66})
    .moveTo(-24,-25).lineTo(24,-25)
    .stroke({color:0xe2cea2,width:1,alpha:.5})
    .moveTo(0,-13).lineTo(13,0).lineTo(0,13).lineTo(-13,0).closePath()
    .fill({color:0x0e2722,alpha:.52})
    .stroke({color:0xc8ad79,width:1.3,alpha:.8})
    .circle(-22,-35,1.2).circle(22,-35,1.2)
    .fill({color:0xe5cc94,alpha:.74}));
  const crest=label('S',17,0xe2c991,'bold');
  crest.position.set(0,-1);crest.eventMode='none';art.addChild(crest);
  // Short front magnetic pull-tab emphasizes this is a BOX, not a card.
  art.addChild(new Graphics()
    .roundRect(-13,33,26,10,3)
    .fill(0x132420)
    .stroke({color:0xa88d61,width:1.2})
    .roundRect(-8,35,16,4,2)
    .fill({color:0xceb384,alpha:.8})
    .moveTo(-7,36).lineTo(7,36)
    .stroke({color:0xfcdf9c,alpha:.32,width:1}));
  return art;
}
/** Imported card art is rendered as DOM <img> above WebGL for CORS safety.
 * Coins need a matching DOM visual *above that artwork*, otherwise even a
 * perfectly z-sorted Pixi coin disappears behind the card's image.
 * This overlay is display-only: Pixi keeps all hit tests and drag gestures.
 */
function coinDomVisual(value:number|string,sign:1|-1,source:boolean,style:CoinAppearance,color='#d8b979',editable=false,caption?:string):HTMLDivElement{
  const root=document.createElement('div');
  root.className='seneternal-coin-above-card';
  root.dataset.finish=style.finish;
  if(editable)root.dataset.variant='editable';
  root.style.setProperty('--coin-size',String(style.size));
  root.style.setProperty('--coin-shine',String(style.shine/100));
  root.style.setProperty('--coin-bevel',String(style.bevel/100));
  root.style.setProperty('--coin-accent',color);
  const face=document.createElement('div');
  face.className='seneternal-coin-above-card-face';
  // The central value is the only face marking. Both halves remain interactive.
  const center=document.createElement('span');
  center.className='seneternal-coin-above-card-number';
  const text=String(value);
  center.textContent=text;
  center.style.fontSize=String((text.length>12?4.2:text.length>9?5.2:text.length>6?6.4:
    text.length>4?8:text.length===4?10.2:text.length===3?12:text.length===2?13.6:15)*.75)+'px';
  face.append(center);root.appendChild(face);
  if(source&&caption){
    // The label shares its coin's actual DOM visual and clipping polygon;
    // it cannot float into another layer while this drawer retracts.
    const label=document.createElement('span');
    label.className='seneternal-drawer-coin-caption';
    label.textContent=caption;
    label.setAttribute('aria-hidden','true');
    root.appendChild(label);
  }
  return root;
}
function createPiece(o:TableObject,isSelected:boolean,coinStyle:CoinAppearance,isHeldStack=false){
  const box=new Container();
  if(o.tokenCoin)physicalRadii.set(box,coinContactRadius(coinStyle.size));
  else if(o.kind==='die')physicalRadii.set(box,o.throwDice?dieContactRadius(o.sides??6):23.5);
  else if(o.kind==='miniature')physicalRadii.set(box,27);
  else if(o.kind==='marker'||o.kind==='token')physicalRadii.set(box,27.5);
  box.position.set(o.x,o.y);box.eventMode=o.locked?'none':'static';box.cursor=o.locked?'default':'grab';
  // Diffuse overhead contact shading, not the old oversized oval/rectangle.
  const shadow=new Graphics();
  if(o.kind==='die'){
    shadow.ellipse(0,5,14,6).fill({color:0x010b0a,alpha:.17});
    shadow.ellipse(0,5,10,3.8).fill({color:0x020b09,alpha:.11});
  }else{
    shadow.ellipse(3,o.tokenCoin?3:13,o.tokenCoin?7:33,o.tokenCoin?3.3:12)
      .fill({color:0x050c0b,alpha:o.tokenCoin?.14:.32});
  }
  shadow.eventMode='none';box.addChild(shadow);
  if(o.tokenCoin){
    box.hitArea=new Circle(0,0,coinContactRadius(coinStyle.size));
    const artwork=makeCoin(o.coinText??o.value??1,coinStyle,false,o.tokenSign??1,o.color,o.coinText!==undefined);
    artwork.eventMode='none';
    for(const child of artwork.children)child.eventMode='none';
    box.addChild(artwork);
    if(isSelected)box.addChild(new Graphics().circle(0,0,18*coinStyle.size*1.08).stroke({color:0x9effee,width:2.2}));
  }else if(o.kind==='deck-box'){
    // Keep its clickable footprint precise; other tabletop pieces
    // underneath or alongside remain selectable.
    box.hitArea=new Rectangle(-38,-51,76,107);
    box.addChild(deckBoxArt(o));
  }else if(o.kind==='board'){
    box.addChild(new Graphics().roundRect(-155,-103,310,206,10).fill(0x362c22).stroke({color:0xcbb68c,width:4}));
    const face=new Graphics().roundRect(-148,-95,296,190,6).fill(rgb(o.color));
    for(let i=-140;i<148;i+=37)for(let j=-91;j<95;j+=37){face.rect(i,j,37,37).fill({color:0x151d18,alpha:(Math.round(i/37)+Math.round(j/37))%2===0?.2:.04});}
    box.addChild(face);
    const t=label(o.name,12,0xf2ead7,'bold');t.position.set(0,-110);box.addChild(t);
  }else if(o.kind==='card'||o.kind==='deck'){
    box.hitArea=new Rectangle(-31,-44,62,88);
    // Slight physical sleeve thickness; the original face and clickable
    // footprint stay the same. Real imported artwork is never recolored.
    const edge=new Graphics()
      .roundRect(-30,-42,62,88,7).fill({color:0x030706,alpha:.85})
      .moveTo(-23,44).lineTo(25,44)
      .stroke({color:0xc4bba6,alpha:.45,width:1})
      .moveTo(31,-35).lineTo(31,36)
      .stroke({color:0x020605,alpha:.8,width:1.4});
    edge.eventMode='none';box.addChild(edge);
    box.addChild(new Graphics().roundRect(-31,-44,62,88,7).fill(0x101e20).stroke({color:isHeldStack?0xbb85ff:isSelected?0xf4d59b:0x6d6c60,width:isSelected||isHeldStack?3:1}));
    box.addChild(new Graphics().roundRect(-27,-40,54,80,5).fill(o.faceUp?rgb(o.color):0x253c43));
    if(o.faceUp){box.addChild(new Graphics().roundRect(-22,-31,44,42,3).fill({color:0xede8cf,alpha:.25}));
      const emblem=label('✦',29,0xf1e7d0);emblem.position.set(0,-10);box.addChild(emblem);
      const tx=label(o.name.length>12?o.name.slice(0,11)+'…':o.name,9,0x172826,'bold');tx.position.set(0,24);box.addChild(tx);
    }else{box.addChild(new Graphics().roundRect(-20,-28,40,57,4).stroke({color:0x819f98,width:1.5}).roundRect(-14,-22,28,45,3).stroke({color:0x4a746d,width:1.5}));const t=label('S',24,0xd2bb8f,'bold');box.addChild(t);}
  }else if(o.kind==='die'&&o.throwDice){
    box.hitArea=new Circle(0,0,19);
    const rolls=o.throwRolls??[];
    const heads=rolls.filter(n=>n===1).length;
    const display=o.sides===2?(rolls.length<=1?(heads?'H':'T'):heads+'H/'+(rolls.length-heads)+'T'):
      String(o.throwTotal??o.value??1);
    box.addChild(makeDie(o.sides??6,display));
    if((o.throwQuantity??1)>1){
      const quantity=label('×'+o.throwQuantity,8,0xffe7aa,'bold');
      quantity.position.set(0,25);box.addChild(quantity);
    }
  }else if(o.kind==='die'){
    box.addChild(new Graphics().roundRect(-23,-22,46,45,8).fill(0x9aa7aa).stroke({color:0x303a38,width:2}));
    box.addChild(new Graphics().roundRect(-22,-27,42,43,7).fill(rgb(o.color)).stroke({color:0xe8eadd,width:1}));
    const number=label(String(o.value||1),22,0x273d3d,'bold');number.position.set(0,-7);box.addChild(number);
    const sides=label(`D${o.sides||6}`,10,0xe2d5af,'bold');sides.position.set(0,31);box.addChild(sides);
  }else if(o.kind==='miniature'){
    box.addChild(new Graphics().ellipse(0,15,26,12).fill(0x161e1b).stroke({color:0xd8bb81,width:2}));
    box.addChild(new Graphics().roundRect(-14,-19,28,36,9).fill(rgb(o.color)).stroke({color:0xe6d7af,width:2}));
    box.addChild(new Graphics().circle(0,-24,11).fill(0xf0d6b4).stroke({color:0x5b4837,width:2}));
    const head=label('◆',12,0x425950);head.position.set(0,-24);box.addChild(head);
    const name=label(o.name.slice(0,14),10,0xf0e7d8,'bold');name.position.set(0,32);box.addChild(name);
  }else{
    box.addChild(new Graphics().circle(0,0,26).fill(0x101e1d).stroke({color:isSelected?0xf9d29a:0x8f997f,width:3}));
    box.addChild(new Graphics().circle(0,-4,24).fill(rgb(o.color)).stroke({color:0xffffff,width:1,alpha:.37}));
    const t=label(o.name.length>7?'✦':o.name, o.name.length>7?25:11,0x172c2a,'bold');t.position.set(0,-4);box.addChild(t);
  }
  // Selection is indicated through the existing card border only.
  if(o.locked){
    const lock=label('LOCKED',8,0xffd496,'bold');
    lock.position.set(0,51);lock.eventMode='none';box.addChild(lock);
  }
  // Card counts use the shared fixed-size Eye control overlay below.
  // Never draw a Pixi counter here: it would magnify with the camera.
  return box;
}
/** In opposing view, player identification retracts off-screen while a
 * small arrow tab remains visible. A 250ms dwell reveals it; without a
 * click it automatically retracts after one second. Click to pin open. */
/** In opponent view, identities stay open while hovered (or pinned).
 * A 250ms dwell opens them; after leaving, wait one second before closing.
 * Re-entering cancels the pending retraction.
 */
function RetractableSeatLabel({side,seat,idleOpacity,name}:{side:'top'|'bottom';seat:number;idleOpacity:number;name?:string}){
  const [shown,setShown]=useState(false);
  const [pinned,setPinned]=useState(false);
  const hovered=useRef(false);
  const hoverTimer=useRef<number|null>(null);
  const retractTimer=useRef<number|null>(null);
  const clear=(ref:{current:number|null})=>{
    if(ref.current!==null){window.clearTimeout(ref.current);ref.current=null;}
  };
  useEffect(()=>()=>{clear(hoverTimer);clear(retractTimer);},[]);
  const scheduleHover=()=>{
    hovered.current=true;
    clear(retractTimer);
    if(pinned||shown)return;
    clear(hoverTimer);
    hoverTimer.current=window.setTimeout(()=>{
      hoverTimer.current=null;
      if(hovered.current)setShown(true);
    },250);
  };
  const leave=()=>{
    hovered.current=false;
    clear(hoverTimer);
    if(!pinned&&shown){
      clear(retractTimer);
      retractTimer.current=window.setTimeout(()=>{
        retractTimer.current=null;
        if(!hovered.current)setShown(false);
      },1000);
    }
  };
  const toggle=()=>{
    clear(hoverTimer);
    clear(retractTimer);
    if(pinned){
      // Unpinning while hovered must not collapse the nameplate.
      setPinned(false);setShown(hovered.current);
    }else{
      setPinned(true);setShown(true);
    }
  };
  const displayName=playerSeatName(seat,name);
  return <div
    className={'opponent-seat-tab '+side+(shown?' expanded':'')}
    style={{opacity:shown?1:idleOpacity}}
    onPointerDown={event=>event.stopPropagation()}
    onPointerEnter={scheduleHover} onPointerLeave={leave}>
    <button type="button" className="opponent-seat-tab-button"
      aria-label={displayName+'. Hover to reveal or click to pin.'}
      aria-expanded={shown} aria-pressed={pinned}
      onClick={toggle}>
      <span className="opponent-seat-tab-label">
        <span className="opponent-seat-tab-title">{displayName}</span>
        <span className="opponent-seat-tab-pin">{pinned?'PINNED':'CLICK TO PIN'}</span>
      </span>
      <span className="opponent-seat-tab-grip" aria-hidden="true">{side==='top'?'⌄':'⌃'}</span>
    </button>
  </div>;
}

/** Opponent relations belong to this viewer's local identity, not the
 * shared game/replay. Record keys are numbered seats on the full table. */
function readOpponentRelations(actorId:string):Record<number,OpponentRelation>{
  try{
    const input=JSON.parse(localStorage.getItem('seneternal.opponent-relations.v1.'+
      encodeURIComponent(actorId))||'{}') as Record<string,unknown>;
    if(!input||typeof input!=='object'||Array.isArray(input))return {};
    const relations:Record<number,OpponentRelation>={};
    for(let seat=0;seat<12;seat++){
      const value=input[String(seat)];
      if(value==='enemy'||value==='ally')relations[seat]=value;
    }
    return relations;
  }catch{return {};}
}
type EyeView={
  kind:'overview'|'self'|'targeting'|'versus'|'castle';
  opponent:number|null;castleMode?:CastleMode|'focus';
  castleFocusedAlly?:number|null;castleFocusedEnemy?:number|null;
  castleSelectedEnemy?:number|null;
};
const isBattleView=(kind:EyeView['kind'])=>kind==='versus'||kind==='castle';
const scorePositionView=(kind:EyeView['kind']):ScorePositionView=>isBattleView(kind)?'battle':'overhead';
export default function TableCanvas({onDrawerState,onHandLayout,onPlayerScore,suspendRendering=false,tableMaterials,textureQuality,customFloorPattern,autoDeselect,deselectMs,cardViewHoldMs,handHoldView,heldHandPrefs=DEFAULT_HELD_HAND_PREFS,holdSelectStacks,handPlayMode,diceHoldMs,diceFadeMs,latestAction,canUndo,canRedo,onUndo,onRedo,onOpenReceipt,onInterfaceAction,bookDesign,bookCoverRevision=0,bookDock,bookOffset,bookFreeScale,onBookMove,onBookOpen,onOpenDeckbuilder,drawer,wheelMode,state,seat,playerName,actorId,selected,onSelect,onMove,onMoveStack,onMoveSelection,onMoveToHand,onMoveToDeck,onReturnToDeckbox,onDrawMat,onDrawReserve,onOpenTcgSettings,onCardAction,onGestureAction,onRadialAction,mergeOpacity,mergeHoverMs,playmat,labelScale,diceAppearance,onMergeCenter,onViewChange,coinAppearance,customCoinValue,customCoinText,onCustomCoinText,onCustomCoinValue,onTokenPlace,onTokenAdjust,onDicePlace,onDiceThrow,onDiceReroll,onLiveMotion,onCoinModify,onCoinDuplicate,showOpponentDrawers=false,showOpponentDrawerContents=false,onTableRadialAction,radialMuted=false,radialPaused=false,radialChatOpen=false,tableControlPrefs=DEFAULT_TABLE_CONTROL_PREFS,viewRequest,onFocusChange,remoteReveal,onDismissReveal,onRevealCards,readonly=false}:Props){
  const [ready,setReady]=useState(false);
  const suspendedRef=useRef(suspendRendering);suspendedRef.current=suspendRendering;
  // Perspective mode owns presentation; preserve the existing overhead scene
  // and stop its regular ticker without changing game state or seat framing.
  useEffect(()=>{if(!ready||!suspendRendering)return;const active=session.current?.app;if(!active)return;active.ticker.stop();return()=>{if(session.current?.app===active){active.ticker.start();active.render();}};},[ready,suspendRendering]);
  const initialArtwork=useRef(new Map<string,HTMLImageElement>());
  const [diceQuantities,setDiceQuantities]=useState<Record<number,number>>({});
  // A completed die roll takes LCD priority over a previously queued
  // selection until the player explicitly selects another die.
  const [showDiceSelection,setShowDiceSelection]=useState(true);
  const selectionReadout=formatDiceSelection(diceQuantities);
  const diceQuantitiesRef=useRef<Record<number,number>>({});
  const clearDiceQueueRef=useRef<()=>void>(()=>{});
  const [boxClosed,setBoxClosed]=useState<{left:boolean;right:boolean}>(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('seneternal.box.closed.v1')||'null');
      return {left:saved?.left===true,right:saved?.right===true};
    }catch{return {left:false,right:false};}
  });
  useEffect(()=>{try{localStorage.setItem('seneternal.box.closed.v1',JSON.stringify(boxClosed));}catch{}},[boxClosed]);
  const drawerGroups=useRef(new Map<number,Container>());
  const drawerTabs=useRef(new Map<number,Container>());
  // Drawer motion belongs to the physical drawer, not the disposable scene.
  const drawerSlides=useRef(new Map<number,{from:number;to:number;started:number;duration:number}>());
  const remoteDrawerState=useRef(new Map<number,boolean>());
  const drawerCallback=useRef(onDrawerState);drawerCallback.current=onDrawerState;
  const handLayoutCallback=useRef(onHandLayout);handLayoutCallback.current=onHandLayout;
  const lastSharedHandLayout=useRef('');
  const drawerShift=(side:number,closed:boolean)=>closed?-side*(TCG_MAT.cardWidth+5)*.90:0;
  const syncDrawerMotion=()=>{
    const now=performance.now();
    for(const [side,body] of drawerGroups.current){
      if(body.destroyed)continue;
      const remote=Math.abs(side)>1;
      const direction=remote?(side%10===1?1:-1):side;
      const remoteSeat=remote?(side-direction)/10-1:-1;
      const player=remote?currentState.current.players.find(p=>p.seat===remoteSeat):undefined;
      const saved=player?currentState.current.drawerClosed?.[player.id]:undefined;
      const key=direction===-1?'left':'right';
      const closed=remote?saved?.[key]??false:boxClosedRef.current[key];
      if(remote){
        const was=remoteDrawerState.current.get(side);
        if(was===undefined){body.position.x=drawerShift(direction,closed);remoteDrawerState.current.set(side,closed);}
        else if(was!==closed){
          drawerSlides.current.set(side,{from:drawerSlides.current.has(side)?body.position.x:drawerShift(direction,was),to:drawerShift(direction,closed),started:now,duration:245});
          remoteDrawerState.current.set(side,closed);
        }
      }
      const slide=drawerSlides.current.get(side);
      if(!slide){body.position.x=drawerShift(direction,closed);continue;}
      const t=Math.max(0,Math.min(1,(now-slide.started)/slide.duration));
      body.position.x=slide.from+(slide.to-slide.from)*(t*t*(3-2*t));
      if(t===1)drawerSlides.current.delete(side);
    }
  };
  const boxClosedRef=useRef(boxClosed);boxClosedRef.current=boxClosed;
  const interfaceAction=useRef(onInterfaceAction);interfaceAction.current=onInterfaceAction;
  const toggleBox=(side:-1|1)=>{
    const key=side===-1?'left':'right';
    const opening=boxClosedRef.current[key];
    // Reverse from the actual last painted position, never an endpoint.
    const from=drawerGroups.current.get(side)?.position.x??drawerShift(side,opening);
    const to=drawerShift(side,!opening);
    const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(90,245*Math.abs(to-from)/Math.abs(drawerShift(side,true)));
    drawerSlides.current.set(side,{from,to,started:performance.now(),duration});
    boxClosedRef.current={...boxClosedRef.current,[key]:!opening};
    drawerTabs.current.get(side)?.emit('drawer-state',!opening);
    setBoxClosed(boxClosedRef.current);
    drawerCallback.current?.(boxClosedRef.current);
    interfaceAction.current(opening?'Expand':'Collapse',
      key==='left'?'Left drawer':'Right drawer',
      opening?'Open drawer':'Close drawer');
  };
  useEffect(()=>{remoteDrawerState.current.clear();for(const key of drawerSlides.current.keys())if(Math.abs(key)>1)drawerSlides.current.delete(key);},[state.roomId,seat]);
  const seated=state.players.some(player=>player.id===actorId);
  useEffect(()=>{
    if(!seated||readonly)return;
    drawerCallback.current?.(boxClosedRef.current);
  },[state.roomId,actorId,seated]);
  const diceSources=useRef(new Map<number,Container>());
  const diceBadges=useRef(new Map<number,{body:Container;count:Text}>());
  const diceTrayMat=useRef<Container|null>(null);
  const dicePointer=useRef<{pointerId:number;sides:number;startX:number;startY:number;at:number;lastX:number;lastY:number;lastAt:number;speed:number;timer?:number;ghost?:Container;held?:boolean;pickup?:()=>void;history:{x:number;y:number;t:number}[]}|null>(null);
  const diceThrowAnimation=useRef<number|null>(null);
  const staticDice3D=useRef<StaticDice3DRenderer|null>(null);
  const staticDiceEntries=useRef<StaticDiePlacement[]>([]);
  const dice3DActive=useRef(false);
  const dice3DStop=useRef<(()=>void)|null>(null);
  const [dice3DError,setDice3DError]=useState<string|null>(null);
  // Remove superseded quality tiers after Pixi has finished rebuilding the
  // board; otherwise repeated 4K/2K switching would retain huge old atlases.
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      releaseUnusedMaterialTextures(Object.values(tableMaterials),textureQuality);
    },8000);
    return()=>window.clearTimeout(timer);
  },[tableMaterials,textureQuality]);

  const diceFlying=useRef<Container[]>([]);
  const throwDiceNow=useRef<(sides:number,dx:number,dy:number,elapsed:number,release?:{x:number;y:number},gentleDrop?:boolean)=>void>(()=>{});
  const motionCallback=useRef(onLiveMotion);motionCallback.current=onLiveMotion;
  const dragMotion=useRef({id:'',seq:0});
  const beginMotion=()=>{dragMotion.current={id:crypto.randomUUID(),seq:0};};
  const endMotion=()=>{const motion=dragMotion.current;if(motion.id)motionCallback.current?.({id:motion.id,seq:++motion.seq,kind:'stop'});dragMotion.current={id:'',seq:0};};
  const remoteMotion=useRef(new Map<string,RemoteMotion>());
  const remoteSeen=useRef(new Map<string,number>());
  const diceThrowCallback=useRef(onDiceThrow);diceThrowCallback.current=onDiceThrow;
  const diceRerollCallback=useRef(onDiceReroll);diceRerollCallback.current=onDiceReroll;
  const rerollPointer=useRef<{
    pointerId:number;id:string;x:number;y:number;lastX:number;lastY:number;
    at:number;held:boolean;timer:number;piece:Container;
    oldX:number;oldY:number;history:DiePointerSample[]
  }|null>(null);
  const rerollDieNow=useRef<(id:string,x:number,y:number,dx:number,dy:number,elapsed:number)=>void>(()=>{});
  const dieShownAt=useRef(new Map<string,{fingerprint:string;at:number}>());
  const observedFlights=useRef({room:'',marks:new Map<string,string>(),starts:new Map<string,number>()});
  const artworkCache=useRef(new Map<string,{img:HTMLImageElement;url:string}>());
  const syncCameraArtwork=useRef<()=>void>(()=>{});
  const play00Conceal=useRef(new Map<string,boolean>());
  const previousHandState=useRef<GameState|null>(null);
  const lastShuffleAnimated=useRef<string>('');
  const rollBubbles=useRef(new Map<string,{node:HTMLDivElement;timer:number}>());
  const showRollBubble=useRef<(id:string,result?:string)=>void>(()=>{});
  const [viewport,setViewport]=useState({width:window.innerWidth,height:window.innerHeight});
  // Docked radial follows the actual hand-zone boundary in playmat/world
  // coordinates, not viewport dimensions. Camera zoom is its only scaling.
  // HUD geometry is stored without a React rerender per pan/zoom frame.
  // Only visibility changes need to trigger a React render.
  const playerTagNode=useRef<HTMLDivElement|null>(null);
  const tablePrefsRef=useRef(tableControlPrefs);tablePrefsRef.current=tableControlPrefs;
  const radialNode=useRef<Container|null>(null);
  const radialReference=useRef<number|null>(null);
  const radialPlacement=useRef<{key:string;value:RadialPlacement}|null>(null);
  const radialActionRef=useRef(onTableRadialAction);radialActionRef.current=onTableRadialAction;
  const radialFlags=useRef({muted:radialMuted,paused:radialPaused,chat:radialChatOpen});radialFlags.current={muted:radialMuted,paused:radialPaused,chat:radialChatOpen};
  const playerTagGeometry=useRef({x:0,y:0,scale:1,width:320,outward:'bottom' as 'top'|'bottom'|'left'|'right'});

  const [eyeView,setEyeView]=useState<EyeView>({kind:'overview',opponent:null});
  const viewRef=useRef<EyeView>({kind:'overview',opponent:null});
  const [relations,setRelations]=useState<Record<number,OpponentRelation>>(()=>readOpponentRelations(actorId));
  const relationsRef=useRef(relations);relationsRef.current=relations;
  useEffect(()=>{
    try{localStorage.setItem('seneternal.opponent-relations.v1.'+
      encodeURIComponent(actorId),JSON.stringify(relations));}
    catch{/* Local storage unavailable: the current session still works. */}
  },[actorId,relations]);
  const focusChangeRef=useRef(onFocusChange);focusChangeRef.current=onFocusChange;
  const selectView=(next:EyeView)=>{
    const prior=viewRef.current;
    if(prior.kind!==next.kind||prior.opponent!==next.opponent||
      prior.castleMode!==next.castleMode||
      prior.castleFocusedAlly!==next.castleFocusedAlly||
      prior.castleFocusedEnemy!==next.castleFocusedEnemy){
      interfaceAction.current('View','Table',prior.kind+' → '+next.kind+
        (next.castleMode?' · '+next.castleMode:'')+
        (next.opponent!==null?' · P'+(next.opponent+1):''));
    }
    if(scorePositionView(prior.kind)!==scorePositionView(next.kind))scoreDragPreview.current=null;
    viewRef.current=next;setEyeView(next);
    focusChangeRef.current?.(next.kind==='castle'?'multiple':next.kind==='versus'||next.kind==='targeting'?'single':'me',next.kind);
  };
  const eyeTapHandler=useRef<()=>void>(()=>{});
  const eyeHoldHandler=useRef<()=>void>(()=>{});
  const castleTapHandler=useRef<()=>void>(()=>{});
  const castleHoldHandler=useRef<()=>void>(()=>{});
  const castleFocusHandler=useRef<(seat:number)=>void>(()=>{});
  const preferredCastleMode=useRef<CastleMode>('all');
  const lastCastleAlly=useRef<number|null>(null);
  const previousCastleView=useRef<EyeView>({kind:'self',opponent:null});
  const cycleOpponentHandler=useRef<(direction:'left'|'right',sourceSeat:number)=>void>(()=>{});
  const toggleRelationHandler=useRef<(targetSeat:number,choice:'enemy'|'ally')=>void>(()=>{});
  const focusOpponent=useRef<()=>void>(()=>{});
  const resetCamera=useRef<()=>void>(()=>{});
  const duelLayers=useRef<Map<number,Container>|null>(null);
  const selectedRef=useRef(selected);selectedRef.current=selected;
  const mount=useRef<HTMLDivElement>(null);
  const handPlayModeRef=useRef(handPlayMode);handPlayModeRef.current=handPlayMode;
  const handHoldViewRef=useRef(handHoldView);handHoldViewRef.current=handHoldView;
  const previousHandView=useRef(handHoldView);
  useEffect(()=>{
    if(previousHandView.current!==handHoldView){
      previousHandView.current=handHoldView;
      if(viewRef.current.kind==='self')requestAnimationFrame(()=>focusMyMat.current());
    }
  },[handHoldView]);
  const drawControlRefs=useRef<Container[]>([]);
  const dockedWheelRef=useRef<HTMLDivElement|null>(null);
  const dockedWheelGeometry=useRef({x:0,y:0,size:0});
  // Keep the DOM node attached across camera-driven React renders. An inline
  // ref callback is recreated on every render, detaching/re-attaching the
  // radial and momentarily restoring stale screen coordinates while panning.
  const attachDockedWheel=useCallback((node:HTMLDivElement|null)=>{
    dockedWheelRef.current=node;
    if(!node)return;
    const geometry=dockedWheelGeometry.current;
    if(geometry.size<=0)return;
    const factor=geometry.size/180;
    node.style.transform=`translate3d(${geometry.x-90*factor}px,${geometry.y}px,0) scale(${factor})`;
  },[]);
  const battleMinZoom=useRef(1);
  const eyeHitTarget=useRef<Container|null>(null);
  const castleHitTarget=useRef<Container|null>(null);
  const mergeHitTargets=useRef<Container[]>([]);
  // Exactly one reference diameter per mounted session: the actual
  // initial Eye-view opponent button footprint, not a guessed 16/34px.
  const controlReferencePixels=useRef<number|null>(null);
  const session=useRef<{app:Application;scene:Container;board:Container}|null>(null);
  const minimapCanvas=useRef<HTMLCanvasElement>(null);
  const scoreDragPreview=useRef<{seat:number;x:number;y:number}|null>(null);
  const [scoreboardOpen,setScoreboardOpen]=useState(true);
  useEffect(()=>{const root=mount.current?.parentElement;if(!ready||!root)return;const toggle=()=>setScoreboardOpen(v=>!v);root.addEventListener('seneternal-toggle-scoreboard',toggle);return()=>root.removeEventListener('seneternal-toggle-scoreboard',toggle);},[ready]);
  useEffect(()=>{
    if(!ready||state.kind!=='tcg')return;
    let frame=0,last=0;
    const paint=(now:number)=>{
      frame=requestAnimationFrame(paint);
      if(scoreboardOpen||now-last<66)return;
      const canvas=minimapCanvas.current,root=mount.current?.parentElement;
      if(!canvas||!root||!canvas.isConnected||document.hidden)return;
      last=now;
      const pixelRatio=Math.min(2,window.devicePixelRatio||1),size=Math.max(1,Math.round(canvas.clientWidth*pixelRatio));
      if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
      const radius=TABLE_APOTHEM/Math.cos(Math.PI/12),scale=size/(radius*2.16);
      ctx.translate(size/2,size/2);ctx.scale(scale,scale);
      ctx.rotate(viewerTableRotation(seat));ctx.translate(-BOARD_CENTER,-BOARD_CENTER);
      const game=currentState.current;
      const polygon=(factor:number)=>{
        ctx.beginPath();worldTableEdge.forEach((p,i)=>{const x=BOARD_CENTER+(p.x-BOARD_CENTER)*factor,y=BOARD_CENTER+(p.y-BOARD_CENTER)*factor;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();
      };
      polygon(1);ctx.fillStyle='#58412b';ctx.fill();ctx.strokeStyle='#b49762';ctx.lineWidth=1.3/scale;ctx.stroke();
      polygon(.972);ctx.fillStyle='#243c33';ctx.fill();ctx.save();ctx.clip();
      for(let s=0;s<12;s++){
        for(const cell of tcgMatRegions(s,game.centerMerges)){
          ctx.save();ctx.translate(cell.x,cell.y);ctx.rotate(cell.angle);
          ctx.fillStyle=s!==seat&&!game.players.some(p=>p.seat===s)?'#50534e':cell.column===1?'#46564b':'#343e36';
          ctx.fillRect(-cell.width/2,-cell.height/2,cell.width,cell.height);
          ctx.strokeStyle='#a99b77';ctx.lineWidth=.45/scale;ctx.strokeRect(-cell.width/2,-cell.height/2,cell.width,cell.height);ctx.restore();
        }
      }
      const byId=new Map(game.objects.map(o=>[o.id,o] as const));
      for(const o of [...game.objects].sort((a,b)=>a.order-b.order)){
        if(o.zone==='HAND')continue;
        let ancestor=o,hidden=false;const visited=new Set<string>();
        while(ancestor.carrierId&&!visited.has(ancestor.id)){
          visited.add(ancestor.id);const parent=byId.get(ancestor.carrierId);
          if(!parent||parent.zone==='HAND'||parent.zone==='DECK'){hidden=true;break;}ancestor=parent;
        }
        if(hidden)continue;
        const live=visuals.current.get(o.id);
        const x=live&&!live.destroyed?live.x:o.x,y=live&&!live.destroyed?live.y:o.y;
        if(!Number.isFinite(x)||!Number.isFinite(y))continue;
        ctx.save();ctx.translate(x,y);
        ctx.rotate(live&&!live.destroyed?live.rotation:playerSeatRotation(o.matSeat??seat)+o.rotation*Math.PI/180);
        const k=o.scale??1;ctx.scale(k,k);
        if(o.kind==='card'||o.kind==='deck'||o.kind==='deck-box'){
          ctx.fillStyle=o.zone==='DECK'||!o.faceUp?'#604932':'#e2dac1';
          ctx.fillRect(-31,-44,62,88);ctx.strokeStyle='#1a201c';ctx.lineWidth=.5/scale/k;ctx.strokeRect(-31,-44,62,88);
        }else{
          ctx.fillStyle=o.tokenCoin?'#d9b574':o.kind==='die'?'#e3e4dc':'#aab8ac';
          ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }
      // Score dots follow their actual persisted or preview position.
      // Undo the table's rotation for the numbers themselves.
      ctx.restore();
      for(let s=0;s<12;s++){
        const local=scorePositionView(viewRef.current.kind)==='overhead'&&scoreDragPreview.current?.seat===s?scoreDragPreview.current:scoreLocalPosition(game.playerScores?.[s],'overhead');
        const p=tcgMatWorld(local.x,local.y,s),value=String(game.playerScores?.[s]?.value??0);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-viewerTableRotation(seat));
        const r=9.5*pixelRatio/scale;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
        ctx.fillStyle='#142e23';ctx.fill();ctx.strokeStyle=s===seat?'#f2d18e':'#b49762';ctx.lineWidth=1*pixelRatio/scale;ctx.stroke();
        ctx.fillStyle='#c6f8d8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.min(13,30/Math.max(2,value.length))*pixelRatio/scale+'px system-ui,sans-serif';ctx.fillText(value,0,0,17*pixelRatio/scale);ctx.restore();
      }
    };
    frame=requestAnimationFrame(paint);return()=>cancelAnimationFrame(frame);
  },[ready,state.kind,seat,scoreboardOpen]);
  useEffect(()=>installTopLayerBookHover(),[]);
  const camera=useRef({zoom:MIN_TABLE_ZOOM,panX:0,panY:0});
  const updateView=useRef<()=>void>(()=>{});
  // Every Pixi control is normalized in ONE place before each render.
  // A React redraw creates new Pixi nodes, so camera-change-only sizing
  // cannot guarantee an invariant screen-space diameter.
  const syncFixedControls=useRef<()=>void>(()=>{});
  const seatRef=useRef(seat);seatRef.current=seat;
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  // Canvas pan belongs to the pointer that pressed empty space, never to a card drag.
  const panPointer=useRef<{id:number;x:number;y:number}|null>(null);
  const lastView=useRef({x:NaN,y:NaN,scale:NaN});
  const focusMyMat=useRef<()=>void>(()=>{});
  const activeFocusAnimation=useRef<number|null>(null);
  const controlPointer=useRef<number|null>(null);
  const hoverTimers=useRef(new Set<number>());
  const [gestureMenu,setGestureMenu]=useState<{id:string;x:number;y:number;inspect:boolean}|null>(null);
  const [selectedIds,setSelectedIds]=useState<string[]>([]);
  const [cardPeek,setCardPeek]=useState<string|null>(null);
  const [peekIds,setPeekIds]=useState<string[]>([]);
  const [revealIds,setRevealIds]=useState<string[]>([]);
  const [uprightActive,setUprightActive]=useState<string[]>([]);
  const opponentPeekCleanup=useRef<()=>void>(()=>{});
  useEffect(()=>()=>opponentPeekCleanup.current(),[]);
  const revealCallback=useRef(onRevealCards);revealCallback.current=onRevealCards;
  const cardControlsNode=useRef<HTMLDivElement|null>(null);
  const openPeek=(id:string,single=false)=>{const group=!single&&selectedSet.current.has(id)?[...selectedSet.current]:[id];setRevealIds([]);setUprightActive([]);setPeekIds(group);cardPeekRef.current=id;setCardPeek(id);};
  const [heldHandDrag,setHeldHandDrag]=useState<{id:string;x:number;y:number}|null>(null);
  const [handHover,setHandHover]=useState<{id:string;x:number;y:number;width:number;height:number}|null>(null);
  const [microCollapsed,setMicroCollapsed]=useState(false);
  // Local UI preference, not shared game state. Pinning does not erase
  // the user's micro-hand size, animation or inactivity settings.
  const [handPinned,setHandPinned]=useState(()=>{try{return localStorage.getItem('seneternal.held-hand.pinned.v1')==='true';}catch{return false;}});
  const handPinnedRef=useRef(handPinned);handPinnedRef.current=handPinned;
  const manualMicroReturn=useRef(false);
  const handLockNode=useRef<HTMLButtonElement>(null);
  const [deepHandRevealed,setDeepHandRevealed]=useState(false);
  const microEnabled=heldHandPrefs.microHand&&handHoldView&&state.kind==='tcg'&&!readonly;
  const microActive=microEnabled&&!handPinned&&microCollapsed;
  const handIdleActions=useRef({expand:()=>{},arm:()=>{}});
  const handMicroRef=useRef(false);handMicroRef.current=microActive;
  const handFlightRunning=useRef(false);
  const receiptScope=useRef('');
  const receivedHandIds=useRef<Set<string>|null>(null);
  const queuedHandIds=useRef(new Set<string>());
  const [incomingHandIds,setIncomingHandIds]=useState<string[]>([]);
  const revealReceivedCards=()=>{
    if(!queuedHandIds.current.size)return;
    queuedHandIds.current.clear();refreshHandLayout(v=>v+1);
    // Restart the inactivity countdown after the hand has actually opened.
    handIdleActions.current.arm();
  };
  const previousMicroMode=useRef(microActive);
  const previousFlightScope=useRef('');
  const handFlightSnapshot=useRef(new Map<string,HandFlightPose>());
  const stopHandFlight=useRef<()=>void>(()=>{});
  const readHandFlightPose=(node:HTMLElement):HandFlightPose=>{
    const style=getComputedStyle(node);
    const matrix=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform);
    const scale=Math.hypot(matrix.a,matrix.b);
    return {x:matrix.e+node.offsetWidth/2,y:matrix.f,
      angle:scale>1e-6?Math.atan2(matrix.b,matrix.a)*180/Math.PI:parseFloat(style.getPropertyValue('--micro-angle'))||0,scale};
  };
  const captureHandFlight=()=>{
    setHandHover(null);
    const snapshot=new Map<string,HandFlightPose>();
    for(const node of mount.current?.querySelectorAll<HTMLElement>('.seneternal-held-card')??[]){
      const id=node.dataset.gameCardId;
      if(id)snapshot.set(id,readHandFlightPose(node));
    }
    handFlightSnapshot.current=snapshot;
  };
  useLayoutEffect(()=>()=>stopHandFlight.current(),[]);
  // Private UI layout, scoped to the player and room; never changes game-zone coordinates.
  const handScope=useRef('');handScope.current=JSON.stringify([state.roomId,actorId,seat]);
  const handAnchors=useRef(new Map<string,Map<string,number>>());
  const [,refreshHandLayout]=useState(0);
  const anchorsForHand=()=>{
    const key=handScope.current;
    let anchors=handAnchors.current.get(key);
    if(!anchors){
      anchors=new Map();
      try{
        const saved:unknown=JSON.parse(localStorage.getItem('seneternal.held-hand.v1:'+key)||'[]');
        if(Array.isArray(saved))for(const entry of saved){
          if(Array.isArray(entry)&&typeof entry[0]==='string'&&typeof entry[1]==='number'&&Number.isFinite(entry[1]))
            anchors.set(entry[0],Math.max(0,Math.min(1,entry[1])));
        }
      }catch{/* A fresh layout is safe if local preferences are unavailable. */}
      handAnchors.current.set(key,anchors);
    }
    return anchors;
  };
  const persistHandAnchors=(anchors:Map<string,number>)=>{
    try{localStorage.setItem('seneternal.held-hand.v1:'+handScope.current,JSON.stringify([...anchors]));}catch{/* In-memory layout still works. */}
  };
  const placeHeldCards=(ids:string[],clientX:number)=>{
    const hand=mount.current?.querySelector<HTMLElement>('.seneternal-held-hand');
    const rect=hand?.getBoundingClientRect();if(!rect||rect.width<=0||!ids.length)return;
    const width=heldCardWidth(window.innerWidth,window.innerHeight);
    const anchors=anchorsForHand();
    const target=handAnchorAt(clientX-rect.left,rect.width,width);
    const incoming=new Set(ids);
    const neighbors=new Map<string,number>();
    for(const o of currentState.current.objects){
      if(o.kind!=='card'||o.zone!=='HAND'||incoming.has(o.id)||
        (o.matSeat!==seatRef.current&&o.owner!==actorId)||
        (o.owner&&o.owner!==actorId&&o.owner!=='local'))continue;
      const x=anchors.get(o.id);if(x!==undefined)neighbors.set(o.id,x);
    }
    const center=ids.length===1?snapHandAnchor(target,neighbors,rect.width,width):target;
    const step=Math.min(0.12,width*.32/Math.max(1,rect.width-width));
    const span=Math.min(1,step*(ids.length-1));
    const left=Math.max(0,Math.min(1-span,center-span/2));
    ids.forEach((id,i)=>anchors.set(id,left+(ids.length===1?0:span*i/(ids.length-1))));
    persistHandAnchors(anchors);refreshHandLayout(v=>v+1);handIdleActions.current.expand();
  };
  const heldGhostNode=useRef<HTMLDivElement|null>(null);
  const heldGhostPoint=useRef({x:0,y:0});
  const positionHeldGhost=(node:HTMLDivElement|null)=>{
    heldGhostNode.current=node;
    if(node){const p=heldGhostPoint.current;node.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%)';}
  };
  const heldHandTarget=(x:number,y:number)=>{
    if(!handHoldViewRef.current)return false;
    const hand=mount.current?.querySelector('.seneternal-held-hand');
    if(!hand)return false;
    const hit=document.elementFromPoint(x,y);
    if(hit?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop'))return false;
    // Geometry, not DOM event target: pointer capture and Pixi's canvas
    // may own the event while the card is physically above the hand.
    const rail=hand.querySelector(handMicroRef.current?'.seneternal-micro-hand-trigger':'.seneternal-hand-drop-rail')?.getBoundingClientRect();
    if(rail&&x>=rail.left&&x<=rail.right&&y>=rail.top&&y<=rail.bottom)return true;
    for(const card of hand.querySelectorAll('.seneternal-held-card:not(.is-dragging)')){
      const r=card.getBoundingClientRect();
      if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return true;
    }
    return false;
  };
  // One pointer owner for cards, independent of Pixi/DOM presentation.
  const heldPointer=useRef<number|null>(null);
  const heldCamera=useRef<{zoom:number;panX:number;panY:number}|null>(null);
  const handGesture=useRef<{pointerId:number;move:(e:PointerEvent)=>void;finish:(e:PointerEvent)=>void;cancel:()=>void}|null>(null);
  const handPointerCleanup=useRef<()=>void>(()=>{});
  // Mouse inactivity starts on leaving the hand. Touch inactivity starts on
  // release, not on pointerleave (which touch browsers synthesize).
  useEffect(()=>{
    if(!microEnabled){setMicroCollapsed(false);return;}
    let timer:number|undefined;
    let mousePoint:{x:number;y:number}|null=null;
    let mouseInside=false;
    let mousePress=false;
    let expandedFrom:DOMRect|null=null;
    const touching=new Set<number>();
    const inHand=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('.seneternal-held-card,.seneternal-micro-hand-trigger,.seneternal-depth-trigger,.seneternal-hand-lock');
    const overHand=()=>{
      if(!mousePoint)return false;
      const hit=document.elementFromPoint(mousePoint.x,mousePoint.y);
      if(inHand(hit))return true;
      if(!handMicroRef.current&&expandedFrom&&mousePoint.x>=expandedFrom.left&&mousePoint.x<=expandedFrom.right&&mousePoint.y>=expandedFrom.top&&mousePoint.y<=expandedFrom.bottom)return true;
      if(handMicroRef.current||hit?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop'))return false;
      const rail=mount.current?.querySelector('.seneternal-hand-drop-rail');
      if(!rail)return false;
      const r=rail.getBoundingClientRect(),paint=parseFloat(getComputedStyle(rail,'::before').height);
      return Number.isFinite(paint)&&mousePoint.x>=r.left&&mousePoint.x<=r.right&&mousePoint.y>=r.bottom-paint&&mousePoint.y<=r.bottom;
    };
    const clear=()=>{if(timer!==undefined)window.clearTimeout(timer);timer=undefined;};
    const arm=()=>{
      clear();
      if(handPinnedRef.current||touching.size||mousePress||mouseInside||handMicroRef.current)return;
      timer=window.setTimeout(()=>{
        timer=undefined;
        if(handPinnedRef.current||touching.size||mousePress)return;
        if(overHand()){mouseInside=true;return;}
        if(heldPointer.current!==null||handFlightRunning.current||queuedHandIds.current.size){timer=window.setTimeout(arm,32);return;}
        captureHandFlight();setDeepHandRevealed(false);setMicroCollapsed(true);
      },heldHandPrefs.idleMs);
    };
    const expand=()=>{
      clear();
      if(handMicroRef.current){
        captureHandFlight();
        expandedFrom=mount.current?.querySelector('.seneternal-micro-hand-trigger')?.getBoundingClientRect()??null;
        if(heldHandPrefs.idleDepth===100)setDeepHandRevealed(true);
      }
      setMicroCollapsed(false);handMicroRef.current=false;arm();
    };
    handIdleActions.current={expand,arm};
    const syncHover=()=>{
      const next=overHand();
      if(next===mouseInside)return;
      mouseInside=next;
      if(next)clear();else{setDeepHandRevealed(false);arm();}
    };
    const move=(event:PointerEvent)=>{
      if(event.pointerType!=='mouse')return;
      mousePoint={x:event.clientX,y:event.clientY};
      if(manualMicroReturn.current){
        const r=mount.current?.querySelector('.seneternal-micro-hand-trigger')?.getBoundingClientRect();
        if(r&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))manualMicroReturn.current=false;
      }
      if(expandedFrom&&(mousePoint.x<expandedFrom.left||mousePoint.x>expandedFrom.right||mousePoint.y<expandedFrom.top||mousePoint.y>expandedFrom.bottom))expandedFrom=null;
      syncHover();
    };
    // CSS transitions may move the hand out from under a stationary cursor.
    // Reconcile that boundary as well as physical pointer movement.
    const hoverWatch=window.setInterval(()=>{if(mousePoint&&!handMicroRef.current)syncHover();},80);
    const leave=()=>{manualMicroReturn.current=false;mousePoint=null;mouseInside=false;expandedFrom=null;setDeepHandRevealed(false);arm();};
    const down=(event:PointerEvent)=>{
      if(!inHand(event.target))return;
      if(event.pointerType!=='mouse'){touching.add(event.pointerId);mouseInside=false;mousePoint=null;clear();}
      else{mousePoint={x:event.clientX,y:event.clientY};mousePress=true;mouseInside=true;clear();}
    };
    const up=(event:PointerEvent)=>{
      if(touching.delete(event.pointerId)){arm();return;}
      if(event.pointerType==='mouse'&&mousePress){mousePress=false;mouseInside=overHand();if(!mouseInside)arm();}
    };
    const blur=()=>{touching.clear();mousePress=false;leave();};
    document.addEventListener('pointermove',move,true);
    document.addEventListener('pointerdown',down,true);
    window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
    document.addEventListener('pointerleave',leave);window.addEventListener('blur',blur);
    arm();
    return ()=>{clear();window.clearInterval(hoverWatch);handIdleActions.current={expand:()=>{},arm:()=>{}};document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerdown',down,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);document.removeEventListener('pointerleave',leave);window.removeEventListener('blur',blur);};
  },[microEnabled,heldHandPrefs.idleMs,heldHandPrefs.idleDepth,state.roomId,actorId,seat]);
  const claimCardPointer=(id:number)=>{
    heldPointer.current=id;heldCamera.current={...camera.current};
    panPointer.current=null;pointers.current.clear();mount.current?.classList.remove('is-panning');
    if(activeFocusAnimation.current!==null){cancelAnimationFrame(activeFocusAnimation.current);activeFocusAnimation.current=null;}
    // Flush any pending camera projection before a drag samples world coordinates.
    updateView.current();
    try{mount.current?.setPointerCapture(id);}catch{/* Capture-phase router remains active. */}
  };
  const releaseCardPointer=(id:number)=>{
    if(heldPointer.current!==id)return;
    heldPointer.current=null;heldCamera.current=null;
    try{if(mount.current?.hasPointerCapture(id))mount.current.releasePointerCapture(id);}catch{/* Already released. */}
  };
  const deckDropGuide=useRef<HTMLDivElement>(null);
  const clearDeckDropGuide=()=>{if(deckDropGuide.current)deckDropGuide.current.style.display='none';};
  // Hit the actual player's draw pile, using the same local-coordinate
  // rectangle for both pointer classification and projected artwork.
  const deckDropAt=(clientX:number,clientY:number,ids:readonly string[])=>{
    const current=session.current,host=mount.current;
    if(!current||!host||currentKind.current!=='tcg'||!ids.length)return null;
    const game=currentState.current;
    if(ids.some(id=>{const o=game.objects.find(c=>c.id===id);return !o||!['card','deck'].includes(o.kind)||o.locked||o.owner&&o.owner!==actorId&&o.owner!=='local';}))return null;
    if(document.elementFromPoint(clientX,clientY)?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop,.seneternal-full-card-peek'))return null;
    const rect=tableCanvasRect(current.app.canvas);
    if(rect.width<=0||rect.height<=0||clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return null;
    const s=seatRef.current,parent=duelLayers.current?.get(s)??current.board;
    const cell=tcgMatCells(s).find(c=>c.row===1&&c.column===2)!;
    const top=game.objects.filter(o=>o.zone==='DECK'&&o.matSeat===s&&!ids.includes(o.id)&&['card','deck'].includes(o.kind)).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))[0];
    const center=tcgMatLocal(top?.x??cell.x,top?.y??cell.y,s);
    const scale=top?.scale??1;
    const width=TCG_MAT.cardWidth*scale,height=TCG_MAT.cardHeight*scale;
    const angle=(top?.rotation??0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
    const point=tableStagePoint(current.app,clientX,clientY);
    const world=parent.toLocal(point,current.app.stage),local=tcgMatLocal(world.x,world.y,s);
    const dx=local.x-center.x,dy=local.y-center.y;
    const lx=dx*cos+dy*sin,ly=-dx*sin+dy*cos;
    if(Math.abs(lx)>width/2||Math.abs(ly)>height/2)return null;
    const project=(x:number,y:number)=>{const w=tcgMatWorld(center.x+x*cos-y*sin,center.y+x*sin+y*cos,s);return parent.toGlobal(new Point(w.x,w.y));};
    const p=project(-width/2,-height/2),u=project(-width/2+1,-height/2),v=project(-width/2,-height/2+1);
    const root=host.getBoundingClientRect(),sx=rect.width/current.app.screen.width,sy=rect.height/current.app.screen.height;
    return {bottom:ly>0,width,height,radius:6*scale,transform:`matrix(${(u.x-p.x)*sx},${(u.y-p.y)*sy},${(v.x-p.x)*sx},${(v.y-p.y)*sy},${p.x*sx+rect.left-root.left},${p.y*sy+rect.top-root.top})`};
  };
  const paintDeckDrop=(target:NonNullable<ReturnType<typeof deckDropAt>>)=>{
    const guide=deckDropGuide.current;if(!guide)return;
    guide.style.width=target.width+'px';guide.style.height=target.height+'px';
    guide.style.setProperty('--deck-drop-radius',target.radius+'px');
    guide.style.transform=target.transform;guide.style.setProperty('--table-local-transform',target.transform);guide.dataset.active=target.bottom?'bottom':'top';guide.style.display='grid';
  };
  // The same destination calculation applies to either direction. Hand
  // coordinates are screen-space; every other destination is board-space.
  const cardDropDestination=(x:number,y:number,source:'hand'|'table')=>{
    const current=session.current,host=mount.current;
    if(!current||!host)return null;
    // A hand-to-hand reposition is screen-space and must not depend on
    // the current Pixi projection or camera settling. Deck drops are
    // resolved separately by the caller before this classification.
    const handRail=host.querySelector(handMicroRef.current?'.seneternal-micro-hand-trigger':'.seneternal-hand-drop-rail')?.getBoundingClientRect();
    const uiBlocked=!!document.elementFromPoint(x,y)?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop');
    if(source==='hand'&&handHoldViewRef.current&&!uiBlocked&&handRail&&x>=handRail.left&&x<=handRail.right&&y>=handRail.top&&y<=handRail.bottom)return {kind:'hand' as const};
    const rect=tableCanvasRect(current.app.canvas);
    if(rect.width<=0||rect.height<=0||x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return null;
    const stage=tableStagePoint(current.app,x,y);
    const parent=duelLayers.current?.get(seatRef.current)??current.board;
    const world=parent.toLocal(stage,current.app.stage);
    if(!Number.isFinite(world.x)||!Number.isFinite(world.y))return null;
    const rail=host.querySelector(handMicroRef.current?'.seneternal-micro-hand-trigger':'.seneternal-hand-drop-rail')?.getBoundingClientRect();
    const blocked=!!document.elementFromPoint(x,y)?.closest('.seneternal-unified-dock,.seneternal-radial-social,.reader-backdrop');
    const overRail=handHoldViewRef.current&&!blocked&&!!rail&&x>=rail.left&&x<=rail.right&&y>=rail.top&&y<=rail.bottom;
    // A drag originating in the hand can be rearranged anywhere on its explicit rail,
    // even when a board pocket happens to project behind that screen-space surface.
    if(source==='hand'&&overRail)return {kind:'hand' as const};
    if(handMicroRef.current&&overRail)return {kind:'hand' as const};
    const pocket=tcgDropZone(world.x,world.y,seatRef.current,handHoldViewRef.current);
    // Play 00 is public tabletop, even when its projection intersects the fan.
    if(handHoldViewRef.current&&pocket?.row===3&&pocket.column===1&&pocket.zone==='TABLE')return {kind:'table' as const,world};
    // With a held hand, physical play areas always win. Only the explicit
    // screen-space rail/fan outside play zones can return a card to HAND.
    if(handHoldViewRef.current&&pocket?.zone==='TABLE')return {kind:'table' as const,world};
    if(overRail||heldHandTarget(x,y)&&(!pocket||pocket.zone==='HAND'))return {kind:'hand' as const};
    if(!isBattleView(viewRef.current.kind)&&isOutsideTablePoint(current.board,stage))return null;
    return {kind:'table' as const,world};
  };
  useEffect(()=>()=>handPointerCleanup.current(),[]);
  const selectIdleTimer=useRef<number|null>(null);
  const selectionPresentation=useRef(new SelectionPresentation());
  const selectionOptions=useRef({autoDeselect,deselectMs,cardViewHoldMs,holdSelectStacks});
  selectionOptions.current={autoDeselect,deselectMs,cardViewHoldMs,holdSelectStacks};
  const restartSelectionIdle=useRef<()=>void>(()=>{});
  const [coinEditing,setCoinEditing]=useState<{x:number;y:number;id?:string}|null>(null);
  const [coinDraft,setCoinDraft]=useState('');
  const [coinSources,setCoinSources]=useState<{values:Record<number,number>;colors:Record<number,string>}>(()=>{
    try{const saved=JSON.parse(localStorage.getItem('seneternal.coin.sources.v1')||'null');
      return {values:saved?.values??{},colors:saved?.colors??{}};}
    catch{return {values:{},colors:{}};}
  });
  useEffect(()=>{try{localStorage.setItem('seneternal.coin.sources.v1',JSON.stringify(coinSources));}catch{}},[coinSources]);
  // Prepare the two frequently used faces during idle time, never in
  // the pickup/release handlers. Cancel if the user starts interacting.
  useEffect(()=>{
    if(!ready||state.kind!=='tcg')return;
    const candidates=[
      {value:customCoinText,color:coinSources.colors[1]??'#c4d8d9'},
      {value:coinSources.values[0]??10,color:coinSources.colors[0]??'#d8b979'},
      ...state.objects.filter(o=>o.tokenCoin).map(o=>({value:o.coinText??o.value??1,color:o.color??'#d8b979'}))
    ];
    const tasks=[...new Map(candidates.map(t=>[JSON.stringify([String(t.value),t.color]),t])).values()].slice(0,12);
    let timer:number|undefined;
    const run=()=>{
      if(!tasks.length)return;
      if((mount.current?.closest('[data-startup-3d="true"]')||mount.current?.dataset.projectedCamera)&&mount.current?.dataset.nativeScene!=='ready'&&!mount.current?.dataset.nativeStartupError||dicePointer.current||rerollPointer.current||tokenDrag.current||drag.current||dice3DActive.current||coinFlights.current.size){
        timer=window.setTimeout(run,150);return;
      }
      const next=tasks.shift()!;
      try{const app=session.current?.app;if(app){const rect=tableCanvasRect(app.canvas);warmThrowRenderer(rect.width,rect.height);}prepareCoinArtwork(next.value,next.color,coinAppearance);}catch{/* Existing rendering fallback remains. */}
      if(tasks.length)timer=window.setTimeout(run,150);
    };
    timer=window.setTimeout(run,100);
    return()=>{if(timer!==undefined)window.clearTimeout(timer);};
  },[ready,state.kind,coinSources,customCoinText,coinAppearance,state.objects]);
  const [coinMenu,setCoinMenu]=useState<{type:'source'|'copy';index?:number;id?:string;x:number;y:number}|null>(null);
  const [coinColorsOpen,setCoinColorsOpen]=useState(false);
  const radialCenterHold=useRef<number|null>(null);
  const clearRadialCenterHold=()=>{
    if(radialCenterHold.current!==null){
      window.clearTimeout(radialCenterHold.current);
      radialCenterHold.current=null;
    }
  };
  const openCoinMenu=(piece:Container,type:'source'|'copy',id?:string,index?:number)=>{
    const current=session.current;if(!current)return;
    const p=piece.toGlobal(new Point(0,0)),rect=tableCanvasRect(current.app.canvas);
    setCoinMenu({type,id,index,x:p.x*rect.width/current.app.screen.width,
      y:p.y*rect.height/current.app.screen.height});setCoinColorsOpen(false);
  };
  const applyCoinAction=(index:number)=>{
    const m=coinMenu;if(!m)return;
    if(index===5){setCoinColorsOpen(true);return;}
    const increments=[0,1,10,100,1000,0,-1,-10,-100,-1000];
    if(m.type==='copy'&&m.id){
      if(index===0)onCoinDuplicate(m.id);
      else onCoinModify(m.id,{delta:increments[index]});
    }else if(m.type==='source'&&m.index!==undefined){
      const i=m.index;
      if(i!==1){setCoinMenu(null);return;}
      const value=coinSources.values[0]??10;
      const color=coinSources.colors[0]??'#d8b979';
      if(index===0){
        const point=tcgMatWorld(0,
          -TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap+35+i*20,seat);
        onTokenPlace(value,1,point.x,point.y,undefined,color);
      }else{
        const next=Math.max(0,Math.min(9999,value+increments[index]));
        setCoinSources(p=>({...p,values:{...p.values,0:next}}));
      }
    }
    setCoinMenu(null);setCoinColorsOpen(false);
  };
  const applyCoinColor=(color:string)=>{
    const m=coinMenu;
    if(!m||!/^#[0-9a-fA-F]{6}$/.test(color))return;
    if(m.type==='copy'&&m.id)onCoinModify(m.id,{color});
    else if(m.type==='source'&&m.index!==undefined){
      setCoinSources(p=>({...p,colors:{...p.colors,[m.index===1?0:1]:color}}));
    }
    setCoinMenu(null);setCoinColorsOpen(false);
  };
  const selectedSet=useRef(new Set<string>());
  const [dockPosition,setDockPosition]=useState<{x:number;y:number}|null>(()=>{
    try {const saved=JSON.parse(localStorage.getItem('seneternal.radial.dock-position.v2')||'null');
      return saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?saved:null;
    } catch {return null;}
  });
  const saveDockPosition=(position:{x:number;y:number})=>{
    const radius=76;
    const next={x:Math.max(radius,Math.min(window.innerWidth-radius,position.x)),
      y:Math.max(radius,Math.min(window.innerHeight-radius,position.y))};
    setDockPosition(next);
    try{localStorage.setItem('seneternal.radial.dock-position.v2',JSON.stringify(next));}catch{/* Private browsing. */}
  };
  const [radialWheel,setRadialWheel]=useState<{
    x:number;y:number;size:number;pointerId:number|null;ids:string[];sendTo:boolean
  }|null>(null);
  const radialOpenedAt=useRef(0);
  const radialOpen=useRef(false);
  radialOpen.current=!!radialWheel;
  const wheelPointer=useRef<number|null>(null);
  const showRadialWheel=useRef<(id:string,x:number,y:number,pointerId:number|null)=>void>(()=>{});
  showRadialWheel.current=(id,x,y,pointerId)=>{
    if(tablePrefsRef.current.controlMode!=='radial'||wheelMode!=='hold')return;
    const rect=mount.current?.getBoundingClientRect();
    if(!rect)return;
    const size=Math.max(172,Math.min(258,rect.width-12,rect.height-12));
    const pos=wheelPosition(x-rect.left,y-rect.top,rect.width,rect.height,size);
    const ids=selectedSet.current.has(id)?[...selectedSet.current]:[id];
    radialOpenedAt.current=Date.now();
    setRadialWheel({x:pos.x,y:pos.y,size,pointerId,ids,sendTo:false});
    wheelPointer.current=pointerId;
    setGestureMenu(null);
    lastTap.current=null;
  };
  const updateSelection=(ids:string[])=>{
    selectedSet.current=new Set(ids);
    setSelectedIds(ids);
    restartSelectionIdle.current();
  };
  restartSelectionIdle.current=()=>{
    if(selectIdleTimer.current!==null)window.clearTimeout(selectIdleTimer.current);
    selectIdleTimer.current=null;
    if(!selectionOptions.current.autoDeselect||!selectedSet.current.size||selectionPresentation.current.pending(selectedSet.current))return;
    const expire=()=>{
      if(selectionPresentation.current.pending(selectedSet.current))return;
      if(drag.current||radialOpen.current||cardPeekRef.current||heldGhostNode.current||cardControlsNode.current?.matches(':hover,:focus-within')){
        selectIdleTimer.current=window.setTimeout(expire,250);
        return;
      }
      updateSelection([]);
      callbacks.current.onSelect(null);
    };
    selectIdleTimer.current=window.setTimeout(expire,tablePrefsRef.current.controlMode==='card'?Math.max(8000,selectionOptions.current.deselectMs):selectionOptions.current.deselectMs);
  };
  useEffect(()=>{
    restartSelectionIdle.current();
    // Any active interaction restarts the idle clock, not just adding a
    // card. Capture also covers wheel controls that stop propagation.
    const activity=()=>{if(selectedSet.current.size)restartSelectionIdle.current();};
    window.addEventListener('pointerdown',activity,true);
    window.addEventListener('keydown',activity,true);
    window.addEventListener('wheel',activity,true);
    return()=>{
      if(selectIdleTimer.current!==null)window.clearTimeout(selectIdleTimer.current);
      window.removeEventListener('pointerdown',activity,true);
      window.removeEventListener('keydown',activity,true);
      window.removeEventListener('wheel',activity,true);
    };
  },[autoDeselect,deselectMs,tableControlPrefs.controlMode]);
  const cardPeekRef=useRef(cardPeek);cardPeekRef.current=cardPeek;
  const lastTap=useRef<{id:string;at:number;x:number;y:number}|null>(null);
  const openGestureMenu=useRef<(id:string,x:number,y:number)=>void>(()=>{});
  openGestureMenu.current=(id,x,y)=>{
    const bounds=mount.current?.getBoundingClientRect();
    if(!bounds)return;
    const menuW=294,menuH=405;
    const left=Math.max(8,Math.min(Math.max(8,bounds.width-menuW-8),x-bounds.left-40));
    const top=Math.max(8,Math.min(Math.max(8,bounds.height-menuH-8),y-bounds.top-40));
    setGestureMenu({id,x:left,y:top,inspect:false});
    lastTap.current=null;
  };
  const deckboxCallback=useRef(onOpenDeckbuilder);deckboxCallback.current=onOpenDeckbuilder;
  const callbacks=useRef({onSelect,onMove,onMoveStack,onMoveSelection,onMoveToHand,onMoveToDeck,onReturnToDeckbox,onDrawMat,onDrawReserve,onOpenTcgSettings,onCardAction,onGestureAction,onRadialAction,onMergeCenter,onViewChange,onTokenPlace,onTokenAdjust,onDiceThrow});callbacks.current={onSelect,onMove,onMoveStack,onMoveSelection,onMoveToHand,onMoveToDeck,onReturnToDeckbox,onDrawMat,onDrawReserve,onOpenTcgSettings,onCardAction,onGestureAction,onRadialAction,onMergeCenter,onViewChange,onTokenPlace,onTokenAdjust,onDiceThrow};
  type ActiveDrag={
    id:string;pointerId:number;visual:Container;card:boolean;
    x:number;y:number;startX:number;startY:number;
    startClientX:number;startClientY:number;moved:boolean;
    whole:boolean;held:boolean;wheel:boolean;locked:boolean;selection:boolean;
    stackIds:string[];members:{id:string;x:number;y:number}[];
    coinCenter:boolean;coinAnchor:{x:number;y:number}|null;
    timer:number|null;history:DiePointerSample[];nativeHeight?:number;
  };
  const drag=useRef<ActiveDrag|null>(null);
  const visuals=useRef(new Map<string,Container>());
  // Native and Pixi pointerdowns use the same card pickup routine.
  type PiecePress={button:number;pointerId:number;clientX:number;clientY:number;timeStamp:number;global:Point;stopPropagation:()=>void};
  const cardPressHandlers=useRef(new Map<string,(e:PiecePress)=>void>());
  const physicalPressHandlers=useRef(new WeakMap<Container,(e:PiecePress)=>void>());
  const tokenDrag=useRef<{pointerId:number;value:number;sign:1|-1;
    coinText?:string;startX:number;startY:number;mat:Container;ghost:Container;
    ghostEl:HTMLDivElement;color:string;onCenterTap?:()=>void;history:DiePointerSample[]}|null>(null);
  // Airborne metal coins are independent of Pixi scene rebuilds. A mode
  // change, card redraw or open drawer may not cancel their physics.
  const coinFlights=useRef(new Set<()=>void>());
  useEffect(()=>()=>{for(const stop of coinFlights.current)stop();coinFlights.current.clear();},[]);
  const commitCoinEdit=()=>{
    if(validCoinText(coinDraft)){
      if(coinEditing?.id)onCoinModify(coinEditing.id,{coinText:coinDraft});
      else {
        onCustomCoinText(coinDraft);
        const n=coinNumericValue(coinDraft).value;
        if(n>=1&&n<=9999)onCustomCoinValue(n);
      }
    }
    setCoinEditing(null);
  };
  const cancelActiveDrag=useRef<()=>void>(()=>{});
  const snapHighlight=useRef<Graphics|null>(null);
  const showPlacementGuide=useRef<(id:string,x:number,y:number,parent:Container)=>void>(()=>{});
  const clearPlacementGuide=useRef<()=>void>(()=>{});
  const currentKind=useRef(state.kind);currentKind.current=state.kind;
  const currentState=useRef(state);currentState.current=state;
  const shuffleRevision=/shuffle/i.test(state.message)?state.seq:0;
  // Score/turn increments and unchanged object snapshots cannot invalidate
  // the tabletop geometry. Avoid serializing the whole game on those updates.
  const sceneKey=useMemo(()=>tableSceneKey(state),[state.roomId,state.kind,state.centerMerges,state.appearances,state.players,state.objects,shuffleRevision]);
  const builtSceneKey=useRef('');
  // Placed, free-standing coins use the SAME physical toss engine as the
  // source generator. Ordinary drags remain exact moves and counter clicks.
  const throwExistingCoin=useRef<(id:string,gesture:{
    dx:number;dy:number;durationMs:number;flick:boolean})=>boolean>(()=>false);
  throwExistingCoin.current=(id,gesture)=>{
    const current=session.current,host=mount.current;
    const piece=visuals.current.get(id);
    const object=currentState.current.objects.find(o=>o.id===id);
    if(!current||!host||!piece||piece.destroyed||!piece.parent||
      !object?.tokenCoin||object.locked||object.carrierId||!gesture.flick)return false;
    const app=current.app,rect=tableCanvasRect(app.canvas);
    if(rect.width<=0||rect.height<=0)return false;
    const sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;
    const center=piece.toGlobal(new Point(0,0));
    const radius=projectedRadius(piece,sx,sy);
    const books=visibleBookColliders(current.board,sx,sy);
    const tableEdge=isBattleView(viewRef.current.kind)?undefined:projectedTableEdge(current.board,sx,sy);
    const solids=[...visuals.current.entries()].flatMap(([otherId,visual])=>{
      if(otherId===id||visual.destroyed)return [];
      const obj=currentState.current.objects.find(o=>o.id===otherId);
      if(!obj||(obj.kind!=='die'&&!obj.throwDice&&!obj.tokenCoin))return [];
      const solid=projectedSolid(visual,sx,sy);
      return solid?[{...solid,kind:obj.tokenCoin?'coin' as const:'die' as const}]:[];
    });
    solids.push(...drawerCoinSolids(current.board,sx,sy));
    const firstParent=piece.parent;
    const coinMotionId=crypto.randomUUID();let coinMotionSeq=0;
    const broadcastPlacedCoin=object.owner===actorId||!object.owner&&object.matSeat===seatRef.current;
    const motionFrame=(_ms:number,position:{x:number;y:number})=>{
      if(!broadcastPlacedCoin)return;
      const parent=duelLayers.current?.get(seatRef.current)??current.board;
      const at=parent.toLocal(new Point(position.x/sx,position.y/sy),app.stage);
      motionCallback.current?.({id:coinMotionId,seq:++coinMotionSeq,kind:'drag',items:[{id,x:Math.max(0,Math.min(BOARD_W,at.x)),y:Math.max(0,Math.min(BOARD_W,at.y))}]});
    };
    let completed=false,stopFlight:()=>void=()=>{};
    const land=(result:{x:number;y:number;heads:boolean;rotation:number})=>{
      if(completed)return;completed=true;
      coinFlights.current.delete(stopFlight);
      const live=visuals.current.get(id);
      if(!piece.destroyed)piece.visible=true;
      if(session.current?.app!==app)return;
      const parent=live&&!live.destroyed&&live.parent?live.parent:
        firstParent&&!firstParent.destroyed?firstParent:current.board;
      const at=parent.toLocal(new Point(result.x/sx,result.y/sy),app.stage);
      callbacks.current.onMove(id,at.x,at.y,broadcastPlacedCoin?coinMotionId:undefined);
      if(coinMotionSeq)motionCallback.current?.({id:coinMotionId,seq:++coinMotionSeq,kind:'stop'});
      interfaceAction.current('Throw','Coin',
        (result.heads?'Heads':'Tails')+' · '+String(object.coinText??object.value??1));
    };
    const fallback=(error:unknown)=>{
      console.warn('Placed coin toss unavailable:',error);
      setDice3DError('3D coin toss unavailable on this device: '+String(error));
      land({x:center.x*sx,y:center.y*sy,heads:true,rotation:0});
    };
    try{
      if(session.current?.app!==app||completed)return false;
      stopFlight=tossCoin3D({
        host,width:rect.width,height:rect.height,
        x:center.x*sx,y:center.y*sy,radius,
        deltaX:gesture.dx,deltaY:gesture.dy,durationMs:gesture.durationMs,throwDistance:tableControlPrefs.throwDistance??100,
        value:object.coinText??object.value??1,
        color:object.color??'#d8b979',appearance:coinAppearance,
        books,solids,tableEdge,throwWall:duelThrowWall(host,tableControlPrefs.stopThrowsAtWall!==false),onFrame:motionFrame,onLand:land,onError:fallback
      });
      coinFlights.current.add(stopFlight);
      if(!completed&&!piece.destroyed)piece.visible=false;
    }catch(error){fallback(error);}
    return true;
  };

  const coinThrowPrefs=useRef({appearance:coinAppearance,distance:tableControlPrefs.throwDistance??100,stopThrowsAtWall:tableControlPrefs.stopThrowsAtWall!==false});coinThrowPrefs.current={appearance:coinAppearance,distance:tableControlPrefs.throwDistance??100,stopThrowsAtWall:tableControlPrefs.stopThrowsAtWall!==false};
  const playmatRef=useRef(playmat);playmatRef.current=playmat;
  showRollBubble.current=(id,explicit)=>{
    const host=mount.current;
    const obj=currentState.current.objects.find(piece=>piece.id===id);
    if(!host||!obj?.throwDice)return;
    const total=obj.sides===2?
      (obj.throwRolls??[]).filter(n=>n===1).length:obj.throwTotal??obj.value??0;
    const line=explicit??(obj.sides===2?
      (obj.throwQuantity??1)===1?(total?'HEADS':'TAILS'):
        total+' Heads / '+((obj.throwQuantity??1)-total)+' Tails':
      'D'+String(obj.sides??6).padStart(2,'0')+'  '+total+
        ((obj.throwQuantity??1)>1?'  ×'+obj.throwQuantity:''));
    const old=rollBubbles.current.get(id);
    if(old){window.clearTimeout(old.timer);old.node.remove();}
    const node=document.createElement('div');
    node.className='seneternal-dice-result-bubble';
    node.textContent=line;node.setAttribute('role','status');
    node.setAttribute('aria-label','Die result: '+line);
    host.appendChild(node);
    // Position the popup BEFORE its first animation frame. Previously it
    // began at 0,0 until the next Pixi ticker, so it often flashed outside
    // the die or appeared invisible during the render handoff.
    const piece=visuals.current.get(id),app=session.current?.app;
    if(piece&&!piece.destroyed&&app){
      const pos=piece.toGlobal(new Point(0,0));
      const rect=tableCanvasRect(app.canvas);
      const x=pos.x*rect.width/app.screen.width;
      const y=pos.y*rect.height/app.screen.height;
      const edge=piece.toGlobal(new Point(1,0));
      const sc=Math.hypot(edge.x-pos.x,edge.y-pos.y);
      node.style.left=x+'px';
      node.style.top=(y-27*Math.max(.6,Math.min(1.5,sc)))+'px';
    }
    const timer=window.setTimeout(()=>{
      node.remove();
      if(rollBubbles.current.get(id)?.node===node)rollBubbles.current.delete(id);
    },2800);
    rollBubbles.current.set(id,{node,timer});
  };

  const recentLocalDrops=useRef(new Set<string>());
  const oldLocations=useRef(new Map<string,{x:number;y:number}>());
  const animations=useRef<number[]>([]);

  /** Roll all selected denominations simultaneously using one visible body
   * per type. Extra copies are sampled fairly but represented by one die.
   * Game results are committed only after the bodies physically settle. */
  throwDiceNow.current=(pressed,dx,dy,elapsed,release,gentleDrop=false)=>{
    const current=session.current,host=mount.current;
    if(!current||!host||currentState.current.kind!=='tcg'||dice3DActive.current)return;
    // The last roll may still be showing its final static/3D handoff.
    // Close that old renderer before allocating a new WebGL context.
    dice3DStop.current?.();dice3DStop.current=null;
    // Dragging any selected die launches every queued denomination together.
    const selected={...diceQuantitiesRef.current};
    if(!selected[pressed])selected[pressed]=1;
    const types=DICE_TYPES.filter(sides=>(selected[sides]??0)>0);
    const mat=diceTrayMat.current;
    if(!mat||!types.length)return;
    const {app,board}=current;
    const rect=tableCanvasRect(app.canvas);
    const sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;
    if(rect.width<=0||rect.height<=0)return;
    const convert=(point:{x:number;y:number})=>({x:point.x*sx,y:point.y*sy});
    const origin=tcgMatOrigin(seatRef.current);
    const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
    const distance=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
    const trays=[-1,1].map(side=>{
      const x=side*distance,w=TCG_MAT.cardWidth/2+4;
      // Model each sliding drawer in its own transform, even if the
      // left drawer is closed while the right dice rack is opened.
      const drawer=drawerGroups.current.get(side)??mat;
      const corners=[new Point(x-w,top-5),new Point(x+w,top-5),
        new Point(x+w,TCG_MAT_HEIGHT/2+5),new Point(x-w,TCG_MAT_HEIGHT/2+5)]
        .map(p=>convert(drawer.toGlobal(p)));
      return {left:Math.min(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),
        right:Math.max(...corners.map(p=>p.x)),bottom:Math.max(...corners.map(p=>p.y))};
    });
    const books=visibleBookColliders(board,sx,sy);
    const tableEdge=isBattleView(viewRef.current.kind)?undefined:projectedTableEdge(board,sx,sy);
    const sources=types.map(sides=>{
      const p=diceSources.current.get(sides)?.toGlobal(new Point(0,0))??
        mat.toGlobal(new Point(distance,top+85));
      const origin=diceSources.current.get(sides);
      const edge=origin?.toGlobal(new Point(1,0))??new Point(p.x+1,p.y);
      const scale=Math.hypot(edge.x-p.x,edge.y-p.y)*Math.max(sx,sy);
      return {sides,quantity:selected[sides],
        scale,themeId:resolveDiceTheme(diceAppearance,sides),...convert(p)};
    });
    // One independently simulated mesh, trajectory and roll result per
    // selected die while the combined quantity is 20 or fewer.
    const physicalSources=expandDiceSources(sources).map(source=>
      release&&source.sides===pressed?{...source,x:release.x,y:release.y}:source);
    // The dedicated ROLL button has no pointer vector. Aim those rolls
    // inward from the source towards the middle of the mat rather than
    // launching with zero planar velocity and letting random contact
    // spin send the die in an arbitrary direction.
    const matCenter=duelLayers.current?.get(seatRef.current)?.toGlobal(
      new Point(BOARD_CENTER,BOARD_CENTER))??board.toGlobal(new Point(BOARD_CENTER,BOARD_CENTER));
    const originDie=physicalSources.find(source=>source.sides===pressed)??physicalSources[0];
    const defaultX=originDie?matCenter.x*sx-originDie.x:0;
    const defaultY=originDie?matCenter.y*sy-originDie.y:0;
    const automaticAim=!gentleDrop&&Math.hypot(dx,dy)<1&&Math.hypot(defaultX,defaultY)>1;
    const aimX=automaticAim?defaultX:dx;
    const aimY=automaticAim?defaultY:dy;
    const obstacles=[...visuals.current.entries()].flatMap(([id,visual])=>{
      const obj=currentState.current.objects.find(o=>o.id===id);
      if(!obj)return [];
      const solid=projectedSolid(visual,sx,sy);
      return solid?[{...solid,sides:obj.sides??6,kind:obj.tokenCoin?'coin' as const:'die' as const}]:[];
    }).slice(-60);
    obstacles.push(...drawerCoinSolids(board,sx,sy).map(solid=>({...solid,sides:2})));
    const clearQueueAfterLaunch=()=>{
      diceQuantitiesRef.current={};setDiceQuantities({});
      for(const {body,count} of diceBadges.current.values()){
        if(body.children[0])body.children[0].visible=false;count.text='';
      }
    };
    const traces:DiceFlightFrame[][]=[];const flightId=crypto.randomUUID();let flightSequence=0;
    const recordFlight=(ms:number,frames:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]}[])=>{
      recordSharedFlight(traces,duelLayers.current?.get(seatRef.current)??board,app,sx,sy,ms,frames);
      const dice=traces.flatMap((trace,i)=>trace.length?[{sides:physicalSources[i].sides,frame:trace[trace.length-1]}]:[]);
      if(dice.length)motionCallback.current?.({id:flightId,seq:++flightSequence,kind:'dice',dice});
    };
    let thrown=false;
    const commitResults=(results:RollFallbackResult[])=>{
      if(thrown)return;thrown=true;
      dice3DActive.current=false;
      // Retain the stop handler through the short 3D→static paint handoff.
      // The next roll may explicitly release it, preventing GPU overlap.
      if(session.current?.app!==app)return;
      const parent=duelLayers.current?.get(seatRef.current)??board;
      const throws=results.map((result,index)=>{
        const safe=tableEdge?containTablePoint({x:result.x,y:result.y},tableEdge,0):result;
        const point=parent.toLocal(new Point(safe.x/sx,safe.y/sy),app.stage);
        return {sides:result.sides,rolls:result.rolls,
          x:Math.max(0,Math.min(BOARD_W,point.x)),
          y:Math.max(0,Math.min(BOARD_W,point.y)),
          rotation:((result.rotation%360)+360)%360,
          quaternion:result.quaternion,altitude:result.altitude,flight:traces[index]?.length>=2?traces[index]:undefined};
      });
      // The complete selected handful was thrown in one transaction.
      setShowDiceSelection(false);
      diceThrowCallback.current(throws,flightId);
    };
    const recoverThrow=(error:unknown)=>{
      // WebGL may be disabled, context-lost or a die geometry may fail.
      // Still record the actual sampled faces in one authoritative command.
      console.warn('3D dice renderer unavailable; using safe roll:',error);
      try{commitResults(fallbackDiceResults(physicalSources,rect.width,rect.height,aimX,aimY,duelThrowWall(host,tableControlPrefs.stopThrowsAtWall!==false)));}
      catch(fallbackError){
        dice3DActive.current=false;dice3DStop.current=null;
        setDice3DError('Dice throw failed: '+String(fallbackError));
      }
    };
    setDice3DError(null);dice3DActive.current=true;
    // Independent 3D viewport: no WebGL physics/rendering overhead while
    // playing cards or editing Seneternal's 2D tabletop.
    {
      if(session.current?.app!==app){dice3DActive.current=false;return;}
      try{
        const beforePaint=staticDice3D.current?.getRenderedRevision()??0;
        const d=roll3DDice({host,width:rect.width,height:rect.height,
          canHandoff:()=> (staticDice3D.current?.getRenderedRevision()??0)>beforePaint,
          sources:physicalSources,aimX,aimY,durationMs:elapsed,throwDistance:tableControlPrefs.throwDistance??100,trays,obstacles,books,tableEdge,throwWall:duelThrowWall(host,tableControlPrefs.stopThrowsAtWall!==false),
          gentleDrop,heldRelease:!!release,onFlightFrame:recordFlight,
          done:commitResults,onError:recoverThrow});
        dice3DStop.current=d;
      }catch(err){recoverThrow(err);}
      clearQueueAfterLaunch();
    }
    void origin;
  };
  rerollDieNow.current=(id,cursorX,cursorY,dx,dy,elapsed)=>{
    if(dice3DActive.current)return;
    const current=session.current,host=mount.current;
    const die=currentState.current.objects.find(o=>o.id===id);
    const visual=visuals.current.get(id);
    if(!current||!host||!die?.throwDice||!visual||die.locked)return;
    dice3DStop.current?.();dice3DStop.current=null;
    const {app,board}=current,rect=tableCanvasRect(app.canvas);
    if(rect.width<=0||rect.height<=0)return;
    const sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;
    const pos=visual.toGlobal(new Point(0,0));
    // Screen-space cursor release is authoritative; never use the die's
    // old position or an arbitrary center-of-screen destination.
    const start=activeTableProjection(app.canvas)?{x:pos.x*sx,y:pos.y*sy}:{x:cursorX-rect.left,y:cursorY-rect.top};
    const edge=visual.toGlobal(new Point(1,0));
    const scale=Math.hypot(edge.x-pos.x,edge.y-pos.y)*Math.max(sx,sy);
    const origin=tcgMatOrigin(seatRef.current);
    const trayTop=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
    const distance=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
    const toScreen=(p:Point)=>({x:p.x*sx,y:p.y*sy});
    const mat=new Container();
    mat.position.set(origin.x,origin.y);mat.rotation=origin.angle;
    // Source tray geometry must use the same transformed seat mat.
    const cameraMat=diceTrayMat.current;
    const trays=[-1,1].map(side=>{
      const x=side*distance,w=TCG_MAT.cardWidth/2+4;
      const drawer=drawerGroups.current.get(side)??cameraMat??board;
      const corners=[new Point(x-w,trayTop-5),new Point(x+w,trayTop-5),
        new Point(x+w,TCG_MAT_HEIGHT/2+5),new Point(x-w,TCG_MAT_HEIGHT/2+5)]
        .map(p=>toScreen(drawer.toGlobal(p)));
      return {left:Math.min(...corners.map(p=>p.x)),
        right:Math.max(...corners.map(p=>p.x)),
        top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))};
    });
    const books=visibleBookColliders(board,sx,sy);
    const tableEdge=isBattleView(viewRef.current.kind)?undefined:projectedTableEdge(board,sx,sy);
    const obstacles=[...visuals.current.entries()].flatMap(([otherId,piece])=>{
      const other=currentState.current.objects.find(o=>o.id===otherId);
      if(otherId===id||!other)return [];
      const solid=projectedSolid(piece,sx,sy);
      return solid?[{...solid,sides:other.sides??6,kind:other.tokenCoin?'coin' as const:'die' as const}]:[];
    }).slice(-60);
    obstacles.push(...drawerCoinSolids(board,sx,sy).map(solid=>({...solid,sides:2})));
    const parent=visual.parent??board;
    const traces:DiceFlightFrame[][]=[];const flightId=crypto.randomUUID();let flightSequence=0;
    const recordFlight=(ms:number,frames:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]}[])=>{
      recordSharedFlight(traces,duelLayers.current?.get(seatRef.current)??board,app,sx,sy,ms,frames);
      if(traces[0]?.length)motionCallback.current?.({id:flightId,seq:++flightSequence,kind:'dice',dice:[{sides:die.sides??6,frame:traces[0][traces[0].length-1]}]});
    };
    let rerollCommitted=false;
    const commitReroll=(results:RollFallbackResult[])=>{
      if(rerollCommitted)return;rerollCommitted=true;
      dice3DActive.current=false;
      // Retain the stop handler through the short 3D→static paint handoff.
      // The next roll may explicitly release it, preventing GPU overlap.
      if(session.current?.app!==app)return;
      const result=results[0];if(!result)return;
      dieShownAt.current.set(id,{fingerprint:'reroll-in-progress',at:Date.now()});
      const safe=tableEdge?containTablePoint({x:result.x,y:result.y},tableEdge,0):result;
      const at=(duelLayers.current?.get(seatRef.current)??board).toLocal(new Point(safe.x/sx,safe.y/sy),app.stage);
      diceRerollCallback.current(id,result.rolls,
        Math.max(0,Math.min(BOARD_W,at.x)),
        Math.max(0,Math.min(BOARD_W,at.y)),
        ((result.rotation%360)+360)%360,result.quaternion,result.altitude,traces[0]?.length>=2?traces[0]:undefined,flightId);
      if(!visual.destroyed)visual.visible=true;
    };
    const recoverReroll=(error:unknown)=>{
      console.warn('3D die reroll unavailable; rolling with fallback:',error);
      try{
        commitReroll(fallbackDiceResults([{
          sides:die.sides??6,quantity:die.throwQuantity??1,
          x:start.x,y:start.y}],rect.width,rect.height,dx,dy,duelThrowWall(host,tableControlPrefs.stopThrowsAtWall!==false)));
      }catch(fallbackError){
        dice3DActive.current=false;dice3DStop.current=null;
        if(!visual.destroyed)visual.visible=true;
        setDice3DError('Reroll failed: '+String(fallbackError));
      }
    };
    dice3DActive.current=true;setDice3DError(null);
    // Hide the old mesh only once airborne physics is initialized.
    {
      if(session.current?.app!==app){dice3DActive.current=false;return;}
      try{
        const beforePaint=staticDice3D.current?.getRenderedRevision()??0;
        const stop=roll3DDice({host,width:rect.width,height:rect.height,
          canHandoff:()=> (staticDice3D.current?.getRenderedRevision()??0)>beforePaint,
          sources:[{sides:die.sides??6,quantity:die.throwQuantity??1,
            themeId:resolveDiceTheme(diceAppearance,die.sides??6),scale,quaternion:die.throwQuaternion,...start}],
          aimX:dx,aimY:dy,durationMs:elapsed,throwDistance:tableControlPrefs.throwDistance??100,
          reroll:true,gentleDrop:Math.hypot(dx,dy)<1,trays,obstacles,books,tableEdge,throwWall:duelThrowWall(host,tableControlPrefs.stopThrowsAtWall!==false),
          onFlightFrame:recordFlight,done:commitReroll,onError:recoverReroll});
        dice3DStop.current=stop;
        visual.visible=false;
      }catch(error){recoverReroll(error);}
    }
  };

  /** Deselecting dice discards pending throw quantities and their
   * visible 3D badges, not the permanent drawer source models. */
  const clearDiceQueue=()=>{
    if(!Object.values(diceQuantitiesRef.current).some(n=>n>0))return;
    diceQuantitiesRef.current={};
    setDiceQuantities({});
    for(const sides of DICE_TYPES)staticDice3D.current?.setSourceQuantity(sides,0);
    for(const {body,count} of diceBadges.current.values()){
      if(body.children[0])body.children[0].visible=false;
      count.text='';
    }
  };
  clearDiceQueueRef.current=clearDiceQueue;
  const addDiceCount=(sides:number)=>{
    if(diceThrowAnimation.current!==null||dice3DActive.current)return;
    const next=Math.min(20,(diceQuantitiesRef.current[sides]??0)+1);
    diceQuantitiesRef.current={...diceQuantitiesRef.current,[sides]:next};
    setShowDiceSelection(true);
    setDiceQuantities({...diceQuantitiesRef.current});
    staticDice3D.current?.setSourceQuantity(sides,next);
    const badge=diceBadges.current.get(sides);
    if(badge){
      badge.body.children[0].visible=true;badge.count.text='×'+next;
    }
    if(next===20){
      const source=diceSources.current.get(sides);
      const mat=diceTrayMat.current,from=source?.toGlobal(new Point(0,0));
      const into=mat?.toGlobal(new Point(TCG_MAT_WIDTH/2-115,-TCG_MAT_HEIGHT/2+125));
      throwDiceNow.current(sides,(into?.x??0)-(from?.x??-100),
        (into?.y??0)-(from?.y??0),220);
    }
  };

  // Request the actual visible artwork as soon as the authoritative game
  // snapshot is available, independently of GPU initialization and material
  // construction. Keep only in-flight/decoded image objects in memory;
  // no new disk cache or local copy of the game is required.
  useLayoutEffect(()=>{
    const urls=new Set<string>();
    const tops=new Map<string,TableObject>();
    for(const o of state.objects){
      if(o.zone==='DECK'){
        const key=state.kind==='tcg'?String(o.matSeat??seat):o.id.split('-')[0];
        const prior=tops.get(key);if(!prior||o.order<prior.order)tops.set(key,o);
      }else if(o.kind==='card'||o.kind==='deck'){
        const frame=o.frameUrls?.length?o.frameUrls[nearestFrameIndex(seat,o.rotation,o.frameUrls.length)]:undefined;
        const url=o.faceUp?(frame||o.faceUrl||''):o.backUrl||'';
        if(url)urls.add(url);
      }
    }
    for(const o of tops.values()){const url=o.faceUp?o.faceUrl:o.backUrl;if(url)urls.add(url);}
    for(const url of urls){
      if(initialArtwork.current.has(url))continue;
      const image=new Image();image.decoding='async';image.src=url;
      initialArtwork.current.set(url,image);
    }
    for(const url of initialArtwork.current.keys())if(!urls.has(url))initialArtwork.current.delete(url);
  },[state,seat]);
  useEffect(()=>{
    let disposed=false;let resizeObserver:ResizeObserver|undefined;
    let unregisterFixedControls=()=>{};
    const app=new Application();
    (async()=>{
      // Allocate only the visible viewport, not an 8000×8000 high-DPI
      // world framebuffer. World coordinates remain independent of resolution.
      // Decode material/control assets and initialize the GPU in parallel.
      // The old serial chain started all image requests only after WebGL
      // and both control-reference decoders completed.
      // Fetch the native renderer in parallel with Pixi and texture decoding.
      void import('../lib/Dice3DStatic').catch(()=>{});
      const rendererInit=app.init({width:Math.max(100,mount.current?.clientWidth??window.innerWidth),height:Math.max(100,mount.current?.clientHeight??window.innerHeight),backgroundColor:0x101e1d,backgroundAlpha:0,antialias:true,resolution:Math.min(window.devicePixelRatio||1,2),preference:'webgl',autoDensity:true});
      const textureLoading=Promise.allSettled([
        preloadEmeraldFeltTexture(),preloadGrayFeltTexture(),
        preloadApprovedViewControl('castle'),preloadApprovedViewControl('eye'),
        ...(customFloorPattern?[preloadCustomFloorTexture(customFloorPattern)]:[])
      ]);
      const [,textureLoads]=await Promise.all([rendererInit,textureLoading]);
      for(const result of textureLoads)if(result.status==='rejected')
        console.warn('Bundled felt texture unavailable:',result.reason);
      if(disposed){app.destroy(true);return;}
      app.renderer.background.alpha=1;
      const scene=new Container(),board=new Container();board.position.set(BOARD_CENTER,BOARD_CENTER);board.pivot.set(BOARD_CENTER,BOARD_CENTER);
      scene.addChild(board);app.stage.addChild(scene);
      // Never expose an empty renderer while React constructs its first scene.
      app.canvas.style.visibility='hidden';mount.current?.appendChild(app.canvas);
      // Pixi normally maps the axis-aligned DOM bounding box. Perspective
      // requires the inverse plane mapping for accurate native hit testing.
      const events=app.renderer.events,flatMap=events.mapPositionToPoint.bind(events);
      events.mapPositionToPoint=(point,x,y)=>{
        if(!activeTableProjection(app.canvas)){flatMap(point,x,y);return;}
        const p=tableStagePoint(app,x,y);point.x=p.x;point.y=p.y;
      };
      session.current={app,scene,board};setReady(true);
      let lastWidth=0,lastHeight=0,lastRasterResolution=app.renderer.resolution;
      const normalizeFixedControls=()=>{
        const host=mount.current;
        if(!host||!app.canvas.isConnected)return;
        const width=host.clientWidth,height=host.clientHeight;
        if(width<=0||height<=0)return;
        if(controlReferencePixels.current===null){
          // Restore the original 16 CSS pixel control diameter.
          controlReferencePixels.current=EYE_CONTROL_DIAMETER_PX;
          // This is set ONCE. It never changes with camera/view zoom,
          // including Castle all-grid and distant overview views.
          host.style.setProperty('--seneternal-control-size',
            controlReferencePixels.current+'px');
        }
        const referencePixels=controlReferencePixels.current;
        const canvas=tableCanvasRect(app.canvas);
        const sx=canvas.width/app.screen.width;
        const sy=canvas.height/app.screen.height;
        if(!(sx>0&&sy>0))return;
        // Global transform is measured on each control's PARENT,
        // which excludes that control's own inverse-scale correction.
        // No button x/y/rotation/pivot/anchor is ever changed.
        const fix=(node:Container,sourceDiameter:number)=>{
          if(node.destroyed||!node.parent)return;
          const p=node.parent;
          // Measure at the actual button anchor, not the mat origin.
          // The battle lens changes magnification and foreshortening by
          // depth, even when two mats have the same visible height.
          const origin=p.toGlobal(new Point(node.x,node.y));
          const oneX=p.toGlobal(new Point(node.x+1,node.y));
          const oneY=p.toGlobal(new Point(node.x,node.y+1));
          const projection=activeTableProjection(host);
          const screen=(q:Point)=>projection?projectTablePoint3D(projection,q.x*sx,q.y*sy,0):{x:q.x*sx,y:q.y*sy};
          const a=screen(origin),b=screen(oneX),d=screen(oneY);
          const worldX=Math.hypot(b.x-a.x,b.y-a.y);
          const worldY=Math.hypot(d.x-a.x,d.y-a.y);
          if(!(worldX>0&&worldY>0))return;
          const desired=referencePixels;
          const factor=desired/sourceDiameter;
          const pxX=factor/worldX,pxY=factor/worldY;
          // Set absolute scales, never multiply an existing scale:
          // otherwise a camera animation accumulates enlargement.
          if(Math.abs(node.scale.x-pxX)>1e-6||Math.abs(node.scale.y-pxY)>1e-6)
            node.scale.set(pxX,pxY);
        };
        const eye=eyeHitTarget.current;
        if(eye&&!eye.destroyed&&eye.parent&&!eye.parent.destroyed){
          // The shared group retains native scale for both buttons and spacing.
          fix(eye.parent,34);
          if(eye.visible&&eye.eventMode!=='none'&&eye.alpha>=.999)eye.scale.set(1);
          const p=eye.toGlobal(new Point(0,0)),edge=eye.toGlobal(new Point(1,0));
          const bounds=eyeHitBounds(Math.hypot((edge.x-p.x)*sx,(edge.y-p.y)*sy));
          eye.hitArea=new Rectangle(bounds.x,bounds.y,bounds.width,bounds.height);
          const castle=castleHitTarget.current;
          if(castle&&!castle.destroyed&&castle.visible&&castle.eventMode!=='none'&&castle.alpha>=.999)castle.scale.set(1);
        }
        for(const button of mergeHitTargets.current){
          if(button.destroyed)continue;
          fix(button,34);
        }
        for(const draw of drawControlRefs.current)if(!draw.destroyed)
          fix(draw,VIEW_BUTTON_RADIUS*2);
      };
      syncFixedControls.current=normalizeFixedControls;
      // This is registered BEFORE scene composition/rendering. Controls
      // are normalized on every ticker frame even during a game-state
      // rebuild or an eased camera transition.
      app.ticker.add(normalizeFixedControls);
      // During an active captured card drag, native perspective owns the
      // entire visible stage. The opaque duplicate GPU pass is needless.
      // Outside that narrow gesture retain Pixi's normal render/hit-test
      // updates, including the very next frame after release/cancel.
      const paintPixi=()=>{
        const host=mount.current,active=drag.current;
        if(!active?.moved||!host||host.dataset.nativePresented!=='true'||!activeTableProjection(host))app.render();
      };
      app.ticker.remove(app.render,app);
      app.ticker.add(paintPixi,undefined,-25);
      unregisterFixedControls=()=>app.ticker.remove(normalizeFixedControls);
      const rescale=()=>{
        if(!mount.current)return;
        const w=Math.max(100,mount.current.clientWidth),h=Math.max(100,mount.current.clientHeight);
        // The locked duel magnifies its source raster before presenting it.
        // Supersample that source only, with a fixed pixel budget to avoid
        // penalizing ordinary overhead play or enormous desktop windows.
        const normalResolution=Math.min(window.devicePixelRatio||1,2);
        const rasterResolution=viewRef.current.kind==='versus'
          ?Math.max(normalResolution,Math.min(3,normalResolution*2,Math.sqrt(8_000_000/(w*h))))
          :normalResolution;
        if(w!==lastWidth||h!==lastHeight||Math.abs(lastRasterResolution-rasterResolution)>.001){
          app.renderer.resize(w,h,rasterResolution);lastWidth=w;lastHeight=h;lastRasterResolution=rasterResolution;
          setViewport(previous=>previous.width===w&&previous.height===h
            ?previous:{width:w,height:h});
        }
        const fit=Math.min(w/(TABLE_VIEW_RADIUS*2),h/(TABLE_VIEW_RADIUS*2));
        const c=camera.current;
        if(heldCamera.current)Object.assign(c,heldCamera.current);
        if(viewRef.current.kind==='versus'&&!heldCamera.current){Object.assign(c,boundDuelCamera(c,battleBaseScale(h,TCG_MAT_HEIGHT)/fit,w,h));}
        const scale=fit*c.zoom;
        // The startup view is a hard camera boundary. Any pointer, wheel,
        // touchpad or pinch gesture can only reveal space already visible
        // when the full table is fitted to the viewport.
        const bounded=heldCamera.current||isBattleView(viewRef.current.kind)
          ?{panX:c.panX,panY:c.panY}:clampTablePan(c.panX,c.panY,c.zoom,w,h);
        c.panX=bounded.panX;c.panY=bounded.panY;
        if(isBattleView(viewRef.current.kind)){
          // One camera-owned coordinate for the fallback, collision plane
          // and native wall. React renders must not overwrite it with an
          // offset captured before the seat layers were fitted.
          const dividerOffset=c.panY+(battleDividerOffsets.get(board)??0)*scale;
          mount.current.style.setProperty('--battle-divider-offset',dividerOffset+'px');
          mount.current.dataset.battleWallY=String(h/2+dividerOffset);
          if(viewRef.current.kind==='versus'){
            mount.current.dataset.battleWallZoom=String(scale/battleBaseScale(h,TCG_MAT_HEIGHT));
            mount.current.dataset.battleWallX=String(w/2+c.panX);
          }else{delete mount.current.dataset.battleWallZoom;delete mount.current.dataset.battleWallX;}
        }else{mount.current.style.removeProperty('--battle-divider-offset');delete mount.current.dataset.battleWallY;delete mount.current.dataset.battleWallZoom;delete mount.current.dataset.battleWallX;}
        scene.scale.set(scale);
        scene.position.set(w/2-BOARD_CENTER*scale+c.panX,h/2-BOARD_CENTER*scale+c.panY);
        const cameraTransform=[scene.x,scene.y,scene.scale.x,scene.scale.y].join(',');
        if(mount.current.dataset.cameraTransform!==cameraTransform){syncCameraArtwork.current();mount.current.dataset.cameraTransform=cameraTransform;}
        // Enforce fixed button diameter during every camera update as
        // well as in the renderer ticker and after every game-state redraw.
        if(radialNode.current&&!radialNode.current.destroyed)radialNode.current.emit('radial-camera-update');
        normalizeFixedControls();
        const hand=tcgMatCells(seatRef.current).find(cell=>cell.row===3&&cell.column===1);
        if(hand){
          const parent=duelLayers.current?.get(seatRef.current)??board;
          // Restore the original HAND-edge attachment: the semicircle
          // starts exactly at the middle of the bottom of the player's mat.
          const bottom=new Point(
            hand.x-Math.sin(hand.angle)*hand.height/2,
            hand.y+Math.cos(hand.angle)*hand.height/2
          );
          const projected=parent.toGlobal(bottom);
          const panelY=actionScreenContactCenter(TCG_MAT_HEIGHT);
          const matLeft=tcgMatWorld(-TCG_MAT_WIDTH/2,panelY,seatRef.current);
          const matRight=tcgMatWorld(TCG_MAT_WIDTH/2,panelY,seatRef.current);
          const anchor=tcgMatWorld(0,panelY,seatRef.current);
          const screen=parent.toGlobal(new Point(anchor.x,anchor.y));
          const projectedLeft=parent.toGlobal(new Point(matLeft.x,matLeft.y));
          const projectedRight=parent.toGlobal(new Point(matRight.x,matRight.y));
          const matScreenWidth=Math.hypot(
            projectedRight.x-projectedLeft.x,projectedRight.y-projectedLeft.y);
          // Original radial diameter = 30% of the visible playmat width.
          // Measure the real transformed mat, so 1v1/Castle use the same
          // relationship even when the seat has a separate view transform.
          // ALWAYS use the mat-projected center and original size.
          // Never clamp, slide, or shrink the radial to fit the viewport.
          // Eye/Castle camera framing is responsible for its visibility.
          const next=fitMatAttachedRadial(
            projected.x,projected.y,matScreenWidth,w,h);
          dockedWheelGeometry.current=next;
          const dock=dockedWheelRef.current;
          if(dock){
            const factor=next.size/180;
            dock.style.transform=`translate3d(${next.x-90*factor}px,${next.y}px,0) scale(${factor})`;
          }

        }

        // Do not wait for the throttled animation ticker to catch the 3D
        // die geometry up with a mouse/touchpad camera move.
        // Overlays are projected together on the renderer ticker.
        const angle=-Math.PI/2+seatRef.current*Math.PI/6;
        const localChair=new Point(BOARD_CENTER+(TABLE_APOTHEM+34)*Math.cos(angle),
          BOARD_CENTER+(TABLE_APOTHEM+34)*Math.sin(angle));
        // Seat tags belong to the TABLE, never the dynamically transformed playmat layers.
        // Player labels belong exclusively to the physical table, never to
        // Castle/Eye opponent or viewer playmat layers.
        const point=board.toGlobal(localChair);
        const tableCenter=board.toGlobal(new Point(BOARD_CENTER,BOARD_CENTER));
        const dx=point.x-tableCenter.x,dy=point.y-tableCenter.y;
        const outward=Math.abs(dx)>Math.abs(dy)?(dx>0?'right' as const:'left' as const):(dy>0?'bottom' as const:'top' as const);
        const width=2*TABLE_APOTHEM*Math.tan(Math.PI/12)*scale;
        playerTagGeometry.current={x:point.x,y:point.y,scale,width,outward};
        const tag=playerTagNode.current;if(tag){tag.style.left=point.x+'px';tag.style.top=point.y+'px';tag.style.setProperty('--seat-scale',String(scale));tag.style.setProperty('--drawer-width',width+'px');tag.dataset.outward=outward;}
        if(callbacks.current.onViewChange&&
          (Math.abs(lastView.current.x-point.x)>.4||
           Math.abs(lastView.current.y-point.y)>.4||
           Math.abs(lastView.current.scale-scale)>1e-5)){
          lastView.current={x:point.x,y:point.y,scale};
          callbacks.current.onViewChange({x:point.x,y:point.y,scale});
        }
      };
      // The radial is HTML, while the mat and dice are Pixi objects. Updating
      // its HTML position only in pointer handlers leaves it a frame behind
      // when Pixi rebuilds/reparents a seat or finishes a camera transform.
      // Project its actual HAND-edge anchor on the renderer ticker instead,
      // using the same live world transform as the dice each rendered frame.
      const syncRadialOnRender=()=>{
        const parent=duelLayers.current?.get(seatRef.current)??board;
        const dock=dockedWheelRef.current;
        if(!dock||parent.destroyed)return;
        const hand=tcgMatCells(seatRef.current).find(cell=>cell.row===3&&cell.column===1);
        if(!hand)return;
        const bottom=new Point(
          hand.x-Math.sin(hand.angle)*hand.height/2,
          hand.y+Math.cos(hand.angle)*hand.height/2
        );
        const point=parent.toGlobal(bottom);
        const panelY=actionScreenContactCenter(TCG_MAT_HEIGHT);
        const left=tcgMatWorld(-TCG_MAT_WIDTH/2,panelY,seatRef.current);
        const right=tcgMatWorld(TCG_MAT_WIDTH/2,panelY,seatRef.current);
        const a=parent.toGlobal(new Point(left.x,left.y));
        const b=parent.toGlobal(new Point(right.x,right.y));
        const width=Math.hypot(b.x-a.x,b.y-a.y);
        if(![point.x,point.y,width].every(Number.isFinite)||width<=0)return;
        const size=width*.30;
        const next={x:point.x,y:point.y,size};
        dockedWheelGeometry.current=next;
        const factor=size/180;
        const transform=`translate3d(${point.x-90*factor}px,${point.y}px,0) scale(${factor})`;
        if(dock.style.transform!==transform)dock.style.transform=transform;
      };
      app.ticker.add(syncRadialOnRender);
      const oldUnregister=unregisterFixedControls;
      unregisterFixedControls=()=>{
        app.ticker.remove(syncRadialOnRender);
        app.ticker.remove(paintPixi);
        oldUnregister();
      };
      updateView.current=rescale;
      resizeObserver=new ResizeObserver(()=>{
        const oldW=lastWidth,oldH=lastHeight;
        rescale();
        // Preserve complete PLAY 03 circle visibility after resizing,
        // not just when Eye/Castle is initially activated.
        if((lastWidth!==oldW||lastHeight!==oldH)&&
          (viewRef.current.kind==='versus'||viewRef.current.kind==='castle')){
          requestAnimationFrame(()=>focusOpponent.current());
        }
      });
      resizeObserver.observe(mount.current!);rescale();
    })().catch(err=>console.error('PixiJS initialization failed',err));
    return()=>{disposed=true;resizeObserver?.disconnect();cancelActiveDrag.current();
      for(const timer of hoverTimers.current)window.clearTimeout(timer);
      hoverTimers.current.clear();
      if(activeFocusAnimation.current!==null)cancelAnimationFrame(activeFocusAnimation.current);
      staticDice3D.current?.destroy();staticDice3D.current=null;
      for(const {img} of artworkCache.current.values()){
        img.onload=null;img.onerror=null;img.remove();
      }
      artworkCache.current.clear();
      for(const bubble of rollBubbles.current.values()){
        window.clearTimeout(bubble.timer);bubble.node.remove();
      }
      rollBubbles.current.clear();
      if(rerollPointer.current){
        window.clearTimeout(rerollPointer.current.timer);
        rerollPointer.current=null;
      }
      dice3DStop.current?.();dice3DStop.current=null;dice3DActive.current=false;
      if(diceThrowAnimation.current!==null)cancelAnimationFrame(diceThrowAnimation.current);
      for(const flying of diceFlying.current)if(!flying.destroyed)flying.destroy({children:true});
      diceFlying.current=[];dicePointer.current=null;
      syncFixedControls.current=()=>{};
      unregisterFixedControls();
      session.current=null;try{app.destroy(true);}catch{/* init may still be in flight */}};
  },[]);
  useLayoutEffect(()=>{
    const current=session.current;
    if(!current||!ready)return;
    const {app,board}=current;
    builtSceneKey.current=sceneKey;
    animations.current.forEach(id=>cancelAnimationFrame(id));animations.current=[];
    for(const timer of hoverTimers.current)window.clearTimeout(timer);
    hoverTimers.current.clear();
    board.removeChildren().forEach(child=>child.destroy({children:true}));
    diceSources.current.clear();diceBadges.current.clear();diceTrayMat.current=null;
    drawerGroups.current.clear();drawerTabs.current.clear();
    eyeHitTarget.current=null;castleHitTarget.current=null;radialNode.current=null;
    drawControlRefs.current=[];
    mergeHitTargets.current=[];
    visuals.current.clear();cardPressHandlers.current.clear();physicalPressHandlers.current=new WeakMap();
    snapHighlight.current=null;
    board.rotation=viewerTableRotation(seat);
    const paintLayers=createTablePaintLayers();
    const seatGroups=drawBackground(board,paintLayers,state,seat,playerName,readonly,mergeOpacity,mergeHoverMs,
      (target,boundary,merged)=>callbacks.current.onMergeCenter(target,boundary,merged),
      ()=>eyeTapHandler.current(),()=>eyeHoldHandler.current(),
      ()=>castleTapHandler.current(),()=>castleHoldHandler.current(),
      ()=>callbacks.current.onOpenTcgSettings(),
       (direction,sourceSeat)=>cycleOpponentHandler.current(direction,sourceSeat),
      (targetSeat,choice)=>toggleRelationHandler.current(targetSeat,choice),
      targetSeat=>castleFocusHandler.current(targetSeat),
      id=>{controlPointer.current=id;},hoverTimers.current,playmat,labelScale,
      bookDesign,bookDock,bookOffset,bookFreeScale,onBookOpen,onBookMove,
      eyeView.kind==='versus'||eyeView.kind==='castle'?eyeView.opponent:null,
      eyeView.kind==='castle',eyeView.castleMode??preferredCastleMode.current,
      preferredCastleMode.current,
      {ally:eyeView.castleFocusedAlly??null,enemy:eyeView.castleFocusedEnemy??null},
      viewport,relations,250,eyeView.castleSelectedEnemy??null,
      boxClosed,drawerGroups.current,drawerTabs.current,toggleBox,
      button=>{eyeHitTarget.current=button;},
      button=>{castleHitTarget.current=button;},
      button=>{mergeHitTargets.current.push(button);},handPlayMode,tableMaterials,textureQuality,customFloorPattern,
      (mat,halfWidth,halfHeight)=>{
        const result:DragObstacle[]=[];
        for(const [id,piece] of visuals.current){
          if(piece.destroyed||!piece.visible)continue;
          const object=currentState.current.objects.find(o=>o.id===id);
          if(!object||(!object.tokenCoin&&!object.throwDice&&
            !['die','miniature','marker','token'].includes(object.kind)))continue;
          const center=mat.toLocal(piece.toGlobal(new Point(0,0)));
          const unit=mat.toLocal(piece.toGlobal(new Point(1,0)));
          const scale=Math.hypot(unit.x-center.x,unit.y-center.y);
          if(!Number.isFinite(scale)||scale<=0)continue;
          const radius=solidRadius(piece)*scale;
          if(radius<=0)continue;
          result.push(bookAgainstDie(center,radius,halfWidth,halfHeight));
        }
        for(const piece of drawerCoinNodes(board)){
          const center=mat.toLocal(piece.toGlobal(new Point(0,0)));
          const unit=mat.toLocal(piece.toGlobal(new Point(1,0)));
          const radius=solidRadius(piece)*Math.hypot(unit.x-center.x,unit.y-center.y);
          if(radius>0)result.push(bookAgainstDie(center,radius,halfWidth,halfHeight));
        }
        return result;
      },intent=>deckboxCallback.current(intent),showOpponentDrawers,showOpponentDrawerContents);
    duelLayers.current=seatGroups;
    // Invisible physical footprints share the exact seat transform of the
    // rendered wooden bases. All existing dice, coin, book and deck collision
    // paths now see the score counters as solid objects.
    const scoreColliders=new Map<number,Container>();
    scoreColliderNodes.set(board,scoreColliders);
    if(state.kind==='tcg')for(let s=0;s<12;s++){
      if(seatGroups&&!seatGroups.has(s))continue;
      const parent=seatGroups?.get(s)??board,node=new Container();
      const local=scoreDragPreview.current?.seat===s?scoreDragPreview.current:scoreLocalPosition(state.playerScores?.[s],scorePositionView(eyeView.kind)),at=tcgMatWorld(local.x,local.y,s);
      node.label='seneternal-score-collider';node.position.set(at.x,at.y);node.rotation=playerSeatRotation(s);
      node.hitArea=new Rectangle(-71,-40,142,80);node.eventMode='none';parent.addChild(node);scoreColliders.set(s,node);
    }

    // Expose the exact existing twelve-sided table footprint and original
    // rim material to the native mesh renderer. No parallel game scene.
    const solidHost=mount.current;
    if(solidHost)setScoreOrbSource(solidHost,{app,read:()=>{
      if(board.destroyed||currentState.current.kind!=='tcg')return [];
      return Array.from({length:12},(_,s)=>{
        if(seatGroups&&!seatGroups.has(s))return null;
        const parent=seatGroups?.get(s)??board;if(parent.destroyed||!parent.visible)return null;
        const score=currentState.current.playerScores?.[s];
        const preview=scoreDragPreview.current?.seat===s?scoreDragPreview.current:null;
        const {x,y}=preview??scoreLocalPosition(score,scorePositionView(viewRef.current.kind));
        const p=tcgMatWorld(x,y,s),q=tcgMatWorld(x+1,y,s);
        const a=parent.toGlobal(new Point(p.x,p.y)),b=parent.toGlobal(new Point(q.x,q.y));
        return {seat:s,turn:!currentState.current.players.length&&s!==seat?'idle':turnOrbStatus(currentState.current,s),value:score?.value??0,unit:score?.unit??1,x:a.x,y:a.y,scale:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)};
      }).filter((v):v is NonNullable<typeof v>=>v!==null);
    }});
    const floorSprite=board.children.find(n=>n.label==='canonical-floor-texture') as TilingSprite|undefined;
    const rimSprite=board.children.find(n=>n.label==='canonical-rim-texture') as TilingSprite|undefined;
    const feltSprite=board.children.find(n=>n.label==='canonical-table-texture') as TilingSprite|undefined;
    const floorLight=board.children.find(n=>n.label==='canonical-floor-light') as Sprite|undefined;
    const floorBackdrop=board.children.find(n=>n.label==='canonical-floor-backdrop');
    const roomShadow=board.children.find(n=>n.label==='canonical-room-shadow') as Sprite|undefined;
    const flatApron=board.children.find(n=>n.label==='canonical-flat-apron');
    const sourceOf=(texture:Texture):FloorSource|null=>{
      const source=texture.source.resource;
      return source instanceof HTMLCanvasElement||source instanceof HTMLImageElement||
        typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap||
        typeof OffscreenCanvas!=='undefined'&&source instanceof OffscreenCanvas?source:null;
    };
    const materialSurface=(sprite:TilingSprite|undefined,sx:number,sy:number):TableMaterialSurface|null=>{
      if(!sprite||sprite.destroyed)return null;
      const texture=sourceOf(sprite.texture);if(!texture)return null;
      const point=(x:number,y:number)=>{const p=sprite.toGlobal(new Point(x,y));return {x:p.x*sx,y:p.y*sy};};
      const origin=point(0,0),r=point(1,0),d=point(0,1),rs=Math.hypot(r.x-origin.x,r.y-origin.y),ds=Math.hypot(d.x-origin.x,d.y-origin.y);
      if(!(rs>0&&ds>0))return null;
      return {texture,origin,right:{x:(r.x-origin.x)/rs,y:(r.y-origin.y)/rs},down:{x:(d.x-origin.x)/ds,y:(d.y-origin.y)/ds},tileWidth:sprite.texture.width*sprite.tileScale.x*rs,tileHeight:sprite.texture.height*sprite.tileScale.y*ds};
    };
    let nativeFloorEnabled=false;
    const toggleFloor=(enabled:boolean)=>{
      if(nativeFloorEnabled===enabled)return;
      nativeFloorEnabled=enabled;
      for(const n of [floorSprite,floorLight,floorBackdrop,roomShadow,flatApron])if(n&&!n.destroyed)n.renderable=!enabled;
      app.renderer.background.alpha=enabled?0:1;
    };
    if(solidHost)setTableFloorProvider(solidHost,{
      active:toggleFloor,
      read:()=>{
        if(!floorSprite||floorSprite.destroyed||seatGroups)return null;
        const texture=sourceOf(floorSprite.texture);
        if(!texture)return null;
        // Host dimensions are the unprojected viewport, never the transformed
        // canvas bounding rectangle. World coordinates come from Pixi itself.
        const sx=solidHost.clientWidth/app.screen.width,sy=solidHost.clientHeight/app.screen.height;
        const point=(n:Container,x:number,y:number)=>{const p=n.toGlobal(new Point(x,y));return {x:p.x*sx,y:p.y*sy};};
        const origin=point(floorSprite,0,0),r=point(floorSprite,1,0),d=point(floorSprite,0,1);
        const rs=Math.hypot(r.x-origin.x,r.y-origin.y),ds=Math.hypot(d.x-origin.x,d.y-origin.y);
        if(!(rs>0&&ds>0))return null;
        const lightTexture=floorLight&&!floorLight.destroyed?sourceOf(floorLight.texture):null;
        const shadowTexture=roomShadow&&!roomShadow.destroyed?sourceOf(roomShadow.texture):null;
        return {texture,origin,right:{x:(r.x-origin.x)/rs,y:(r.y-origin.y)/rs},
          down:{x:(d.x-origin.x)/ds,y:(d.y-origin.y)/ds},
          tileWidth:floorSprite.texture.width*floorSprite.tileScale.x*rs,
          tileHeight:floorSprite.texture.height*floorSprite.tileScale.y*ds,depth:tablePhysicalDimensions(rs).floorDepth,
          light:lightTexture&&floorLight?{texture:lightTexture,origin:point(floorLight,0,0),width:BOARD_W*rs,height:BOARD_W*ds}:undefined,
          shadow:shadowTexture&&roomShadow?{texture:shadowTexture,origin:point(roomShadow,0,0),width:roomShadow.width*rs,height:roomShadow.height*ds}:undefined};
      }
    });
    if(solidHost)setTableSolidProvider(solidHost,()=>{
      if(board.destroyed||seatGroups||!activeTableProjection(solidHost))return null;
      const rect=tableCanvasRect(app.canvas),sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;
      if(!(sx>0&&sy>0))return null;
      const radius=TABLE_APOTHEM/Math.cos(Math.PI/12);
      const points=Array.from({length:12},(_,i)=>{
        const angle=i*Math.PI/6-Math.PI/2-Math.PI/12;
        const p=board.toGlobal(new Point(BOARD_CENTER+radius*Math.cos(angle),BOARD_CENTER+radius*Math.sin(angle)));
        return {x:p.x*sx,y:p.y*sy};
      });
      const o=board.toGlobal(new Point(0,0)),r=board.toGlobal(new Point(1,0));
      const scale=Math.hypot((r.x-o.x)*sx,(r.y-o.y)*sy);
      const id=tableMaterials.rim==='custom-pattern'?'slate':tableMaterials.rim;
      const source=tableMaterialTexture(id,textureQuality).source.resource;
      if(!(source instanceof HTMLCanvasElement||source instanceof HTMLImageElement||
          typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap||
          typeof OffscreenCanvas!=='undefined'&&source instanceof OffscreenCanvas))return null;
      const tile=['walnut','oak','mahogany','wood'].some(wood=>id.includes(wood))?910:
        id==='slate'||id==='marble'?1040:id.includes('slate')||id.includes('marble')?860:
        id.startsWith('brushed-')?670:id.includes('felt')?240:720;
      const rim=materialSurface(rimSprite,sx,sy),felt=materialSurface(feltSprite,sx,sy);
      if(!rim||!felt)return null;
      return {points,...tablePhysicalDimensions(scale),tilePixels:tile*scale,texture:source,rim,felt};
    });
    // Permanent native radial, parented to the player's seat/playmat.
    // Its transform is inherited directly from Pixi, without DOM camera
    // projection or per-frame translated HTML coordinates.
    if(state.kind==='tcg'&&!readonly&&wheelMode==='docked'&&tableControlPrefs.controlMode==='radial'){
      const key='seneternal.radial.v2:'+state.roomId+':'+seat;
      if(radialPlacement.current?.key!==key){let saved:unknown;try{saved=JSON.parse(localStorage.getItem(key)||'null');}catch{}radialPlacement.current={key,value:validRadialPlacement(saved,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,playmatRadialDockLine(TCG_MAT_HEIGHT))};}
      const prefs=tableControlPrefs;
      const saved={...radialPlacement.current.value,docked: prefs.corner==='none'&&radialPlacement.current.value.docked};
      const hand=tcgMatCells(seat).find(cell=>cell.row===3&&cell.column===1);
      if(hand){
        const defaultAnchor=tcgMatWorld(saved.x,saved.y,seat);
        const x=defaultAnchor.x,y=defaultAnchor.y;
        const parent=seatGroups?.get(seat)??board;
        const showViewControls=(show:boolean,animated=true)=>{for(const node of [eyeHitTarget.current,castleHitTarget.current])if(node)waterButton(node,show,animated);};
        showViewControls(saved.docked,false);
        const radial=makePlaymatRadial(x,y,TCG_MAT_WIDTH,
          action=>{
            const ids=selectedSet.current.size?[...selectedSet.current]:selectedRef.current?[selectedRef.current]:[];
            const valid=ids.filter(id=>currentState.current.objects.some(o=>o.id===id&&['card','deck','token','marker'].includes(o.kind)&&(!o.owner||o.owner===actorId||o.owner==='local'&&!currentState.current.players.length)));
            if(valid.length)callbacks.current.onRadialAction(valid,action);
          },
          expanded=>interfaceAction.current(expanded?'Expand':'Collapse',
            'Action radial',expanded?'Show actions':'Hide actions'),
          ()=>selectedSet.current.size?String(selectedSet.current.size):selectedRef.current?'1':'Actions',playmat.sideBoxStyle??'walnut',id=>{controlPointer.current=id;restartSelectionIdle.current();},{
          placement:saved,hubRadius:VIEW_BUTTON_RADIUS/(prefs.size/100),followViewport:prefs.lockSize||prefs.corner!=='none',positionLocked:prefs.corner!=='none',
          screenToParent:(x,y)=>parent.toLocal(tableStagePoint(app,x,y)),
          drop:(x,y,collapsed)=>{const local=tcgMatLocal(x,y,seat);const p=snapRadial(local.x,local.y,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,collapsed,playmatRadialDockLine(TCG_MAT_HEIGHT));return {position:tcgMatWorld(p.x,p.y,seat),placement:p};},
          fit:(home,radius,docked,collapsed)=>{
            // Project the exact native local axes, not a guessed CSS zoom.
            const center=parent.toGlobal(new Point(home.x,home.y));
            const right=parent.toGlobal(new Point(home.x+Math.cos(hand.angle),home.y+Math.sin(hand.angle)));
            const down=parent.toGlobal(new Point(home.x-Math.sin(hand.angle),home.y+Math.cos(hand.angle)));
            const bx={x:right.x-center.x,y:right.y-center.y},by={x:down.x-center.x,y:down.y-center.y};
            const cameraScale=Math.max(.0001,Math.hypot(bx.x,bx.y));
            if(!prefs.lockSize)radialReference.current=null;
            else if(radialReference.current===null)radialReference.current=cameraScale;
            const desired=prefs.size/100*(prefs.lockSize?(radialReference.current??cameraScale)/cameraScale:1);
            const anchor=prefs.corner==='none'?center:cornerAnchor(prefs.corner,app.screen.width,app.screen.height);
            const fitted=fitRadialViewport(anchor,{x:bx.x*desired,y:bx.y*desired},{x:by.x*desired,y:by.y*desired},radius,app.screen.width,app.screen.height,docked,collapsed,8,VIEW_BUTTON_RADIUS/(radius*prefs.size/100));
            const local=parent.toLocal(new Point(fitted.x,fitted.y));
            return {x:local.x,y:local.y,scale:fitted.scale*desired};
          },
          onChange:p=>{const value=prefs.corner==='none'?p:{...radialPlacement.current!.value,collapsed:p.collapsed};radialPlacement.current={key,value};try{localStorage.setItem(key,JSON.stringify(value));}catch{}},
          onDockChange:docked=>showViewControls(docked),
          onSettings:()=>callbacks.current.onOpenTcgSettings(),
          onTableAction:action=>{
            if(action==='view-me'){selectView({kind:'self',opponent:null});requestAnimationFrame(()=>focusMyMat.current());}
            else if(action==='view-single')eyeHoldHandler.current();
            else if(action==='view-multiple'){if(viewRef.current.kind!=='castle')castleTapHandler.current();else if(viewRef.current.castleMode!=='all')castleHoldHandler.current();}
            else radialActionRef.current?.(action);
          },
          isMuted:()=>radialFlags.current.muted,isPaused:()=>radialFlags.current.paused,isChatOpen:()=>radialFlags.current.chat
          });
        // The wheel's lower semicircle is local +Y; world-space anchor alone
        // does not carry the owning seat's rotation. Rotate around its center.
        radial.rotation=hand.angle;
        parent.addChild(radial);
        radialNode.current=radial;
        paintLayers.buttons.attach(radial);
      }
    }
    if(tableControlPrefs.controlMode==='card'){for(const node of [eyeHitTarget.current,castleHitTarget.current])if(node)waterButton(node,false,false);for(const node of mergeHitTargets.current)if(tableSettingsGears.has(node)){node.visible=false;node.renderable=false;node.eventMode='none';}}
    // The docked radial is rendered as a pointer-interactive HTML overlay.
    // Its geometry is synchronized to the actual mat every animation frame,
    // avoiding clipping and paint-layer invisibility of the Pixi fallback.
    updateView.current();
    const snapOverlay=new Graphics();snapOverlay.eventMode='none';board.addChild(snapOverlay);
    paintLayers.objects.attach(snapOverlay);snapHighlight.current=snapOverlay;
    // Play 00 face state is presentation-only; retain the real card's
    // canonical direction in game state for normal hand mode and replay.
    if(previousHandState.current!==state){
      const before=new Map((previousHandState.current?.objects??[])
        .map(card=>[card.id,card]));
      for(const card of state.objects){
        if(card.zone!=='HAND'){play00Conceal.current.delete(card.id);continue;}
        const prior=before.get(card.id);
        if(prior?.zone==='HAND')continue;
        if(prior){
          const pocket=tcgDropZone(prior.x,prior.y,prior.matSeat??seat);
          const fromReserve=prior.zone==='TABLE'&&pocket?.row===1&&pocket?.column===0;
          play00Conceal.current.set(card.id,prior.zone==='DECK'||fromReserve||!prior.faceUp);
        }else play00Conceal.current.set(card.id,true);
      }
      previousHandState.current=state;
    }
    // Every TCG seat has its own physical DECK pocket; sending a card
    // to the top/bottom via gestures must not leave an extra visible card
    // because its source ID uses a different prefix than that deck.
    const pileKey=(o:TableObject)=>state.kind==='tcg'?
      'seat-'+String(o.matSeat??seat):o.id.split('-')[0];
    const deckTop=new Map<string,TableObject>();
    const deckUnderlay=new Map<string,TableObject>();
    const deckCounts=new Map<string,number>();
    for(const o of state.objects.filter(o=>o.zone==='DECK').sort((a,b)=>a.order-b.order)){
      const key=pileKey(o);deckCounts.set(key,(deckCounts.get(key)??0)+1);
      if(!deckTop.has(key))deckTop.set(key,o);
      else if(!deckUnderlay.has(key))deckUnderlay.set(key,o);
    }
    const byId=new Map(state.objects.map(o=>[o.id,o]));
    const visible=state.objects.filter(o=>{
      // In Held Hand View the player's private cards are represented by
      // their interactive near-player fan rather than duplicate miniatures
      // in the distant HAND pocket. This is local presentation only.
      if(handHoldView&&o.zone==='HAND'&&(o.matSeat===seat||o.owner===actorId))
        return false;
      // Carried tokens remain attached to cards in hands and decks, but a
      // hidden carrier must never leave floating coins exposed on the table.
      let ancestor=o;
      for(let n=0;ancestor.carrierId&&n<state.objects.length;n++){
        const parent=byId.get(ancestor.carrierId);
        if(!parent||parent.zone==='DECK'||(parent.zone==='HAND'&&
          parent.owner!==actorId&&parent.owner!=='local'))return false;
        ancestor=parent;
      }
      return o.zone!=='DECK'||deckTop.get(pileKey(o))?.id===o.id||
        deckUnderlay.get(pileKey(o))?.id===o.id;
    });
    // Draw lower stack-order cards first, so a wheel Shuffle visibly
    // changes which overlapping card sits on top, without disrupting
    // object ordering elsewhere on the table.
    const drawGroup=(o:TableObject)=>[o.zone,o.matSeat??-1,
      Math.round(o.x*10),Math.round(o.y*10)].join(':');
    const footprint=(o:TableObject)=>(o.kind==='card'||o.kind==='deck'?62*88:
      o.kind==='board'?310*206:52*52)*Math.pow(o.scale??1,2);
    const ancestry=(o:TableObject):number=>{
      let depth=0,current=o,guard=0;
      while(current.carrierId&&guard++<state.objects.length){
        const parent=state.objects.find(item=>item.id===current.carrierId);
        if(!parent)break;
        depth++;current=parent;
      }
      return depth;
    };
    visible.sort((a,b)=>{
      if(a.kind==='board'||b.kind==='board')
        return Number(a.kind!=='board')-Number(b.kind!=='board');
      // Descendants render over carriers; otherwise smaller objects always
      // sit above bigger cards, including half-size cards and tokens.
      const card=(o:TableObject)=>o.kind==='card'||o.kind==='deck';
      if(card(a)&&card(b)&&Math.abs((a.scale??1)-(b.scale??1))>1e-6)return (b.scale??1)-(a.scale??1);
      if(card(a)!==card(b))return card(a)?-1:1;
      const da=ancestry(a),db=ancestry(b);
      if(da!==db)return da-db;
      const area=footprint(b)-footprint(a);
      if(Math.abs(area)>1)return area;
      return drawGroup(a)===drawGroup(b)?
        (a.zone==='DECK'?b.order-a.order:a.order-b.order):0;
    });
    // Collapse identical overlapping card layers into one actual top card.
    // Keeping 100+ invisible card canvases alive made mass zone moves stutter.
    // Half-size quadrant stacks remain separate because their centers differ.
    const stackKey=(o:TableObject)=>
      [o.zone,o.matSeat??-1,Math.round(o.x),Math.round(o.y),o.scale??1,o.zone==='HAND'&&o.owner!==actorId?o.id:''].join(':');
    const stacks=new Map<string,TableObject[]>();
    for(const o of state.objects){
      if(o.kind!=='card'&&o.kind!=='deck')continue;
      const key=stackKey(o),group=stacks.get(key)??[];
      group.push(o);stacks.set(key,group);
    }
    // Physical supports are independent of the object's local scale. Treat
    // co-located, equal-size cards as one pile, ignoring carrier links inside
    // the pile and keeping nested smaller cards/accessories on its surface.
    const supportBase=nativeObjectSupport(state.objects.map(o=>({...o,angle:playerSeatRotation(o.matSeat??seat)+o.rotation*Math.PI/180})),id=>{
      const object=byId.get(id);
      return object&&(object.kind==='card'||object.kind==='deck')?
        (object.zone==='DECK'?'deck:'+pileKey(object):stackKey(object)):undefined;
    });
    const topRenderedId=new Map<string,string>();
    for(const o of visible){
      if(o.kind!=='card'&&o.kind!=='deck')continue;
      if(o.zone==='DECK')continue;
      topRenderedId.set(stackKey(o),o.id);
    }
    // Always preserve a real second card beneath each visible stack top.
    // Otherwise lifting the only rendered top sprite makes the entire pile
    // appear to vanish until the authoritative move finishes.
    const stackUnderlayId=new Map<string,string>();
    for(const o of visible){
      if(o.kind!=='card'&&o.kind!=='deck'||o.zone==='DECK')continue;
      const key=stackKey(o);
      if(topRenderedId.get(key)!==o.id)stackUnderlayId.set(key,o.id);
    }
    const renderable=visible.filter(o=>
      (o.kind!=='card'&&o.kind!=='deck')||
      o.zone==='DECK'||topRenderedId.get(stackKey(o))===o.id||
      stackUnderlayId.get(stackKey(o))===o.id);
    // Selection contains only currently existing, visible members; never
    // allow a stale deleted card ID into a later wheel action.
    const validIds=new Set(state.objects.map(o=>o.id));
    if([...selectedSet.current].some(id=>!validIds.has(id))){
      const still=[...selectedSet.current].filter(id=>validIds.has(id));
      selectedSet.current=new Set(still);
      queueMicrotask(()=>setSelectedIds(still));
    }
    const skipMassAnimations=/^\\d+ selected cards|^Moved stack of/.test(state.message??'');
    const staticEntries:StaticDiePlacement[]=[];
    const collectOpponentDice=(node:Container)=>{
      const match=/^remote-die:(\d+):(\d+)$/.exec(node.label);
      if(match){
        const remoteSeat=Number(match[1]),sides=Number(match[2]);
        const player=state.players.find(p=>p.seat===remoteSeat);
        if(player||seatGroups?.has(remoteSeat))staticEntries.push({id:node.label,piece:node,sides,source:true,caption:diceLabel(sides),themeId:resolveDiceTheme(normalizeDiceAppearance(player?state.appearances?.[player.id]?.dice:undefined),sides)});
      }
      for(const child of node.children)if(child instanceof Container)collectOpponentDice(child);
    };
    if(state.kind==='tcg')collectOpponentDice(board);
    // Replay each remote flight once, never on an initial saved-room snapshot.
    const observed=observedFlights.current;
    const sameRoom=observed.room===state.roomId;
    if(!sameRoom){observed.room=state.roomId;observed.marks.clear();observed.starts.clear();remoteMotion.current.clear();remoteSeen.current.clear();}
    const liveFlightIds=new Set<string>();
    for(const obj of state.objects){
      if(!obj.throwFlight?.length)continue;
      liveFlightIds.add(obj.id);
      const mark=String(obj.throwExpiresAt)+'|'+JSON.stringify(obj.throwFlight.at(-1));
      if(sameRoom&&observed.marks.get(obj.id)!==mark&&obj.throwActor&&obj.throwActor!==actorId&&obj.throwActor!=='local'&&!readonly&&!remoteSeen.current.has(obj.throwActor+'|'+obj.throwMotionId)&&(!obj.throwExpiresAt||obj.throwExpiresAt>Date.now()))observed.starts.set(obj.id,performance.now());
      observed.marks.set(obj.id,mark);
    }
    for(const id of observed.marks.keys())if(!liveFlightIds.has(id)){observed.marks.delete(id);observed.starts.delete(id);}
    for(const id of [...dieShownAt.current.keys()]){
      if(!state.objects.some(object=>object.id===id))dieShownAt.current.delete(id);
    }
    const coinLayers:{piece:Container;el:HTMLDivElement;displayScale:number;source:boolean}[]=[];
    // Stack badges live ABOVE the high-resolution HTML card artwork.
    // They remain independent hit targets when the underlying 99 cards
    // are efficiently culled from Pixi and the browser's image compositor.
    const stackBadges:{piece:Container;button:HTMLButtonElement;size:number;offset:Point}[]=[];
    const drawButtons:{piece:Container;button:HTMLButtonElement}[]=[];
    const mergeButtons:{piece:Container;button:HTMLButtonElement}[]=[];
    for(const piece of mergeHitTargets.current){
      const spec=zoneMergeMedallions.get(piece);if(!spec)continue;
      const button=document.createElement('button');button.type='button';
      button.className='seneternal-stack-count seneternal-zone-merge';
      button.dataset.mergeSeat=String(spec.seat);button.dataset.mergeBoundary=String(spec.boundary);
      button.setAttribute('aria-label',(spec.merged?'Unmerge':'Merge')+' zones '+(spec.boundary+1)+' and '+(spec.boundary+2)+' · Player '+(spec.seat+1));
      button.title=button.getAttribute('aria-label')!;
      button.disabled=!spec.editable;
      const kind=spec.merged?'minus':'plus',img=document.createElement('img');
      img.alt='';img.draggable=false;img.src=engravedMedallions.imageUrl(kind,spec.merged,false);
      button.appendChild(img);
      button.style.opacity=String(Math.max(.45,mergeOpacity));
      let hoverStarted=Infinity;
      button.addEventListener('pointerenter',()=>{hoverStarted=performance.now();img.src=engravedMedallions.imageUrl(kind,spec.merged,true);button.style.opacity='1';});
      button.addEventListener('pointerleave',()=>{hoverStarted=Infinity;img.src=engravedMedallions.imageUrl(kind,spec.merged,false);button.style.opacity=String(Math.max(.45,mergeOpacity));});
      button.addEventListener('pointerdown',e=>{e.stopPropagation();controlPointer.current=e.pointerId;});
      button.addEventListener('click',e=>{e.stopPropagation();if(spec.editable&&heldPointer.current===null&&!drag.current&&!handGesture.current&&(e.detail===0||performance.now()-hoverStarted>=mergeHoverMs))spec.activate();});
      mount.current?.appendChild(button);mergeButtons.push({piece,button});
    }
    // One anchor-projection path, proportional physical scale, all views.
    const medallionLayout=new TableMedallionLayout();
    const medallionBasisMatrix=new Matrix();
    const positionMedallion=(button:HTMLButtonElement,p:Point,sx:number,sy:number,z=0,basisSource?:Container)=>{
      const host=mount.current;if(!host)return;
      if(button.parentElement!==host)host.appendChild(button);
      const projection=activeTableProjection(host);
      if(projection){const m=projection.matrix3D;if(m[3]*p.x*sx+m[7]*p.y*sy+m[11]*z+m[15]<=.001){button.style.visibility='hidden';return;}}
      const projected=projection?projectTablePoint3D(projection,p.x*sx,p.y*sy,z):{x:p.x*sx,y:p.y*sy};
      if(!Number.isFinite(projected.x+projected.y)){button.style.visibility='hidden';return;}
      const basis=basisSource?.getGlobalTransform(medallionBasisMatrix);
      const physicalScale=projectedMedallionScale(projection,{x:p.x*sx,y:p.y*sy},z,basis?[basis.a*sx,basis.b*sy,basis.c*sx,basis.d*sy]:[sx,0,0,sy]);
      // Retain the approved 40px at each ordinary fitted view (whole
      // table, self mat, or opponent matchup), then scale in proportion
      // to actual camera/card magnification around that view. In 3D use
      // the lens' reference distance, not the current moved camera depth.
      const fit=Math.min(host.clientWidth/(TABLE_VIEW_RADIUS*2),host.clientHeight/(TABLE_VIEW_RADIUS*2));
      const view=viewRef.current.kind;
      const base=view==='self'?fit*Math.max(MIN_TABLE_ZOOM,battleMinZoom.current):isBattleView(view)?battleBaseScale(host.clientHeight,TCG_MAT_HEIGHT):fit;
      const scale=physicalScale/Math.max(.001,base*(projection?.pose.zoom??1)*Math.sqrt(sx*sy));
      const size=tableMedallionDiameter(scale,host.clientWidth,host.clientHeight);
      const measured=scale.toFixed(5);if(button.dataset.medallionScale!==measured)button.dataset.medallionScale=measured;
      const at=medallionLayout.place(projected,size);
      if(button.style.visibility!=='visible')button.style.visibility='visible';if(button.style.left!==at.x+'px')button.style.left=at.x+'px';if(button.style.top!==at.y+'px')button.style.top=at.y+'px';
      const diameter=size+'px';
      if(button.style.getPropertyValue('--seneternal-medallion-size')!==diameter)button.style.setProperty('--seneternal-medallion-size',diameter);
      if(button.style.getPropertyValue('--seneternal-control-size')!==diameter)button.style.setProperty('--seneternal-control-size',diameter);
      const art=button.firstElementChild as SVGElement|HTMLElement|null;
      if(art&&art.style.getPropertyValue('width')!==diameter){
        // SVG's intrinsic width/height attributes can retain the initial
        // 40px despite the wrapper's newly projected dimensions. Size
        // the actual artwork and hit target atomically from the same value.
        for(const key of ['width','height','min-width','min-height','max-width','max-height'])art.style.setProperty(key,diameter,'important');
        if(art instanceof SVGElement){art.setAttribute('width',String(size));art.setAttribute('height',String(size));}
      }
      for(const key of ['width','height','min-width','min-height','max-width','max-height'])if(button.style.getPropertyValue(key)!==diameter||button.style.getPropertyPriority(key)!=='important')button.style.setProperty(key,diameter,'important');
    };
    const shuffleFx:{piece:Container;el:HTMLDivElement}[]=[];
    // Only the VISUAL copy is magnified. Every source or placed coin keeps
    // its Pixi pointer hit area, center click and drag behavior unchanged.
    // Append the 3x preview directly to <body>, beside the top-tier dice and
    // radial previews, not under the card-image or drawer stacking contexts.
    let hoveredCoin:{piece:Container;el:HTMLDivElement;preview:HTMLDivElement}|null=null;
    const clearCoinHover=(piece?:Container)=>{
      if(!hoveredCoin||(piece&&hoveredCoin.piece!==piece))return;
      hoveredCoin.preview.remove();hoveredCoin=null;
    };
    const setCoinHover=(piece:Container,el:HTMLDivElement)=>{
      if(!tablePrefsRef.current.hoverZoom)return;
      // A real coin may be placed ON a stack-count marker. When the
      // marker takes pointer focus Pixi can retain coin-hover state,
      // leaving a giant 3x coin over the tiny count control. Never let
      // the coin magnifier obscure the stack's clickable counter.
      if(hoveredCoin?.piece===piece)return;
      clearCoinHover();
      const preview=el.cloneNode(true) as HTMLDivElement;
      preview.classList.add('seneternal-coin-hover-top-layer');
      // Source drawer labels should stay on their normal rack baseline.
      preview.querySelector('.seneternal-drawer-coin-caption')?.remove();
      preview.setAttribute('aria-hidden','true');
      preview.style.cssText='position:fixed;left:0;top:0;width:36px;height:36px;'+
        'transform-origin:0 0;clip-path:none;pointer-events:none;user-select:none;'+
        'display:block;will-change:transform;';
      document.body.appendChild(preview);
      hoveredCoin={piece,el,preview};
    };
    const showCoinAboveArtwork=(piece:Container,value:number|string,sign:1|-1,source:boolean,color='#d8b979',editable=false,displayScale=1,style:CoinAppearance=coinAppearance,caption?:string)=>{
      const el=coinDomVisual(value,sign,source,style,color,editable,caption);
      mount.current?.appendChild(el);
      coinLayers.push({piece,el,displayScale,source});
      return el;
    };
    // All eight permanent die and flipcoin generators share the RIGHT
    // drawer with the two coins and the deckbox. Four paired rows preserve
    // the same 20-count, selection, throw and reroll interactions.
    if(state.kind==='tcg'){
      const mat=drawerGroups.current.get(1);
      if(!mat)throw new Error('Right drawer is missing');
      diceTrayMat.current=mat;
      const boxX=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
      const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
      const dock=bookDockGeometry();
      const slots=diceRackLocations(boxX,top,dock.y-dock.height*1.06/2);
      DICE_TYPES.forEach((sides,index)=>{
        const source=new Container();
        // The source belongs inside this drawer; a closed drawer never
        // leaks an unattached high-priority object through the playmat.
        // Never hide a whole source when the drawer starts moving.
        // Pixi's stencil reveals it incrementally past the felt edge.
        source.visible=true;
        // Fixed, real right-drawer coordinates. Zoom and camera changes
        // never edit their physical slot positions.
        source.position.set(slots[index].x,slots[index].y);
        const badge=diceQuantitiesRef.current[sides]??0;
        const face=makeDie(sides,undefined,badge);
        face.scale.set(DICE_SOURCE_RACK_SCALE);
        source.addChild(face);
        const name=drawerLabel(diceLabel(sides));
        name.position.set(0,DICE_RACK_LABEL_OFFSET);
        source.addChild(name);
        // Live-updated badge is a separate child so click counting does
        // not create a new scene or interrupt another piece's drag.
        const quantity=new Container();
        const count=label(badge?'×'+badge:'',11,0xfff6d2,'bold');
        const backing=new Graphics().roundRect(-14,-8,28,17,7)
          .fill({color:0x15373a,alpha:.97})
          .stroke({color:0xcfece5,alpha:.85,width:1.1});
        backing.visible=badge>0;
        quantity.addChild(backing);quantity.addChild(count);
        quantity.position.set(0,0);
        // The visible count is rendered by the 3D overlay above the mesh.
        quantity.visible=false;
        quantity.eventMode='none';
        source.addChild(quantity);
        diceBadges.current.set(sides,{body:quantity,count});
        // Sources and their fallback labels must share their own wooden
        // drawer's accessory paint layer; the real 3D die and caption use
        // one 3D pass in Dice3DStatic.
        mat.addChild(source);
        diceSources.current.set(sides,source);
        staticEntries.push({id:'source-'+sides,piece:source,sides,source:true,
          caption:diceLabel(sides),quantity:badge,themeId:resolveDiceTheme(diceAppearance,sides)});
        if(readonly)return;
        source.eventMode='static';source.cursor='grab';
        // Click diameter agrees with larger 3D die while remaining clear
        // of its adjacent column's click target.
        source.hitArea=new Circle(0,0,13*DICE_SOURCE_RACK_SCALE+6);
        source.on('pointerover',()=>{
          source.cursor='grab';if(tablePrefsRef.current.hoverZoom)staticDice3D.current?.setEmphasis('source-'+sides,true);
        });
        source.on('pointerout',()=>{
          source.cursor='grab';staticDice3D.current?.setEmphasis('source-'+sides,false);
        });
        source.on('pointerupoutside',()=>staticDice3D.current?.setEmphasis('source-'+sides,false));
        source.on('pointercancel',()=>staticDice3D.current?.setEmphasis('source-'+sides,false));
        const beginSourcePress=(e:PiecePress)=>{
          if(e.button!==0)return;
          e.stopPropagation();
          controlPointer.current=e.pointerId;
          const held={pointerId:e.pointerId,sides,startX:e.clientX,startY:e.clientY,
            lastX:e.clientX,lastY:e.clientY,lastAt:performance.now(),speed:0,
            at:performance.now(),held:false,ghost:undefined as Container|undefined,
            history:[{x:e.clientX,y:e.clientY,t:pointerSampleTime(e)}],
            timer:undefined as number|undefined,
            pickup:undefined as (()=>void)|undefined};
          // The same Three.js die lifts on hold OR when a fast throw starts.
          // Dragging immediately does not have to wait for the hold timer.
          const pickup=()=>{
            if(dicePointer.current!==held||held.held||!session.current)return;
            held.held=true;
            if(held.timer!==undefined)window.clearTimeout(held.timer);
            const ghost=new Container();
            physicalRadii.set(ghost,dieContactRadius(sides));
            ghost.eventMode='none';
            ghost.position.copyFrom(board.toLocal(source.toGlobal(new Point(0,0))));
            board.addChild(ghost);
            held.ghost=ghost;
            const id='source-'+sides;
            staticDice3D.current?.setEntries(staticDiceEntries.current.map(entry=>entry.id===id
              ?{...entry,piece:ghost,source:false,drawerClosed:false,caption:undefined,quantity:undefined}:entry));
            // The unchanged 3D model is repositioned, not reconstructed.
            staticDice3D.current?.setEmphasis(id,false);
          };
          held.pickup=pickup;
          held.timer=window.setTimeout(pickup,120);
          dicePointer.current=held;
        };
        source.on('pointerdown',beginSourcePress);physicalPressHandlers.current.set(source,beginSourcePress);
      });
    }
    // Fixed, interactive source coins live inside the *local* right tray.
    // Their Pixi transform follows the mat in all three camera modes.
    if(state.kind==='tcg'){
      const mat=drawerGroups.current.get(1);
      if(!mat)throw new Error('Right drawer is missing');
      // Exactly two permanent sources: adjustable standard and entry-only Custom.
      const values=[coinNumericValue(customCoinText).value,coinSources.values[0]??10];
      const faces=[customCoinText,String(values[1])];
      const boxX=TCG_MAT_WIDTH/2+TCG_MAT.cardWidth/2+3;
      const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
      values.forEach((value,index)=>{
        const source=new Container();
        // Its metal face is clipped against the moving playmat edge,
        // not made visible all at once after the drawer finishes sliding.
        source.visible=true;
        // Match the LEFT dice rack's 25-unit top row and 18-unit label
        // offset. Small physical coins share one row inside the narrow felt.
        source.position.set(boxX+(index===0?-15:15),top+25);
        const isEditable=index===0;
        // Accommodate enlarged user-selected coin sizes, without allowing
        // either coin/overlay to break through the drawer sidewalls.
        const sourceScale=drawerCoinScale(coinAppearance.size);
        source.label=DRAWER_COIN_LABEL;
        physicalRadii.set(source,coinContactRadius(coinAppearance.size)*sourceScale);
        const color=coinSources.colors[isEditable?1:0]??(isEditable?'#c4d8d9':'#d8b979');
        const face=makeCoin(isEditable?faces[index]:value,coinAppearance,true,1,color,isEditable);
        face.scale.set(face.scale.x*sourceScale);
        source.addChild(face);
        // Both markings use exactly the dice-label font size and baseline.
        const symbol=drawerLabel(isEditable?'∞':'∑',isEditable?16:8.8);
        symbol.position.set(0,18);symbol.eventMode='none';symbol.label='native-drawer-caption';
        // The working HTML metal face also owns its engraved label. Keep
        // this fallback as a child of the same source, not a separate layer.
        symbol.visible=true;
        source.addChild(symbol);
        const highlight=new Graphics();
        highlight.scale.set(coinAppearance.size*1.08*sourceScale);
        highlight.eventMode='none';source.addChild(highlight);
        // The Pixi coin and its lettering remain in the drawer accessory
        // layer together. HTML coin art follows the same source transform.
        mat.addChild(source);
        const coinOverlay=showCoinAboveArtwork(source,isEditable?faces[index]:value,1,true,color,isEditable,sourceScale,coinAppearance);
        if(readonly)return;
        source.eventMode='static';source.cursor='pointer';
        // The coin mesh internally clamps appearance.size; hit detection
        // must use that same clamp so small custom sizes remain clickable.
        const visibleSize=Math.max(.75,Math.min(1.3,coinAppearance.size));
        const sourceRadius=solidRadius(source);
        source.hitArea=new Circle(0,0,sourceRadius+4);
        const sideAt=(global:Point):1|-1|0=>{
          const here=source.toLocal(global);
          if(Math.hypot(here.x,here.y)<=Math.max(5,10.3*visibleSize*1.08*sourceScale))return 0;
          return here.y<0?1:-1;
        };
        const highlightSide=(global:Point)=>{
          const side=sideAt(global);
          coinHighlight(highlight,side);
          coinOverlay.dataset.hover=String(side);
        };
        source.on('pointerover',e=>{
          coinHighlight(highlight,0);
          coinOverlay.dataset.hover='0';
          setCoinHover(source,coinOverlay);
        });
        // Treat the entire coin as one hover target; switching regions inside
        // its face must not repeatedly invalidate the magnified preview.
        source.on('pointerout',()=>{
          coinHighlight(highlight,0);
          coinOverlay.dataset.hover='0';
          clearCoinHover(source);
        });
        source.on('pointercancel',()=>clearCoinHover(source));
        const beginCoinPress=(e:PiecePress)=>{
          if(e.button!==0)return;
          e.stopPropagation();
          controlPointer.current=e.pointerId;
          const region=sideAt(e.global);
          const sign:1|-1=region===0?1:region;
          // One complete draggable hit target. The feature only activates
          // after a stationary center RELEASE, never on pointerdown.
          const onCenterTap=region===0?()=>{
            const projected=source.toGlobal(new Point(0,0));
            const rect=tableCanvasRect(app.canvas);
            const x=projected.x*rect.width/app.screen.width;
            const y=projected.y*rect.height/app.screen.height;
            if(index===0){
              setCoinMenu(null);setCoinColorsOpen(false);
              setCoinDraft(customCoinText);
              setCoinEditing({x,y});
            }else{
              setCoinEditing(null);setCoinColorsOpen(false);
              setCoinMenu(previous=>previous?.type==='source'&&previous.index===index
                ?null:{type:'source',index,x,y});
            }
          }:undefined;
          const ghost=new Container();
          ghost.addChild(makeCoin(isEditable?faces[index]:value,coinAppearance,false,sign,color,isEditable));
          physicalRadii.set(ghost,coinContactRadius(coinAppearance.size));
          sourceCoinOrigins.set(ghost,source);
          ghost.position.copyFrom(source.position);
          ghost.visible=false;ghost.alpha=.85;mat.addChild(ghost);
          paintLayers.objects.attach(ghost);
          const ghostEl=showCoinAboveArtwork(ghost,isEditable?faces[index]:value,sign,false,color,isEditable);
          tokenDrag.current={pointerId:e.pointerId,value,sign,
            ...(isEditable?{coinText:faces[index]}:{}),
            startX:e.clientX,startY:e.clientY,mat,ghost,ghostEl,color,onCenterTap,
             history:[{x:e.clientX,y:e.clientY,t:pointerSampleTime(e)}]};
        };
        source.on('pointerdown',beginCoinPress);physicalPressHandlers.current.set(source,beginCoinPress);
      });
    }
    // Newly built scene inherits the in-flight position before its first paint.
    syncDrawerMotion();
    // Use browser <img> elements for actual card art, just like the Deck
    // Builder. Third-party card art often disallows WebGL/CORS texture uploads
    // even while rendering perfectly in an ordinary HTML image.
    const artLayers:{piece:Container;img:HTMLImageElement}[]=[];
    const visibleArtworkIds=new Set<string>();
    const imagesRoot=mount.current;
    const loadProgressiveCardArt=(img:HTMLImageElement,original:string,preferred:string)=>{
      // Show the smallest available card image IMMEDIATELY. Upgrade only
      // once the high-resolution replacement has finished downloading.
      // This prevents blank decks on slow networks or large tables.
      img.dataset.originalUrl=original;
      img.dataset.fallbackAttempted='0';
      if(img.getAttribute('src')!==original)img.src=original;
      if(img.complete&&img.naturalWidth>0&&img.isConnected)img.style.display='block';
      if(preferred!==original){
        const upgrade=new Image();
        upgrade.decoding='async';
        upgrade.onload=()=>{
          if(img.isConnected&&img.dataset.originalUrl===original)img.src=preferred;
        };
        upgrade.src=preferred;
      }
    };
    const artWorldMatrix=new Matrix();
    const syncArtGeometry=(sx:number,sy:number)=>{
      for(const {piece,img} of artLayers){
        if(piece.destroyed||!img.isConnected)continue;
        // A cache hit can finish before load dispatch, and a scene rebuild
        // can detach an image between decode and its onload callback.
        // Reconcile from the browser's actual decoded-image state on each
        // projection, rather than allowing a missed event to hide artwork.
        if(img.style.display==='none'&&img.complete&&img.naturalWidth>0)img.style.display='block';
        // Exact same affine transform, with one ancestor walk rather than
        // three independent toGlobal calls and six temporary points.
        const m=piece.getGlobalTransform(artWorldMatrix);
        const aa=m.a*sx,bb=m.b*sy,cc=m.c*sx,dd=m.d*sy;
        // Artwork is precisely the card body's width/height and follows
        // every Pixi camera/mat/seat/selection transform.
        const tx=m.tx*sx-31*aa-44*cc;
        const ty=m.ty*sy-31*bb-44*dd;
        // Render at the actual zoom's pixel density, instead of asking the
        // compositor to magnify a 62x88 layer. Limit the high-detail
        // framebuffer to on-screen cards and cap it to 8x (never the old
        // unconditional 12x on every object, which exhausted GPU memory).
        // Keep a stable backing size; only the compositor matrix changes.
        const sharp=4;
        if(img.dataset.rasterScale!==String(sharp)){
          img.dataset.rasterScale=String(sharp);
          img.style.width=62*sharp+'px';
          img.style.height=88*sharp+'px';
          img.style.borderRadius=6*sharp+'px';
        }
        // Apply inverse scale to keep identical card geometry and placement
        // regardless of how many pixels the full-resolution image samples.
        const affine=[aa/sharp,bb/sharp,cc/sharp,dd/sharp,tx,ty] as const;
        const transform='matrix('+affine.join(',')+')';
        if(img.style.transform!==transform)img.style.transform=transform;
      }
    };
    const syncDrawButtons=(sx:number,sy:number)=>{
      const root=mount.current,native=root?.dataset.nativePresented==='true';
      medallionLayout.reset(root?.clientWidth??0,root?.clientHeight??0);
      // Build a tiny screen-space lookup once, rather than projecting
      // every visual for every deck draw button. Overhead needs no height.
      const heights=new Map<string,{x:number;y:number;z:number}[]>();
      if(native&&drawButtons.length)for(const visual of visuals.current.values()){
        if(visual.destroyed||!visual.visible)continue;
        const q=visual.toGlobal(new Point(0,0)),key=Math.floor(q.x/2)+':'+Math.floor(q.y/2);
        const bucket=heights.get(key)??[];bucket.push({x:q.x,y:q.y,z:getNativeAssetHeight(visual)});heights.set(key,bucket);
      }
      for(const {piece,button} of drawButtons){
        if(piece.destroyed||!button.isConnected)continue;
        const p=piece.toGlobal(new Point(0,0));let height=0;
        if(native)for(let x=Math.floor(p.x/2)-1;x<=Math.floor(p.x/2)+1;x++)for(let y=Math.floor(p.y/2)-1;y<=Math.floor(p.y/2)+1;y++)
          for(const q of heights.get(x+':'+y)??[])if(Math.hypot(q.x-p.x,q.y-p.y)<2)height=Math.max(height,q.z);
        positionMedallion(button,p,sx,sy,native?height+.5:0,piece.parent??undefined);
      }
      // Give actual input targets first choice of their original anchors.
      // Read-only opponent decorations must never push our clickable pile
      // counts and merge controls away from their corresponding cards.
      const syncMerge=(piece:Container,button:HTMLButtonElement)=>{
        if(piece.destroyed||!piece.parent||!button.isConnected)return;
        const p=piece.toGlobal(new Point(0,0)),edge=piece.parent.toGlobal(new Point(piece.x+1,piece.y));
        positionMedallion(button,p,sx,sy,native?3.2*Math.hypot((edge.x-p.x)*sx,(edge.y-p.y)*sy):0,piece.parent);
      };
      const syncStack=({piece,button,size,offset}:typeof stackBadges[number])=>{
        if(piece.destroyed||!button.isConnected)return;
        if(size<=0){button.style.display='none';return;}
        positionMedallion(button,piece.toGlobal(offset),sx,sy,native?getNativeAssetHeight(piece):0,piece);
        button.style.display='grid';
      };
      for(const badge of stackBadges)if(badge.button.style.pointerEvents!=='none')syncStack(badge);
      for(const {piece,button} of mergeButtons)if(!button.disabled)syncMerge(piece,button);
      for(const {piece,button} of mergeButtons)if(button.disabled)syncMerge(piece,button);
      for(const badge of stackBadges)if(badge.button.style.pointerEvents==='none')syncStack(badge);
    };
    syncCameraArtwork.current=()=>{const rect=tableCanvasRect(app.canvas);const sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;syncArtGeometry(sx,sy);syncDrawButtons(sx,sy);};
    let previousCamera='';
    const syncCardArtwork=()=>{
      const root=mount.current;
      if(!root||!session.current)return;
      const rect=tableCanvasRect(session.current.app.canvas);
      syncDrawerMotion();
      const sx=rect.width/session.current.app.screen.width;
      const sy=rect.height/session.current.app.screen.height;
      const cameraKey=[session.current.scene.x,session.current.scene.y,session.current.scene.scale.x,session.current.scene.scale.y,board.rotation,rect.width,rect.height].join('|');
      const cameraChanged=previousCamera!==cameraKey;previousCamera=cameraKey;
      if(cameraChanged&&activeTableProjection(root))root.dispatchEvent(new Event('seneternal-floor-refresh'));
      const overlay=cardControlsNode.current;
      const activeId=selectedRef.current;const activePiece=activeId?visuals.current.get(activeId):undefined;
      const syncAttachedControls=()=>{
        if(!overlay)return;
        if(tablePrefsRef.current.controlMode!=='card'||!activeId||overlay.dataset.cardId!==activeId||!activePiece||activePiece.destroyed||!activePiece.parent||!activePiece.visible||!activePiece.renderable){overlay.style.visibility='hidden';return;}
        const p=activePiece.toGlobal(new Point(0,0)),u=activePiece.toGlobal(new Point(1,0)),v=activePiece.toGlobal(new Point(0,1));
        const affine=[(u.x-p.x)*sx,(u.y-p.y)*sy,(v.x-p.x)*sx,(v.y-p.y)*sy,p.x*sx,p.y*sy] as const;
        const projection=activeTableProjection(root);
        const height=getNativeAssetHeight(activePiece)+.035*Math.sqrt(Math.hypot(affine[0],affine[1])*Math.hypot(affine[2],affine[3]));
        const matrix=projection&&(root.dataset.nativePresented==='true'||root.dataset.lockedBattle==='true')?cardAttachedProjection(projection,affine,root.dataset.nativePresented==='true'?height:0):'matrix('+affine.join(',')+')';
        if(overlay.style.getPropertyValue('--card-attached-transform')!==matrix)overlay.style.setProperty('--card-attached-transform',matrix);
        overlay.style.visibility='visible';
      };
      for(const {piece,el} of shuffleFx){
        if(piece.destroyed||!el.isConnected)continue;
        const p=piece.toGlobal(new Point(0,0));
        el.style.left=(p.x*sx)+'px';
        el.style.top=(p.y*sy)+'px';
      }
      syncArtGeometry(sx,sy);syncDrawButtons(sx,sy);
      // A separate DOM layer at z-index 6 keeps every coin above every
      // imported card image (z-index 5), even during camera or card motion.
      for(const {piece,el,displayScale,source} of coinLayers){
        if(piece.destroyed||!el.isConnected)continue;
        let visible=true,ancestor:Container|null=piece;
        while(ancestor){
          if(!ancestor.visible){
            visible=false;break;
          }
          ancestor=ancestor.parent;
        }
        if(!visible){
          el.style.display='none';
          clearCoinHover(piece);
          continue;
        }
        if(el.style.display!=='block')el.style.display='block';
        const m=piece.getGlobalTransform(artWorldMatrix),p={x:m.tx,y:m.ty};
        const aa=m.a*sx,bb=m.b*sy,cc=m.c*sx,dd=m.d*sy;
        const ax=aa*displayScale,bx=bb*displayScale;
        const cx=cc*displayScale,dy=dd*displayScale;
        const tx=p.x*sx-18*ax-18*cx;
        const ty=p.y*sy-18*bx-18*dy;
        const transform=`matrix(${ax},${bx},${cx},${dy},${tx},${ty})`;
        if(el.style.transform!==transform)el.style.transform=transform;
        // CORS-restricted cards retain HTML artwork above the native mesh.
        // Reuse the matching coin face at its physical surface height when
        // that artwork would otherwise occlude the native coin.
        const fallbackOverlap=root.dataset.nativePresented==='true'&&!source&&artLayers.some(({piece:card,img})=>{
          if(card.destroyed||!card.visible||!img.isConnected||img.dataset.nativeArt==='true'||img.style.display==='none')return false;
          const local=card.toLocal(new Point(p.x,p.y));
          const radius=18*Math.max(Math.hypot(aa,bb),Math.hypot(cc,dd))*displayScale;
          const center=card.toGlobal(new Point(0,0)),edge=card.toGlobal(new Point(1,0));
          const cardScale=Math.max(.001,Math.hypot((edge.x-center.x)*sx,(edge.y-center.y)*sy));
          return Math.hypot(Math.max(0,Math.abs(local.x)-31),Math.max(0,Math.abs(local.y)-44))<=radius/cardScale;
        });
        if(fallbackOverlap){
          if(el.dataset.nativeFallbackAbove!=='true')el.dataset.nativeFallbackAbove='true';
          const height=getNativeAssetHeight(piece)+'px';
          if(el.style.getPropertyValue('--coin-native-height')!==height)el.style.setProperty('--coin-native-height',height);
        }else if(el.dataset.nativeFallbackAbove){delete el.dataset.nativeFallbackAbove;el.style.removeProperty('--coin-native-height');}

        // HTML coin art is above Pixi's stencil, so impose that SAME
        // clipping edge in its own 36px local image coordinates.
        // As the drawer slides, the coin is uncovered one pixel at a time.
        if(source&&piece.parent){
          const drawer=piece.parent;
          const edge=TCG_MAT_WIDTH/2+4;
          const x=piece.position.x+drawer.position.x;
          const clipLeft=Math.max(0,Math.min(36,18+(edge-x)/displayScale));
          el.style.clipPath=`inset(0 0 0 ${clipLeft}px)`;
        }else el.style.clipPath='none';
        if(hoveredCoin?.piece===piece){
          const preview=hoveredCoin.preview;
          // The preview retains the face color, material, value, orientation
          // and hover-side highlight. It ignores drawer clipping entirely.
          // Multiply the exact camera/object matrix by 3 around the center.
          preview.dataset.hover=el.dataset.hover??'0';
          const zoom=3;
          const xa=ax*zoom,xb=bx*zoom,xc=cx*zoom,xd=dy*zoom;
          // Sample the LIVE source element's screen-space center rather
          // than assuming the playmat canvas starts at viewport (0,0).
          // This removes camera-zoom, CSS-scale and inset-pane offset.
          const bounds=el.getBoundingClientRect();
          const originX=bounds.left+bounds.width/2;
          const originY=bounds.top+bounds.height/2;
          preview.style.transform=`matrix(${xa},${xb},${xc},${xd},${originX-18*(xa+xc)},${originY-18*(xb+xd)})`;
        }
      }
      // A single coin hover remains active across its complete silhouette.
      // Do not let unrelated stack badge proximity kill its zoom preview.
      if(hoveredCoin&&!hoveredCoin.el.isConnected)clearCoinHover();
      staticDice3D.current?.sync(cameraChanged);
      syncAttachedControls();
      for(const [id,bubble] of rollBubbles.current){
        const piece=visuals.current.get(id);
        if(!piece||piece.destroyed){
          bubble.node.style.display='none';
          continue;
        }
        const pos=piece.toGlobal(new Point(0,0));
        const rect=tableCanvasRect(app.canvas);
        const x=pos.x*rect.width/app.screen.width;
        const y=pos.y*rect.height/app.screen.height;
        bubble.node.style.left=x+'px';
        bubble.node.style.top=(y-27*Math.max(.6,Math.min(1.5,Math.hypot(
          piece.toGlobal(new Point(1,0)).x-pos.x,
          piece.toGlobal(new Point(1,0)).y-pos.y))))+'px';
        bubble.node.style.display='block';
      }
    };
    session.current?.app.ticker.add(syncCardArtwork,undefined,10);
    const liveDrag=drag.current;
    const inheritedDrag=new Map((liveDrag?.moved?tabletopDragPositions(state.objects,liveDrag.members.map(m=>({id:m.id,x:m.x+liveDrag.x-liveDrag.startX,y:m.y+liveDrag.y-liveDrag.startY}))):[]).map(m=>[m.id,m]));
    for(const obj of renderable){
      const assumedOwner=obj.matSeat??
        (obj.owner===actorId||obj.owner==='local'?seat:
          state.players.find(p=>p.id===obj.owner)?.seat)??
        (state.kind==='tcg'?tcgSnapPoint(obj.x,obj.y,state.centerMerges,true)?.seat:undefined);
      if(seatGroups&&!seatGroups.has(assumedOwner??-1))continue;
      const sourceActor=obj.throwActor??state.players.find(p=>p.seat===(obj.matSeat??assumedOwner))?.id;
      const sharedAppearance=sourceActor?state.appearances?.[sourceActor]:undefined;
      const objectCoin:CoinAppearance=sharedAppearance?.coin?
        {...coinAppearance,...sharedAppearance.coin,
          finish:sharedAppearance.coin.finish as CoinAppearance['finish']}:
        coinAppearance;
      const objectDice=sourceActor&&sourceActor!==actorId&&sourceActor!=='local'?
        normalizeDiceAppearance(sharedAppearance?.dice):diceAppearance;
      const count=stacks.get(stackKey(obj))?.length??1;
      const stackSelected=count>1&&(stacks.get(stackKey(obj))??[])
        .every(card=>selectedSet.current.has(card.id));
      const faceDownInPlay00=false; // Play 00 contains ordinary TABLE cards, never private hand cards.
      const piece=createPiece(faceDownInPlay00
        ?{...obj,faceUp:false}:obj,
        obj.id===selected||selectedSet.current.has(obj.id),objectCoin,stackSelected);
      visuals.current.set(obj.id,piece);
      if(obj.kind==='deck-box'||((obj.kind==='deck'||obj.kind==='card')&&(obj.zone==='DECK'||count>1)))physicalPileColliders.add(piece);
      if(drag.current?.id===obj.id){
        drag.current.visual=piece;
        if(drag.current.whole)markHeldStack(piece,drag.current.members.length);
      }
      // An owned piece faces its owner's seat; the remaining pieces face the local viewer.
      const ownerSeat=assumedOwner;
      piece.rotation=playerSeatRotation(ownerSeat??seat)+obj.rotation*Math.PI/180;
      piece.scale.set(obj.scale??1);
      (seatGroups?.get(ownerSeat??-1)??board).addChild(piece);
      paintLayers.objects.attach(piece);
      if(count>1&&['card','deck'].includes(obj.kind)&&
         (obj.zone==='DECK'?deckTop.get(pileKey(obj))?.id===obj.id:topRenderedId.get(stackKey(obj))===obj.id)){
        const group=stacks.get(stackKey(obj))??[];
        const button=createEyeStyleCounter(count,playmat.sideBoxStyle??'walnut',true,stackSelected);
        // The same permanent reference-pixel diameter as table buttons.
        // Only position follows the camera; badge size never does.
        button.style.setProperty('width',TABLE_MEDALLION_DIAMETER+'px','important');
        button.style.setProperty('height',TABLE_MEDALLION_DIAMETER+'px','important');
        const idle=tableControlPrefs.controlMode==='card'?1-tableControlPrefs.controlTransparency/100:mergeOpacity;
        button.style.opacity=String(idle);
        button.addEventListener('pointerenter',()=>{button.style.opacity='1';});
        button.addEventListener('pointerleave',()=>{button.style.opacity=String(idle);});
        button.addEventListener('pointerenter',()=>clearCoinHover());
        button.addEventListener('pointermove',()=>clearCoinHover());
        button.addEventListener('pointerdown',e=>{
          e.stopPropagation();
          clearCoinHover();
          restartSelectionIdle.current();
        });
        button.addEventListener('click',e=>{
          e.stopPropagation();
          const ids=group.map(card=>card.id);
          const full=ids.every(id=>selectedSet.current.has(id));
          const rest=[...selectedSet.current].filter(id=>!ids.includes(id));
          updateSelection(full?rest:[...rest,...ids]);
          callbacks.current.onSelect(full?(rest.at(-1)??null):obj.id);
        });
        mount.current?.appendChild(button);
        stackBadges.push({piece,button,size:count,offset:new Point(29,41)});
      }
      if((obj.counters??0)>0){
        const button=createEyeStyleCounter(obj.counters!,playmat.sideBoxStyle??'walnut',false);
        // The same permanent reference-pixel diameter as table buttons.
        // Only position follows the camera; badge size never does.
        button.style.setProperty('width',TABLE_MEDALLION_DIAMETER+'px','important');
        button.style.setProperty('height',TABLE_MEDALLION_DIAMETER+'px','important');
        const idle=tableControlPrefs.controlMode==='card'?1-tableControlPrefs.controlTransparency/100:mergeOpacity;
        button.style.opacity=String(idle);
        button.addEventListener('pointerenter',()=>{button.style.opacity='1';});
        button.addEventListener('pointerleave',()=>{button.style.opacity=String(idle);});
        mount.current?.appendChild(button);
        stackBadges.push({piece,button,size:obj.counters!,offset:new Point(27,-37)});
      }
      if(obj.tokenCoin){
        const visual=showCoinAboveArtwork(piece,obj.coinText??obj.value??1,
          obj.tokenSign??1,false,obj.color,obj.coinText!==undefined,1,objectCoin);
        piece.on('pointerover',()=>setCoinHover(piece,visual));
        piece.on('pointerout',()=>clearCoinHover(piece));
        piece.on('pointerupoutside',()=>clearCoinHover(piece));
        piece.on('pointercancel',()=>clearCoinHover(piece));
      }
      if(obj.throwDice){
        const placed=obj.description==='Placed die';
        const heads=(obj.throwRolls??[]).filter(n=>n===1).length;
        const display=obj.sides===2?((obj.throwQuantity??1)===1?(heads?'H':'T'):
          heads+'H/'+((obj.throwQuantity??1)-heads)+'T'):String(obj.throwTotal??obj.value??1);
        const signature=(obj.throwRolls??[]).join(',')+'|'+obj.throwTotal+'|'+obj.throwExpiresAt;
        const previousRoll=dieShownAt.current.get(obj.id);
        if(!placed&&(!previousRoll||previousRoll.fingerprint!==signature)){
          dieShownAt.current.set(obj.id,{fingerprint:signature,at:Date.now()});
          queueMicrotask(()=>showRollBubble.current(obj.id));
        }
        // A throw's lifetime belongs to the saved GAME, not the freshly
        // reconstructed Pixi/Three visual. Never restart fading on reload.
        const shownAt=obj.throwExpiresAt!==undefined
          ?obj.throwExpiresAt-THROWN_DIE_LIFETIME_MS
          :dieShownAt.current.get(obj.id)?.at??Date.now();
        staticEntries.push({id:obj.id,piece,sides:obj.sides??6,
          shownAt,fadeAfterMs:Math.max(0,diceFadeMs-850),
          themeId:resolveDiceTheme(objectDice,obj.sides??6),quaternion:obj.throwQuaternion,
          altitude:obj.throwAltitude,
          restingSurface:placed?supportBase(obj):undefined,
          flight:obj.throwFlight,flightStarted:observed.starts.get(obj.id),
          flightParent:seatGroups?.get(obj.throwSeat??assumedOwner??-1)??board,
          quantity:obj.throwQuantity,result:display});
      }
      // No interpolation on state commits. The authoritative position is
      // the displayed position on the same frame, including deck-zone snaps.
      const moving=drag.current;
      const member=inheritedDrag.get(obj.id);
      if(moving?.moved&&moving.id===obj.id)piece.position.set(moving.x,moving.y);
      else if(moving?.moved&&member)piece.position.set(member.x,member.y);
      else piece.position.set(obj.x,obj.y);
      // Honor the individual card's exact artwork: a flipped card uses
      // its own back, not the artwork of the card beneath it or the
      // current game's generic placeholder.
      const frame=obj.frameUrls?.length
        ?obj.frameUrls[nearestFrameIndex(seat,obj.rotation,obj.frameUrls.length)]
        :undefined;
      // Owners always see their own hands, including hands saved before
      // the face-up-on-draw correction. Opponents receive redacted faces
      // through projectForActor and cannot recover private front art.
      // Render native full-resolution art, including saved/imported card
      // records which still contain old thumbnail-sized provider URLs.
      const play00Concealed=faceDownInPlay00;
      const originalUrl=!play00Concealed&&obj.faceUp ? (frame||obj.faceUrl||'') : (obj.backUrl||'');
      const url=bestCardImage(originalUrl);
      if(url&&(obj.kind==='card'||obj.kind==='deck')&&imagesRoot&&
         !(obj.zone==='DECK'&&deckTop.get(pileKey(obj))?.id!==obj.id)){
        // Reuse DOM card artwork across journal updates, particularly die
        // roll completion. Destroying/recreating every <img> made the ENTIRE
        // tabletop visibly flicker whenever a die stopped tumbling.
        visibleArtworkIds.add(obj.id);
        const cached=artworkCache.current.get(obj.id);
        let img:HTMLImageElement;
        if(cached){
          img=cached.img;
          if(cached.url!==url){
            cached.url=url;
            img.style.display='none';
            loadProgressiveCardArt(img,originalUrl,url);
          }
          if(!img.isConnected)imagesRoot.appendChild(img);
        }else{
          // Preloading warms the browser's shared network/image cache.
          // Never recycle a detached preloader DOM node as a game card:
          // it may carry a completed or cancelled load from a prior zone.
          // Each visible card owns its own load lifecycle and stable ID.
          img=document.createElement('img');
          img.draggable=false;img.decoding='async';img.loading='eager';
          img.style.cssText='position:absolute;left:0;top:0;width:62px;height:88px;'+
            'display:none;pointer-events:none;user-select:none;object-fit:contain;image-rendering:auto;'+
            'transform-origin:0 0;border-radius:6px;will-change:transform;z-index:85;box-shadow:0 1px 1px #05080666';
          img.onload=()=>{if(img.isConnected)img.style.display='block';};
          img.onerror=()=>{
            // Some sources do not offer a full-resolution format for every
            // card printing. Restore its original proven URL instead of
            // silently hiding that card.
            const original=img.dataset.originalUrl||'';
            if(img.dataset.fallbackAttempted!=='1'&&original&&img.src!==original){
              img.dataset.fallbackAttempted='1';
              img.src=original;
              return;
            }
            img.style.display='none';
          };
          imagesRoot.appendChild(img);
          artworkCache.current.set(obj.id,{img,url});
          loadProgressiveCardArt(img,originalUrl,url);
        }
        img.alt=play00Concealed?'Face-down Play 00 card':obj.faceUp?obj.name:obj.name+' card back';
        img.dataset.gameCardId=obj.id;
        if(img.style.maskImage)img.style.maskImage='';
        // A fully decoded cached image is immediately eligible to paint.
        if(img.complete&&img.naturalWidth>0)img.style.display='block';
        // Cached DOM artwork must follow the same stack paint order as
        // Pixi hit-testing, including after a card is played from hand.
        imagesRoot.appendChild(img);
        artLayers.push({piece,img});
      }else if(url){
        Assets.load(url).then(texture=>{
          if(piece.destroyed||!session.current)return;
          const sprite=new Sprite(texture);sprite.anchor.set(.5);
          const scale=Math.min(74/texture.width,105/texture.height);
          sprite.scale.set(scale);
          piece.addChild(sprite);
        }).catch(()=>{/* Keep vector fallback for unavailable artwork. */});
      }
      if(!readonly){
        if(obj.kind==='die'||obj.throwDice){
          piece.on('pointerover',()=>{if(tablePrefsRef.current.hoverZoom)staticDice3D.current?.setEmphasis(obj.id,true);});
          piece.on('pointerout',()=>staticDice3D.current?.setEmphasis(obj.id,false));
          piece.on('pointerupoutside',()=>staticDice3D.current?.setEmphasis(obj.id,false));
          piece.on('pointercancel',()=>staticDice3D.current?.setEmphasis(obj.id,false));
        }
        piece.eventMode='static';piece.cursor=obj.throwDice?'pointer':obj.locked?'pointer':'grab';
        const pieceId=obj.id;
        const beginPiecePress=(e:PiecePress)=>{
          if(e.button!==0||heldPointer.current!==null)return;
          const state=currentState.current;
          const obj=state.objects.find(o=>o.id===pieceId);if(!obj)return;
          e.stopPropagation();
          cancelActiveDrag.current();
          if(obj.throwDice){
            if(obj.locked||obj.owner&&obj.owner!==actorId)return;
            const old=rerollPointer.current;
            if(old)window.clearTimeout(old.timer);
            const held={
              pointerId:e.pointerId,id:obj.id,x:e.clientX,y:e.clientY,
              lastX:e.clientX,lastY:e.clientY,at:performance.now(),
              held:false,timer:0,piece,oldX:piece.x,oldY:piece.y,
              history:[{x:e.clientX,y:e.clientY,t:pointerSampleTime(e)}]
            };
            held.timer=window.setTimeout(()=>{
              if(rerollPointer.current!==held)return;
              held.held=true;
              piece.cursor='grabbing';
              // Physics starts only on release. Until then the actual
              // tabletop die follows the mouse under the 3D renderer.
            },diceHoldMs);
            rerollPointer.current=held;
            controlPointer.current=e.pointerId;
            return; // Never enter generic card dragging or selection logic.
          }
          const local=piece.toLocal(e.global);
          const coinCenter=!!obj.tokenCoin&&
            Math.hypot(local.x,local.y)<=Math.max(5,10.3*coinAppearance.size*1.08);
          // Center click is handled ON RELEASE. A stationary HOLD still
          // enters the exact same multiselection flow used by cards.
          const coinAnchor=coinCenter?piece.toGlobal(new Point(0,0)):null;
          if(state.kind==='tcg'&&obj.owner&&obj.owner!==actorId&&
             !(obj.owner==='local'&&!state.players.length)){
            if(obj.kind!=='card'&&obj.kind!=='deck')return;
            // Opponent inspection is a read-only gesture. No drag, selection,
            // radial action or card mutation may be initiated by this press.
            opponentPeekCleanup.current();
            const id=e.pointerId,x=e.clientX,y=e.clientY;
            let done=false,timer=0;
            const stop=()=>{if(done)return;done=true;window.clearTimeout(timer);
              window.removeEventListener('pointermove',move,true);
              window.removeEventListener('pointerup',end,true);
              window.removeEventListener('pointercancel',end,true);
              window.removeEventListener('blur',stop);
              if(controlPointer.current===id)controlPointer.current=null;
              opponentPeekCleanup.current=()=>{};
            };
            const move=(event:PointerEvent)=>{if(event.pointerId===id&&Math.hypot(event.clientX-x,event.clientY-y)>8)stop();};
            const end=(event:PointerEvent)=>{if(event.pointerId===id)stop();};
            controlPointer.current=id;
            timer=window.setTimeout(()=>{if(!done)openPeek(obj.id,true);},selectionOptions.current.cardViewHoldMs);
            window.addEventListener('pointermove',move,true);
            window.addEventListener('pointerup',end,true);
            window.addEventListener('pointercancel',end,true);
            window.addEventListener('blur',stop);
            opponentPeekCleanup.current=stop;return;
          }
          const physicalStack=cardStackMembers(state,obj.id).filter(card=>
            !card.owner||card.owner===actorId||
            (card.owner==='local'&&!state.players.length));
          const stackIds=physicalStack.length?physicalStack.map(card=>card.id):[obj.id];
          const wasSelected=selectedSet.current.has(obj.id);
          const multi=selectedSet.current.size>0&&wasSelected;
          const group=multi
            ?state.objects.filter(card=>selectedSet.current.has(card.id))
            :[obj];
          const active:ActiveDrag={
            id:obj.id,pointerId:e.pointerId,visual:piece,
            card:obj.kind!=='board'&&obj.kind!=='deck-box',
            x:obj.x,y:obj.y,startX:obj.x,startY:obj.y,
            startClientX:e.clientX,startClientY:e.clientY,moved:false,
            whole:false,held:false,wheel:false,
            locked:group.some(card=>!!card.locked),selection:multi,
            stackIds,coinCenter,coinAnchor,
            members:group.map(card=>({id:card.id,x:card.x,y:card.y})),timer:null,
            history:[{x:e.clientX,y:e.clientY,t:pointerSampleTime(e)}]
          };
          active.nativeHeight=getNativeAssetHeight(piece);
          drag.current=active;
          if(obj.kind==='card'&&handHoldViewRef.current&&!active.locked)claimCardPointer(e.pointerId);
          if(mount.current)mount.current.dataset.draggingCardId=obj.id;
          setGestureMenu(null);
          // A still press inspects the card outside Hand Hold View.
          // Movement before the timer drags the existing selected group
          // through a 13px resistance zone, without spawning a wheel.
          active.timer=window.setTimeout(()=>{
            if(drag.current!==active||active.moved)return;
            active.timer=null;active.held=true;
            if(obj.kind==='card'||obj.kind==='deck')callbacks.current.onSelect(obj.id);
            if((tablePrefsRef.current.controlMode==='card'||!selectionOptions.current.holdSelectStacks)&&
                (obj.kind==='card'||obj.kind==='deck')){
              active.wheel=true;
              openPeek(obj.id);
            }else if(wasSelected&&wheelMode==='hold'){
              active.wheel=true;
              showRadialWheel.current(obj.id,active.startClientX,
                active.startClientY,active.pointerId);
            }else{
              const ids=radialMembership(selectedSet.current,obj.id,stackIds,false);
              updateSelection(ids);
              active.selection=true;
              active.members=state.objects.filter(card=>ids.includes(card.id))
                .map(card=>({id:card.id,x:card.x,y:card.y}));
              active.locked=active.members.some(member=>
                !!state.objects.find(card=>card.id===member.id)?.locked);
            }
          },selectionOptions.current.holdSelectStacks?GESTURE_HOLD_MS:selectionOptions.current.cardViewHoldMs);
          restartSelectionIdle.current();
          // Selecting a new card replaces the render graph. Delay that work
          // until the hold/release instead of rebuilding during pickup.
          if(obj.kind!=='card'&&obj.kind!=='deck')callbacks.current.onSelect(obj.id);
        };
        piece.on('pointerdown',beginPiecePress);
        if(obj.throwDice||obj.tokenCoin)physicalPressHandlers.current.set(piece,beginPiecePress);
        if(obj.kind==='card'||obj.kind==='deck')cardPressHandlers.current.set(pieceId,beginPiecePress);
        piece.on('rightdown',e=>{
          e.stopPropagation();
          const current=currentState.current;const item=current.objects.find(o=>o.id===pieceId);
          if(!item||current.kind==='tcg'&&item.owner&&item.owner!==actorId&&!(item.owner==='local'&&!current.players.length))return;
          cancelActiveDrag.current();
          callbacks.current.onSelect(obj.id);
          if(!selectedSet.current.has(obj.id)){
            const members=cardStackMembers(currentState.current,obj.id);
            updateSelection(radialMembership(selectedSet.current,obj.id,
              members.length?members.map(m=>m.id):[obj.id],false));
          }
          showRadialWheel.current(obj.id,e.clientX,e.clientY,null);
        });
      }
    }
    if(state.kind==='tcg'&&!readonly){
      // The DECK and RESERVE pockets each get the identical 32-unit
      // wooden draw control. Both inherit the same playmat transform and
      // share the exact same fixed-control sizing policy as Eye/Castle/Gear.
      for(const column of [2,0] as const){
        const cell=tcgMatCells(seat).find(c=>c.row===1&&c.column===column)!;
        const center=tcgMatLocal(cell.x,cell.y,seat);
        // Mirror the corner position: DECK upper-right; RESERVE upper-left.
        const pile=state.objects.filter(o=>['card','deck'].includes(o.kind)&&o.matSeat===seat&&(column===2?o.zone==='DECK':o.zone==='TABLE'&&tcgDropZone(o.x,o.y,seat)?.row===1&&tcgDropZone(o.x,o.y,seat)?.column===0)).sort((a,b)=>a.order-b.order);
        const anchors=pile.filter((o,i)=>!pile.slice(0,i).some(p=>Math.hypot(p.x-o.x,p.y-o.y)<=2));
        for(const anchor of anchors.length?anchors:[undefined]){
        const local=anchor?tcgMatLocal(anchor.x,anchor.y,seat):center;
        const point=tableControlPrefs.controlMode==='card'?(anchor?{x:anchor.x,y:anchor.y}:tcgMatWorld(center.x,center.y,seat)):tcgMatWorld(local.x+(column===2?1:-1)*TCG_MAT.cardWidth/2,local.y-TCG_MAT.cardHeight/2,seat);
        const draw=new Container();
        draw.position.set(point.x,point.y);
        draw.rotation=cell.angle;
        draw.label='table-scale-control';
        drawControlRefs.current.push(draw);
        // Keep the native transform as an anchor only. HTML card artwork
        // paints over the canvas, so the clickable draw medallion must be
        // in the same DOM layer as stack controls, above all pile artwork.
        draw.eventMode='none';
        (seatGroups?.get(seat)??board).addChild(draw);
        const button=document.createElement('button');
        button.type='button';button.className='seneternal-stack-count seneternal-deck-draw';
        button.setAttribute('aria-label',column===0?'Draw from reserve':'Draw from deck');
        button.title=button.getAttribute('aria-label')!;
        button.dataset.drawPile=column===0?'reserve':'deck';
        button.style.setProperty('--draw-idle',String(Math.max(.25,tableControlPrefs.controlMode==='card'?1-tableControlPrefs.controlTransparency/100:mergeOpacity)));
        // Use the identical engraved-medallion generator, sampled Eye
        // brass casing, wood inlay and hover emission as the gear.
        const normal=engravedMedallions.imageUrl('draw',false,false);
        const hovered=engravedMedallions.imageUrl('draw',false,true);
        const image=document.createElement('img');image.alt='';image.draggable=false;image.src=normal;
        const brighten=()=>{image.src=hovered;};
        const dim=()=>{image.src=normal;};
        button.addEventListener('pointerenter',brighten);button.addEventListener('pointerleave',dim);
        button.addEventListener('focus',brighten);button.addEventListener('blur',dim);
        button.appendChild(image);
        button.addEventListener('pointerdown',e=>{e.stopPropagation();controlPointer.current=e.pointerId;});
        button.addEventListener('click',e=>{
          e.stopPropagation();
          if(heldPointer.current!==null||drag.current||handGesture.current)return;
          if(column===0)callbacks.current.onDrawReserve(anchor?.id);
          else callbacks.current.onDrawMat(anchor?.id);
        });
        mount.current?.appendChild(button);drawButtons.push({piece:draw,button});
        }
      }
    }
    // Animate the shuffling pile, not the whole table. The animation is
    // local-only and does not reorder server-authoritative game objects.
    if(/shuffle/i.test(state.message??'')&&lastShuffleAnimated.current!==state.roomId+':'+state.seq){
      lastShuffleAnimated.current=state.roomId+':'+state.seq;
      // Only animate the shuffling player's selected pile. Never animate
      // every player's deck just because the shared state says "shuffle".
      const shuffleSeat=Number(/(?:seat|Seat) (\d+)/.exec(state.message??'')?.[1]);
      const targets=renderable.filter(o=>
        ['card','deck'].includes(o.kind)&&
        (state.lastShuffleIds?.length?state.lastShuffleIds.includes(o.id):Number.isFinite(shuffleSeat)
          ?o.matSeat===shuffleSeat-1
          :selectedSet.current.has(o.id)));
      const animated=new Set<string>();
      for(const obj of targets){
        const piece=visuals.current.get(obj.id);if(!piece||!piece.parent)continue;
        const pile=String(obj.matSeat)+':'+obj.zone+':'+Math.round(obj.x/2)+':'+Math.round(obj.y/2);
        if(animated.has(pile))continue;animated.add(pile);
        // Native Pixi animation, anchored in the same coordinate system as
        // the real pile. Never use/reveal a private card face in the effect.
        const riffle=new Container();riffle.position.copyFrom(piece.position);riffle.rotation=piece.rotation;riffle.scale.copyFrom(piece.scale);riffle.eventMode='none';
        piece.parent.addChild(riffle);paintLayers.objects.attach(riffle);
        const fan=Array.from({length:6},(_,i)=>{
          const card=new Container();card.eventMode='none';
          const back=new Graphics().roundRect(-30,-43,60,86,4).fill(0x1b2624).stroke({color:0x9d8150,width:1.5})
            .roundRect(-26,-39,52,78,3).stroke({color:0xc7aa73,width:.65})
            .poly([0,-30,19,0,0,30,-19,0]).stroke({color:0x8f7954,width:1});card.addChild(back);
          if(obj.backUrl)void Assets.load<Texture>(obj.backUrl).then(tex=>{if(card.destroyed)return;const art=new Sprite(tex);art.anchor.set(.5);art.width=60;art.height=86;art.eventMode='none';card.addChild(art);}).catch(()=>{});
          riffle.addChild(card);return card;
        });
        const started=performance.now(),duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?160:720;
        const animate=(now:number)=>{
          if(riffle.destroyed)return;const t=Math.min(1,(now-started)/duration);
          for(let i=0;i<fan.length;i++){const c=fan[i],side=i%2?1:-1,rank=Math.floor(i/2),phase=Math.max(0,Math.min(1,(t-rank*.055)/.89)),open=Math.sin(Math.PI*phase);
            c.position.set(side*(23+rank*5)*open*Math.cos(phase*Math.PI),-Math.sin(phase*Math.PI)*(12+rank*2));
            c.rotation=side*.30*open*Math.cos(phase*Math.PI);c.alpha=Math.min(1,t*12,(1-t)*10);c.scale.set(1+.035*open);
          }
          if(t<1)animations.current.push(requestAnimationFrame(animate));else riffle.destroy({children:true});
        };animations.current.push(requestAnimationFrame(animate));
      }
    }
    // Hide truly removed cards, but keep every unchanged decoded image.
    for(const [id,cached] of artworkCache.current){
      if(!visibleArtworkIds.has(id)){
        cached.img.onload=null;cached.img.onerror=null;cached.img.remove();
        artworkCache.current.delete(id);
      }
    }
    // Rendering on state change intentionally reconstructs a small scene. Large games will use
    // keyed incremental sprites and texture budgets without changing the core state protocol.
    oldLocations.current=new Map(state.objects.map(o=>[o.id,{x:o.x,y:o.y}]));
    recentLocalDrops.current.clear();
    // Layers are appended last, after unlayered felt and table geometry.
    // Castle opponents' playmat backings render BELOW every other layer.
    // Objects, controls, dice, book and our own mat remain above them.
    board.addChild(...TABLE_PAINT_ORDER.map(name=>paintLayers[name]));
    // The canonical scene is only the source of object-local art and the
    // authoritative transform graph. The native renderer builds each asset
    // separately; the original screen-sized canvas is never a 3D texture.
    if(solidHost)setNativeAssetSource(solidHost,{app,expectedMats:state.kind==='tcg'?(seatGroups?.size??12):0,battleFelt:eyeView.kind==='versus'?sourceOf(tableMaterialTexture(tableMaterials.table.includes('felt')?tableMaterials.table:'emerald-felt',textureQuality)):null,assets:()=>{
      if(board.destroyed||seatGroups&&eyeView.kind!=='versus')return [];
      const items:NativeAsset[]=[];
      const byObjectId=new Map(currentState.current.objects.map(o=>[o.id,o] as const));
      const objectByPiece=new Map([...visuals.current].map(([id,piece])=>[piece,byObjectId.get(id)] as const));
      const dice=new Set(staticDiceEntries.current.map(e=>e.piece));
      const images=new Map(artLayers.map(a=>[a.piece,a.img] as const));
      const seen=new Set<Container>();let order=0;
      const textureSignature=(n:Container):string=>{
        const item=n as Container&{texture?:{uid:number};text?:string};
        return [item.texture?.uid??'',item.text??'',n.visible,n.renderable,n.children.map(textureSignature).join(',')].join(':');
      };
      const appearanceKey=JSON.stringify([playmat,labelScale,state.centerMerges,handPlayMode,state.appearances]);
      const add=(node:Container,key:string,kind:NativeKind,depth:number,base:number,footprint?:Rectangle,clip?:Container,revision?:string,layers?:number)=>{
        if(seen.has(node)||dice.has(node)||node.destroyed||node.label==='canonical-invisible-hit')return;
        const priority=kind==='mat'?(node.label==='canonical-playmat:'+seat?0:4):kind==='card'?1:kind==='drawer'||kind==='pull'||kind==='book'||kind==='deckbox'?2:kind==='label'?6:3;
        const cacheKey=kind==='mat'?getProceduralMatKey(node):undefined;
        seen.add(node);items.push({key,kind,node,depth,base,layers,order:order++,priority,cacheKey,footprint,clip,art:images.get(node),revision:cacheKey??(revision!==undefined&&kind==='card'?revision:[revision??String(node.uid),textureSignature(node)].join('|'))});
      };
      const classify=(node:Container,key:string,clip?:Container)=>{
        const obj=objectByPiece.get(node);
        if(obj){
          if(obj.throwDice||dice.has(node))return;
          if(obj.kind==='card'||obj.kind==='deck'){
            const key=obj.zone==='DECK'?pileKey(obj):stackKey(obj);
            const count=obj.zone==='DECK'?deckCounts.get(key)??1:stacks.get(key)?.length??1;
            const top=obj.zone==='DECK'?deckTop.get(key)?.id===obj.id:topRenderedId.get(key)===obj.id;
            const underlay=obj.zone==='DECK'?deckUnderlay.has(key):stackUnderlayId.has(key);
            const {depth,base,layers}=nativeCardDepth(count,top,underlay);
            const members=stacks.get(stackKey(obj))??[];
            const stackSelected=members.length>1&&members.every(card=>selectedSet.current.has(card.id));
            add(node,'object:'+obj.id,'card',depth,supportBase(obj)+base-CARD_SURFACE,new Rectangle(-31,-44,62,88),clip,JSON.stringify([obj.kind,obj.faceUp,obj.color,obj.name,obj.locked,obj.id===selected,selectedSet.current.has(obj.id),stackSelected]),layers);
          }else if(obj.tokenCoin){const r=solidRadius(node);add(node,'object:'+obj.id,'coin',2.8,supportBase(obj),new Rectangle(-r,-r,2*r,2*r),clip);}
          else if(obj.kind==='deck-box')add(node,'object:'+obj.id,'deckbox',24,3,new Rectangle(-34,-47,68,95),clip);
          else add(node,'object:'+obj.id,'piece',obj.kind==='board'?3:8,obj.carrierId?supportBase(obj):3,undefined,clip);
          return;
        }
        if(node.label==='seneternal-physical-book'||node.label==='seneternal-drawer-deckbox'){
          const box=node.label==='seneternal-drawer-deckbox',bounds=bookSolidBounds.get(node);
          add(node,key,box?'deckbox':'book',box?19:8,clip?2.2:3.3,bounds,clip);return;
        }
        if(node.label===DRAWER_COIN_LABEL){const r=solidRadius(node);add(node,key,'coin',2.5,2.4,new Rectangle(-r,-r,r*2,r*2),clip);for(const child of node.children)if(child.label==='native-drawer-caption')add(child,key+':caption','effect',0,.4,undefined,clip);return;}
        if(node.label==='canonical-drawer-body'){
          const scale=Math.max(.001,Math.abs(node.scale.x));
          // Original painted timber and felt must sit above the tabletop,
          // not inside its opaque wooden mesh. Preserve the original art.
          const b=drawerFaceFootprint(node.getLocalBounds().rectangle,node.scale.x,node.scale.y);
          add(node,key,'drawer',1.1/scale,.2/scale,new Rectangle(b.x,b.y,b.width,b.height),clip);return;
        }
        if(node.label==='seneternal-drawer-pull'){add(node,key,'pull',2.4,.35,undefined,clip);return;}
        add(node,key,'control',node.label==='table-scale-control'?(seatGroups?1:0):1.8,3.1,undefined,clip);
      };
      for(const name of TABLE_PAINT_ORDER){
        let index=0;
        for(const node of paintLayers[name].renderLayerChildren){
          const key=name+':'+index++;if(seen.has(node)||dice.has(node)||node.destroyed)continue;
          if(node.label?.startsWith('canonical-playmat:')){add(node,node.label,'mat',3,.08,undefined,undefined,appearanceKey);continue;}
          if(node.label==='seneternal-right-drawer'||node.label==='seneternal-left-drawer'){
            const clip=node.mask instanceof Container?node.mask:undefined;
            node.children.forEach((child,i)=>classify(child,key+':'+i,clip));continue;
          }
          if(name==='labels'){add(node,key,'label',7,0,new Rectangle(-78,-25,156,50));continue;}
          if(node===snapOverlay){if(node.visible&&node.getLocalBounds().width>0)add(node,'placement-preview','effect',0,3.15,undefined,undefined,node.label);continue;}
          classify(node,key);
        }
      }
      return items;
    }});
    // The rebuilt Pixi controls must be normalized BEFORE the first
    // visible render, not after the next wheel/zoom event.
    syncFixedControls.current();
    app.renderer.render(app.stage);
    if(solidHost)solidHost.dispatchEvent(new Event('seneternal-table-geometry-ready'));
    const baseDiceEntries=staticEntries.slice();
    const liveEntries=new Map<string,StaticDiePlacement>();
    const liveAnchors=new Map<string,Container>();
    const appliedDrag=new Map<string,{packet:RemoteMotion;objects:readonly TableObject[];track:DragTrack;paintedFinal:boolean}>();
    const restoreDrag=(packet:RemoteMotion)=>{
      if(packet.kind!=='drag')return;
      const objects=currentState.current.objects;
      const track=appliedDrag.get(packet.actor)?.track;
      const restored=restoreRemoteDragPoints(objects,tabletopDragPositions(objects,packet.items),track);
      const local=drag.current;
      for(const item of restored){
        const visual=visuals.current.get(item.id);
        if(visual&&!visual.destroyed&&local?.id!==item.id&&!local?.members.some(m=>m.id===item.id))visual.position.set(item.x,item.y);
      }
      // Clear the interpolation lease before another packet or tick can
      // reapply an obsolete pose. Reconcile HTML artwork immediately;
      // slow GPU frames must not hold the previous peer motion onscreen.
      appliedDrag.delete(packet.actor);
      if(restored.length)syncCameraArtwork.current();
    };
    const applyMotion=()=>{
      let changed=false;const active=new Set<string>();const now=Date.now();
      for(const [actor,packet] of remoteMotion.current){
        if(now-packet.receivedAt>2000||packet.kind==='stop'||currentState.current.objects.some(o=>o.throwActor===actor&&o.throwMotionId===packet.id)){restoreDrag(packet);remoteMotion.current.delete(actor);appliedDrag.delete(actor);continue;}
        if(packet.kind==='drag'){
          const objects=currentState.current.objects,previous=appliedDrag.get(actor),at=performance.now();
          let entry=previous;
          if(!entry||entry.packet!==packet||entry.objects!==objects){
            const target=tabletopDragPositions(objects,packet.items);
            const same=entry?.packet===packet&&entry.track.to.length===target.length&&target.every((p,i)=>p.id===entry!.track.to[i].id&&p.x===entry!.track.to[i].x&&p.y===entry!.track.to[i].y);
            if(same)entry!.objects=objects;
            else{
              const continuing=previous?.packet.id===packet.id;
              const track=remoteDragTrack(target,continuing?previous?.track:undefined,at,continuing?packet.receivedAt-previous!.packet.receivedAt:0);
              entry={packet,objects,track,paintedFinal:false};appliedDrag.set(actor,entry);
            }
          }
          if(!entry||entry.paintedFinal)continue;
          for(const item of sampleRemoteDrag(entry.track,at)){const visual=visuals.current.get(item.id);if(visual&&!visual.destroyed)visual.position.set(item.x,item.y);}
          entry.paintedFinal=at>=entry.track.start+entry.track.duration;
          continue;
        }
        const parent=seatGroups?.get(packet.seat)??(!seatGroups?board:null);
        if(!parent)continue;
        packet.dice.forEach(({sides,frame},i)=>{
          const id='live-'+actor+'-'+packet.id+'-'+i;active.add(id);
          let entry=liveEntries.get(id);
          if(!entry){
            const anchor=new Container();anchor.eventMode='none';parent.addChild(anchor);liveAnchors.set(id,anchor);
            entry={id,piece:anchor,sides,themeId:resolveDiceTheme(normalizeDiceAppearance(currentState.current.appearances?.[actor]?.dice),sides),live:true,livePose:{from:frame,to:frame,at:performance.now()}};
            liveEntries.set(id,entry);changed=true;
          }
          const pose=entry.livePose!;
          if(pose.to!==frame){pose.from=pose.to;pose.to=frame;pose.at=performance.now();}
        });
      }
      for(const [id,entry] of liveEntries)if(!active.has(id)){liveAnchors.get(id)?.destroy({children:true});liveAnchors.delete(id);liveEntries.delete(id);changed=true;}
      if(changed){staticDiceEntries.current=[...baseDiceEntries,...liveEntries.values()];staticDice3D.current?.setEntries(staticDiceEntries.current);}
    };
    const receiveMotion=(event:Event)=>{
      const data=(event as CustomEvent<{room:string;motions:RemoteMotion[]}>).detail;
      if(!data||data.room!==currentState.current.roomId)return;
      for(const packet of data.motions){
        if(packet.actor===actorId)continue;
        const prior=remoteMotion.current.get(packet.actor);
        if(prior?.id===packet.id&&prior.seq>=packet.seq)continue;
        if(prior?.kind==='drag'&&(packet.kind!=='drag'||prior.id!==packet.id))restoreDrag(prior);
        if(packet.kind==='dice'){
          if(currentState.current.objects.some(o=>o.throwActor===packet.actor&&o.throwMotionId===packet.id))continue;
          remoteSeen.current.set(packet.actor+'|'+packet.id,Date.now());
          for(const [key,at] of remoteSeen.current)if(Date.now()-at>30000)remoteSeen.current.delete(key);
        }
        remoteMotion.current.set(packet.actor,{...packet,receivedAt:Date.now()});
      }
      applyMotion();
    };
    const motionTick=()=>applyMotion();
    window.addEventListener(MOTION_EVENT,receiveMotion);app.ticker.add(motionTick,undefined,30);
    staticDiceEntries.current=baseDiceEntries;
    applyMotion();
    staticDice3D.current?.setEntries(staticDiceEntries.current);
    staticDice3D.current?.sync(true);
    syncCardArtwork();
    // Render the complete state (including vector fallback cards) before
    // making the canvas visible. No empty table followed by a card pop-in.
    if(!suspendedRef.current)app.render();app.canvas.style.visibility='visible';
    if(mount.current)mount.current.dataset.sceneReady=String(state.seq);
    // A slow renderer may take longer than the configured selection idle
    // interval. Only a newly painted membership restarts this clock;
    // unrelated scene updates must not keep a selection alive indefinitely.
    if(selectionPresentation.current.present(selectedSet.current))restartSelectionIdle.current();
    return ()=>{
      if(solidHost){toggleFloor(false);setScoreOrbSource(solidHost,null);setNativeAssetSource(solidHost,null);setTableFloorProvider(solidHost,null);setTableSolidProvider(solidHost,null);}
      syncCameraArtwork.current=()=>{};
      session.current?.app.ticker.remove(syncCardArtwork);
      app.ticker.remove(motionTick);window.removeEventListener(MOTION_EVENT,receiveMotion);
      // Do NOT reset the 3D scene during a normal Pixi rebuild.
      // New Pixi anchors arrive in the next effect and setEntries() updates
      // them by stable ID, without a visual resize/flicker or GPU reupload.
      staticDiceEntries.current=[];
      // Card images are intentionally retained across state changes.
      // They are released only when removed from the game or on unmount.
      clearCoinHover();
      for(const {el} of coinLayers)el.remove();
      for(const {button} of stackBadges)button.remove();
      for(const {button} of drawButtons)button.remove();
      for(const {button} of mergeButtons)button.remove();
      for(const {el} of shuffleFx)el.remove();
    };
  },[sceneKey,seat,playerName,actorId,selected,selectedIds,readonly,ready,mergeOpacity,mergeHoverMs,playmat,labelScale,tableMaterials,textureQuality,customFloorPattern,bookDesign,bookCoverRevision,bookDock,bookOffset,bookFreeScale,eyeView,relations,viewport,coinAppearance,diceAppearance,customCoinValue,customCoinText,coinSources,diceFadeMs,diceHoldMs,handPlayMode,handHoldView,showOpponentDrawers,showOpponentDrawerContents,wheelMode,tableControlPrefs.hoverZoom,tableControlPrefs.corner,tableControlPrefs.size,tableControlPrefs.lockSize,tableControlPrefs.controlMode,tableControlPrefs.controlTransparency]);
  useLayoutEffect(()=>{
    if(builtSceneKey.current!==sceneKey||!session.current)return;
    const active=drag.current;
    let artworkChanged=false;
    for(const o of state.objects){
      const piece=visuals.current.get(o.id);if(!piece||piece.destroyed||active?.id===o.id||active?.members.some(m=>m.id===o.id))continue;
      if(o.zone!=='TABLE'||o.throwDice||!Number.isInteger(o.matSeat)||o.carrierId)continue;
      const rotation=playerSeatRotation(o.matSeat??seat)+o.rotation*Math.PI/180;
      if(piece.x!==o.x||piece.y!==o.y||piece.rotation!==rotation){piece.position.set(o.x,o.y);piece.rotation=rotation;artworkChanged=true;}
    }
    // Make any authoritative snap visible immediately. Otherwise stable
    // HTML artwork can still show an old drag pose for a slow GPU tick.
    if(artworkChanged)syncCameraArtwork.current();
    // Remote score-position commands do not rebuild the scene. Update the
    // physical collider to the same view-specific position as its orb.
    const nodes=scoreColliderNodes.get(session.current.board);
    if(nodes)for(const [s,node] of nodes){
      const local=scoreDragPreview.current?.seat===s?scoreDragPreview.current:scoreLocalPosition(state.playerScores?.[s],scorePositionView(viewRef.current.kind));
      const world=tcgMatWorld(local.x,local.y,s);node.position.set(world.x,world.y);
    }
    oldLocations.current=new Map(state.objects.map(o=>[o.id,{x:o.x,y:o.y}]));
    previousHandState.current=state;
  },[state,sceneKey,seat]);

  useEffect(()=>{
    if(!ready||!session.current||!mount.current)return;
    let cancelled=false;
    const warmTimer=window.setTimeout(()=>{
      const rect=(session.current?tableCanvasRect(session.current.app.canvas):undefined);
      if(rect&&!mount.current?.closest('[data-startup-3d="true"]')&&!mount.current?.dataset.projectedCamera&&!dicePointer.current&&!rerollPointer.current&&!tokenDrag.current&&!drag.current)warmThrowRenderer(rect.width,rect.height);
    },0);
    import('../lib/Dice3DStatic').then(({createStaticDice3D})=>{
      if(cancelled||!session.current||!mount.current)return;
      try{
        const renderer=createStaticDice3D(
          mount.current,session.current.app.canvas,
          ()=>({
            width:session.current?.app.screen.width??0,
            height:session.current?.app.screen.height??0
          })
        );
        delete mount.current.dataset.nativeStartupError;
        staticDice3D.current=renderer;
        renderer.setEntries(staticDiceEntries.current);
        renderer.sync();
      }catch(error){
        if(mount.current)mount.current.dataset.nativeStartupError='true';
        setDice3DError('3D tabletop preview unavailable: '+String(error));
      }
    }).catch(error=>{if(!cancelled){if(mount.current)mount.current.dataset.nativeStartupError='true';setDice3DError('3D tabletop preview unavailable: '+String(error));}});
    return()=>{
      cancelled=true;window.clearTimeout(warmTimer);disposeIdleThrowRenderer();clearPreparedDiceFlights();clearPreparedCoinFlights();
      staticDice3D.current?.destroy();staticDice3D.current=null;
    };
  },[ready]);

  useEffect(()=>{
    if(!ready||state.kind!=='tcg')return;
    const queue=[...DICE_TYPES];let timer:number|undefined;
    const run=()=>{
      if(!queue.length)return;
      if((mount.current?.closest('[data-startup-3d="true"]')||mount.current?.dataset.projectedCamera)&&mount.current?.dataset.nativeScene!=='ready'&&!mount.current?.dataset.nativeStartupError||dicePointer.current||rerollPointer.current||tokenDrag.current||drag.current||dice3DActive.current||coinFlights.current.size){timer=window.setTimeout(run,150);return;}
      const rect=(session.current?tableCanvasRect(session.current.app.canvas):undefined);
      if(rect){const sides=queue.shift()!;try{warmThrowRenderer(rect.width,rect.height);prepareDiceFlight(sides,resolveDiceTheme(diceAppearance,sides));}catch{/* Existing fallback remains. */}}
      if(queue.length)timer=window.setTimeout(run,30);
    };
    timer=window.setTimeout(run,30);
    return()=>{if(timer!==undefined)window.clearTimeout(timer);};
  },[ready,state.kind,diceAppearance]);

  useEffect(()=>{
    const end=(e:PointerEvent,commit:boolean)=>{
      const d=dicePointer.current;
      if(!d||d.pointerId!==e.pointerId)return;
      const gesture=measureDieRelease(d.history,{x:e.clientX,y:e.clientY},pointerSampleTime(e));
      if(commit&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>3)move(e,false);
      dicePointer.current=null;
      if(d.timer!==undefined)window.clearTimeout(d.timer);
      const actual=d.ghost&&!d.ghost.destroyed?d.ghost.toGlobal(new Point(0,0)):null;
      const clearHeld=()=>{
        if(d.ghost&&!d.ghost.destroyed)d.ghost.destroy({children:true});
        staticDice3D.current?.setEntries(staticDiceEntries.current);
        staticDice3D.current?.setEmphasis('source-'+d.sides,false);
      };
      if(controlPointer.current===e.pointerId)controlPointer.current=null;
      if(!commit){clearHeld();return;}
      const current=session.current;
      // A throw released past a boundary rebounds rather than disappearing.
      const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
      const everMoved=d.history.some(p=>Math.hypot(p.x-d.startX,p.y-d.startY)>3);
      if(d.held&&!everMoved&&!gesture.flick&&Math.hypot(dx,dy)<=3){
        clearHeld();
        // Holding the source without moving resets just this die's count.
        const next={...diceQuantitiesRef.current};delete next[d.sides];
        diceQuantitiesRef.current=next;setDiceQuantities(next);
        staticDice3D.current?.setSourceQuantity(d.sides,0);
        const badge=diceBadges.current.get(d.sides);
        if(badge){if(badge.body.children[0])badge.body.children[0].visible=false;badge.count.text='';}
        setShowDiceSelection(Object.values(next).some(quantity=>quantity>0));
        return;
      }
      if(!d.held&&!gesture.flick&&Math.hypot(dx,dy)<=3){clearHeld();addDiceCount(d.sides);return;}
      // Interpret the final meaningful pointer trajectory, cutting off
      // any earlier movement when the hand reverses. The same estimator
      // is used for rerolls; stationary releases always drop vertically.
      const flick=gesture.flick;
      const canvasRect=(session.current?tableCanvasRect(session.current.app.canvas):undefined);
      if(!canvasRect){clearHeld();return;}
      const direction=physicalFlick(activeTableProjection(session.current!.app.canvas),e.clientX-canvasRect.left,e.clientY-canvasRect.top,gesture.dx,gesture.dy);
      throwDiceNow.current(d.sides,flick?direction.dx:0,flick?direction.dy:0,
        flick?gesture.durationMs:120,
        actual&&session.current?{x:actual.x*canvasRect.width/session.current.app.screen.width,y:actual.y*canvasRect.height/session.current.app.screen.height}:
          tableLocalPointer(session.current!.app.canvas,e.clientX,e.clientY),
        !flick);
      clearHeld();
    };
    const move=(e:PointerEvent,paint=true)=>{
      const d=dicePointer.current;
      if(!d||d.pointerId!==e.pointerId)return;
      const now=pointerSampleTime(e),dt=Math.max(1,now-d.lastAt);
      d.speed=Math.hypot(e.clientX-d.lastX,e.clientY-d.lastY)/dt;
      d.lastAt=now;d.lastX=e.clientX;d.lastY=e.clientY;
      recordPointerSamples(d.history,e);
      if(!d.held&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>3)
        d.pickup?.();
      if(!d.held||!d.ghost||!session.current)return;
      const app=session.current.app,rect=tableCanvasRect(app.canvas);
      if(!rect.width||!rect.height)return;
      const point=tableStagePoint(app,e.clientX,e.clientY);
      const sx=rect.width/app.screen.width,sy=rect.height/app.screen.height;
      const start=d.ghost.toGlobal(new Point(0,0));
      const obstacles=solidDragObstacles(session.current.board,visuals.current,sx,sy,projectedRadius(d.ghost,sx,sy));
      const target={x:point.x*sx,y:point.y*sy};const edge=projectedTableEdge(session.current.board,sx,sy);
      const bounded=isBattleView(viewRef.current.kind)?target:containTablePoint(target,edge,projectedRadius(d.ghost,sx,sy));
      const from={x:start.x*sx,y:start.y*sy};
      const safe=slideDrag(from,resistDuelWall(mount.current,d,from,bounded,projectedRadius(d.ghost,sx,sy)),obstacles);
      d.ghost.position.copyFrom(session.current.board.toLocal(new Point(safe.x/sx,safe.y/sy),app.stage));
      if(paint)staticDice3D.current?.sync();
    };
    const onMove=(e:PointerEvent)=>move(e);
    const up=(e:PointerEvent)=>end(e,true);
    const cancel=(e:PointerEvent)=>end(e,false);
    window.addEventListener('pointermove',onMove);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',cancel);
    return()=>{
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',cancel);
    };
  },[]);

  useEffect(()=>{
    const move=(e:PointerEvent)=>{
      const active=rerollPointer.current;
      if(!active||active.pointerId!==e.pointerId)return;
      active.lastX=e.clientX;active.lastY=e.clientY;
      recordPointerSamples(active.history,e);
      if(!active.held&&Math.hypot(e.clientX-active.x,e.clientY-active.y)>3){
        active.held=true;window.clearTimeout(active.timer);active.piece.cursor='grabbing';
        staticDice3D.current?.setEmphasis(active.id,false);
      }
      if(!active.held)return;
      const current=session.current,piece=active.piece;
      if(!current||piece.destroyed||!piece.parent)return;
      const rect=tableCanvasRect(current.app.canvas);
      if(rect.width<=0||rect.height<=0)return;
      const sx=rect.width/current.app.screen.width,sy=rect.height/current.app.screen.height;
      const from=piece.toGlobal(new Point(0,0));
      const start={x:from.x*sx,y:from.y*sy};
      const destination=tableLocalPointer(current.app.canvas,e.clientX,e.clientY);
      const colliders=solidDragObstacles(current.board,visuals.current,sx,sy,projectedRadius(piece,sx,sy),active.id);
      // A held die glides around the book and other dice, preserving
      // tangential pointer motion rather than stopping at first contact.
      const ending=slideDrag(start,resistDuelWall(mount.current,active,start,destination,projectedRadius(piece,sx,sy)),colliders);
      const stagePoint=new Point(ending.x/sx,ending.y/sy);
      const local=piece.parent.toLocal(stagePoint,current.app.stage);
      // The die stays outside the collider, but remains freely draggable.
      piece.position.set(local.x,local.y);
      staticDice3D.current?.sync();
    };
    const release=(e:PointerEvent)=>{
      const active=rerollPointer.current;
      if(!active||active.pointerId!==e.pointerId)return;
      const gesture=measureDieRelease(active.history,{x:e.clientX,y:e.clientY},pointerSampleTime(e));
      if(e.type==='pointerup'&&Math.hypot(e.clientX-active.x,e.clientY-active.y)>3)move(e);
      rerollPointer.current=null;
      window.clearTimeout(active.timer);
      if(controlPointer.current===e.pointerId)controlPointer.current=null;
      if(!active.piece.destroyed){
        active.piece.cursor='pointer';
        // Keep the held 3D die right at the release cursor until its
        // airborne renderer takes ownership. Restoring the old position
        // here caused the very visible jerk before each reroll.
        const current=session.current;
        const outside=false; // The physical engine contains releases beyond the table.
        if(!active.held||e.type!=='pointerup'||outside)active.piece.position.set(active.oldX,active.oldY);
        if(outside||e.type!=='pointerup'){staticDice3D.current?.setEmphasis(active.id,false);staticDice3D.current?.sync();return;}
      }
      if(e.type!=='pointerup')return;
      if(!active.held){
        // A single quick click repeats the existing result bubble.
        showRollBubble.current(active.id);
        return;
      }
      const app=session.current?.app,rect=(app?tableCanvasRect(app.canvas):undefined);
      const actual=active.piece.toGlobal(new Point(0,0));
      const releaseX=app&&rect?rect.left+actual.x*rect.width/app.screen.width:e.clientX;
      const releaseY=app&&rect?rect.top+actual.y*rect.height/app.screen.height:e.clientY;
      const direction=physicalFlick(app?activeTableProjection(app.canvas):undefined,e.clientX-(rect?.left??0),e.clientY-(rect?.top??0),gesture.dx,gesture.dy);
      rerollDieNow.current(active.id,releaseX,releaseY,
        gesture.flick?direction.dx:0,gesture.flick?direction.dy:0,
        gesture.flick?gesture.durationMs:120);
    };
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',release);
    window.addEventListener('pointercancel',release);
    return()=>{
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',release);
      window.removeEventListener('pointercancel',release);
    };
  },[]);


  // A source is immutable: only a transient ghost travels with the pointer.
  // Commit one deterministic TOKEN_PLACE or TOKEN_ADJUST event on release.
  useEffect(()=>{
    const coordinates=(event:PointerEvent)=>{
      const current=session.current;if(!current)return null;
      const rect=tableCanvasRect(current.app.canvas);
      if(rect.width<=0||rect.height<=0)return null;
      return tableStagePoint(current.app,event.clientX,event.clientY);
    };
    const finish=(event:PointerEvent,commit:boolean)=>{
      const d=tokenDrag.current;
      if(!d||d.pointerId!==event.pointerId)return;
      const release=measureDieRelease(d.history,{x:event.clientX,y:event.clientY},pointerSampleTime(event));
      if(commit&&Math.hypot(event.clientX-d.startX,event.clientY-d.startY)>3)move(event);
      tokenDrag.current=null;
      const current=session.current;
      const actual=d.ghost.visible&&!d.ghost.destroyed
        ?d.ghost.toGlobal(new Point(0,0)):null;
      const at=actual??coordinates(event);
      const traveled=Math.hypot(event.clientX-d.startX,event.clientY-d.startY);
      const dispose=()=>{
        if(!d.ghost.destroyed)d.ghost.destroy();
        d.ghostEl.remove();
      };
      controlPointer.current=null;
      if(!commit||!current||!at){dispose();return;}
      if(!isBattleView(viewRef.current.kind)&&pointerOutsideTable(current.board,current.app,event)&&traveled<3){dispose();return;}
      if(traveled<3){
        dispose();
        if(d.onCenterTap){d.onCenterTap();return;}
        // A stationary click only acts when cards have been selected.
        const ids=[...selectedSet.current].filter(id=>{
          const card=currentState.current.objects.find(o=>o.id===id);
          return card&&(card.kind==='card'||card.kind==='deck');
        });
        if(ids.length)callbacks.current.onTokenAdjust(ids,d.value,d.sign);
        return;
      }
      const local=d.mat.toLocal(at,current.app.stage);
      const right=TCG_MAT_WIDTH/2+3;
      const trayTop=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
      // Every return disappears back into the permanently positioned coin.
      if(local.x>=right&&local.x<=right+TCG_MAT.cardWidth&&
         local.y>=trayTop&&local.y<=TCG_MAT_HEIGHT/2){dispose();return;}
      let target:TableObject|undefined;
      // Coin drop coordinates must be in the SAME board/seat-layer space
      // used to render table objects. d.mat.parent is the drawer's rotated
      // playmat, so using it projected the drop into the wrong coordinate
      // system and made freshly placed coins vanish off the tabletop.
      let parent:Container|null=duelLayers.current?.get(seatRef.current)??current.board;
      for(const [id,piece] of [...visuals.current.entries()].reverse()){
        const card=currentState.current.objects.find(o=>o.id===id);
        if(!card||!['card','deck'].includes(card.kind)||card.zone!=='TABLE'||
           card.locked||(card.owner&&card.owner!==actorId))continue;
        const hit=piece.toLocal(at,current.app.stage);
        if(Math.abs(hit.x)<=31&&Math.abs(hit.y)<=44){
          target=card;parent=piece.parent;break;
        }
      }
      if(!parent){dispose();return;}
      const placeAt=(point:Point,motionId?:string)=>{
        if(!session.current||session.current.app!==current.app)return;
        // Re-resolve the live drawing parent after an animated coin lands:
        // a concurrent state change may rebuild all the original Pixi nodes.
        const liveParent=target&&parent&&!parent.destroyed?parent:
          duelLayers.current?.get(seatRef.current)??current.board;
        const spot=liveParent.toLocal(point,current.app.stage);
        callbacks.current.onTokenPlace(d.value,d.sign,
          spot.x,spot.y,target?.id,d.color,d.coinText,motionId);
      };
      // A deliberate flick tosses the free coin, while ordinary dragging
      // onto a card remains a precise counter placement.
      if(!release.flick||target){
        dispose();placeAt(at);return;
      }
      const rect=tableCanvasRect(current.app.canvas);
      const sx=rect.width/current.app.screen.width;
      const sy=rect.height/current.app.screen.height;
      if(!rect.width||!rect.height){dispose();return;}
      // True 3D rigid-body toss: the metal disk has finite thickness,
      // separate stamped faces, inertia, torque, edge impacts and bounces.
      // No scaleY/cosine animation or flat 2D coin approximation remains.
      const host=mount.current;
      if(!host){dispose();placeAt(at);return;}
      const px=at.x*sx,py=at.y*sy;
      const radius=projectedRadius(d.ghost,sx,sy);
      const books=visibleBookColliders(current.board,sx,sy);
      const tableEdge=isBattleView(viewRef.current.kind)?undefined:projectedTableEdge(current.board,sx,sy);
      const solids=[...visuals.current.entries()].flatMap(([id,piece])=>{
        const object=currentState.current.objects.find(o=>o.id===id);
        if(!object||piece.destroyed||
          (object.kind!=='die'&&!object.throwDice&&!object.tokenCoin))return [];
        const solid=projectedSolid(piece,sx,sy);
        return solid?[{...solid,kind:object.tokenCoin?'coin' as const:'die' as const}]:[];
      });
      solids.push(...drawerCoinSolids(current.board,sx,sy));
      const coinMotionId=crypto.randomUUID();let coinMotionSeq=0;
      const coinTrace:DiceFlightFrame[][]=[];
      const motionFrame=(ms:number,position:{x:number;y:number;altitude:number;quaternion:[number,number,number,number]})=>{
        // Unlike a recorded replay, live-only coin frames must cover the
        // entire physical throw rather than hitting the 80-frame trace cap.
        coinTrace.length=0;
        recordSharedFlight(coinTrace,duelLayers.current?.get(seatRef.current)??current.board,current.app,sx,sy,ms,[position]);
        const trace=coinTrace[0];
        if(trace?.length)trace[0][0]=Math.max(0,Math.min(6999,ms));
        // The two-sided native flight is the existing compatible wire
        // representation of a spinning disk; the landed token keeps its
        // exact coin text, finish and color from the authoritative command.
        if(trace?.length)motionCallback.current?.({id:coinMotionId,seq:++coinMotionSeq,kind:'dice',dice:[{sides:2,frame:trace[trace.length-1]}]});
      };
      let committed=false;
      let stopFlight:()=>void=()=>{};
      const land=(position:{x:number;y:number;heads:boolean;rotation:number})=>{
        if(committed)return;committed=true;
        coinFlights.current.delete(stopFlight);
        const final=new Point(position.x/sx,position.y/sy);
        dispose();placeAt(final,coinMotionId);
        if(coinMotionSeq)motionCallback.current?.({id:coinMotionId,seq:++coinMotionSeq,kind:'stop'});
        interfaceAction.current('Throw','Coin',
          (position.heads?'Heads':'Tails')+' · '+String(d.coinText??d.value));
      };
      const fallback=(error:unknown)=>{
        console.warn('Physical coin throw unavailable:',error);
        setDice3DError('3D coin toss unavailable on this device: '+String(error));
        land({x:px,y:py,heads:true,rotation:0});
      };
      // The coin simulator was loaded with the initial page, so releasing
      // a coin does not fetch a versioned JS asset that rsync may replace.
      try{
        if(session.current?.app!==current.app||committed)return;
        stopFlight=tossCoin3D({
          host,width:rect.width,height:rect.height,x:px,y:py,
          radius,value:d.coinText??d.value,color:d.color,
          appearance:coinThrowPrefs.current.appearance,
          ...(()=>{const v=physicalFlick(activeTableProjection(current.app.canvas),event.clientX-rect.left,event.clientY-rect.top,release.dx,release.dy);return {deltaX:v.dx,deltaY:v.dy};})(),durationMs:release.durationMs,throwDistance:coinThrowPrefs.current.distance,
          books,solids,tableEdge,throwWall:duelThrowWall(host,coinThrowPrefs.current.stopThrowsAtWall),onFrame:motionFrame,onLand:land,onError:fallback
        });
        coinFlights.current.add(stopFlight);
        if(!committed){d.ghost.visible=false;d.ghostEl.style.display='none';}
      }catch(error){fallback(error);}
    };
    const move=(event:PointerEvent)=>{
      const d=tokenDrag.current,at=coordinates(event);
      if(!d||d.pointerId!==event.pointerId||!at||d.ghost.destroyed)return;
      recordPointerSamples(d.history,event);
      if(Math.hypot(event.clientX-d.startX,event.clientY-d.startY)<3)return;
      const current=session.current;if(!current)return;
      const rect=tableCanvasRect(current.app.canvas);
      if(rect.width<=0||rect.height<=0)return;
      const sx=rect.width/current.app.screen.width,
        sy=rect.height/current.app.screen.height;
      const center=d.ghost.toGlobal(new Point(0,0));
      const radius=projectedRadius(d.ghost,sx,sy);
      const colliders=solidDragObstacles(current.board,visuals.current,sx,sy,radius,undefined,d.ghost);
      const from={x:center.x*sx,y:center.y*sy};
      const placed=slideDrag(from,resistDuelWall(mount.current,d,from,{x:at.x*sx,y:at.y*sy},radius),colliders);
      const origin=sourceCoinOrigins.get(d.ghost);
      if(origin){const other=projectedSolid(origin,sx,sy);if(!other||!leavingCoinSource(placed,other,radius,other.radius))sourceCoinOrigins.delete(d.ghost);}
      const local=d.mat.toLocal(new Point(placed.x/sx,placed.y/sy),current.app.stage);
      d.ghost.position.copyFrom(local);d.ghost.visible=true;
    };
    const up=(event:PointerEvent)=>finish(event,true);
    const cancel=(event:PointerEvent)=>finish(event,false);
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',cancel);
    return()=>{
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',cancel);
    };
  },[actorId]);

  useEffect(()=>{
    let lastSnapPreview='';let lastSnapNode:Graphics|null=null;
    let returnTarget:Container|null=null,returnEntered=0,returnTimer:number|undefined,returnGlow:Graphics|null=null,returnPoint:Point|null=null;
    const clearReturn=()=>{
      if(returnTimer!==undefined)window.clearTimeout(returnTimer);returnTimer=undefined;
      if(returnGlow&&!returnGlow.destroyed){returnGlow.removeFromParent();returnGlow.destroy({children:true});}
      returnGlow=null;returnTarget=null;returnEntered=0;returnPoint=null;
    };
    const updateReturn=(target:Container|null,point:Point,board:Container)=>{
      if(target===returnTarget){returnPoint=point;return;}
      clearReturn();if(!target)return;
      returnTarget=target;returnEntered=performance.now();returnPoint=point;
      returnTimer=window.setTimeout(()=>{
        returnTimer=undefined;
        if(!drag.current?.moved||target.destroyed||!returnPoint||deckboxDropAt(board,returnPoint)!==target||
          !deckboxReturnReady(returnEntered,performance.now(),returnTarget===target))return;
        if(!(target.hitArea instanceof Rectangle))return;
        const hit=target.hitArea;
        const glow=new Graphics();glow.eventMode='none';glow.label='seneternal-deckbox-return-highlight';
        glow.roundRect(hit.x+1,hit.y+1,hit.width-2,hit.height-2,5).fill({color:0xff6759,alpha:.24}).stroke({color:0xffaa8b,width:2,alpha:1});
        const caption=label('RELEASE TO REMOVE',8,0xffe2cc,'bold');caption.eventMode='none';glow.addChild(caption);
        target.addChild(glow);returnGlow=glow;
      },DECKBOX_RETURN_HOLD_MS);
    };
    const clearHighlight=()=>{
      clearDeckDropGuide();lastSnapPreview='';
      const hint=snapHighlight.current;
      if(hint&&!hint.destroyed){hint.clear();hint.removeChildren().forEach(child=>child.destroy());}
    };
    clearPlacementGuide.current=clearHighlight;
    showPlacementGuide.current=(id,x,y,parent)=>{
      clearDeckDropGuide();
      const hint=snapHighlight.current;
      if(!hint||hint.destroyed)return;
      if(lastSnapNode!==hint){lastSnapNode=hint;lastSnapPreview='';}
      if(hint.parent!==parent)parent.addChild(hint);
      const game=currentState.current,dragged=game.objects.find(o=>o.id===id);
      if(!dragged||!['card','deck','tile'].includes(dragged.kind)||game.kind!=='tcg'){
        hint.clear();hint.removeChildren().forEach(child=>child.destroy());lastSnapPreview='';return;
      }
      const seat=seatRef.current,scale=dragged.scale??1,rotation=dragged.rotation??0;
      const active=drag.current;
      const movingIds=active?.id===id&&(active.selection||active.whole)&&active.members.length
        ?active.members.map(m=>m.id):[id];
      const excluded=new Set(movingIds);
      const held=handPlayModeRef.current;
      const ownerSeat=game.players.find(p=>p.id===actorId)?.seat??seat;
      const intended=tcgDropZone(x,y,ownerSeat,held&&ownerSeat===seat);
      let cell=tcgPlacementPoint(x,y,game.centerMerges,playmatRef.current.snapMerged,seat,scale,playmatRef.current.freePlacement,rotation);
      if(dragged.zone==='HAND'&&cell&&tcgDropZone(cell.x,cell.y,cell.seat,held&&cell.seat===seat)?.zone==='HAND'&&intended?.zone!=='HAND')cell=null;
      const landingSeat=active?.id===id&&(active.selection||active.whole)?seat:dragged.matSeat??seat;
      const landing=tcgDropZone(x,y,landingSeat,held&&landingSeat===seat)?.zone==='TABLE'
        ?resolveCardStackLanding(game.objects,dragged,x,y,excluded):null;
      let px=landing?.x??cell?.x??x,py=landing?.y??cell?.y??y;
      if(active?.id===id&&active.selection&&active.members.length){
        const members=active.members;
        const minX=Math.min(...members.map(m=>m.x)),maxX=Math.max(...members.map(m=>m.x));
        const minY=Math.min(...members.map(m=>m.y)),maxY=Math.max(...members.map(m=>m.y));
        px=dragged.x+Math.max(-minX,Math.min(BOARD_W-maxX,px-dragged.x));
        py=dragged.y+Math.max(-minY,Math.min(BOARD_W-maxY,py-dragged.y));
      }
      const remove=isTcgRemoveDrop(x,y,seat);
      const pocket=cell?tcgDropZone(x,y,cell.seat,held&&cell.seat===seat):null;
      // Preview the actual destination of the moving card, even when the
      // center pocket is merged, free placement is enabled, or another
      // card receives a half-size quadrant. Update its transform every
      // pointer event without re-extracting its texture in native 3D.
      const angle=playerSeatRotation(landing?.seat??cell?.seat??seat)+rotation*Math.PI/180;
      const deckDrop=pocket?.zone==='DECK';
      const signature=[scale,remove,deckDrop,deckDrop&&pocket?.deckBottom].join('|');
      hint.position.set(px,py);hint.rotation=angle;
      if(deckDrop&&cell){
        const deckCell=tcgMatCells(cell.seat).find(c=>c.row===1&&c.column===2)!;
        hint.position.set(deckCell.x,deckCell.y);hint.rotation=deckCell.angle;
      }
      if(signature===lastSnapPreview)return;
      lastSnapPreview=signature;
      hint.clear();hint.removeChildren().forEach(child=>child.destroy());
      // Native capture uses this label as its geometry revision.
      hint.label='placement-preview:'+signature;
      if(deckDrop){
        const bottom=!!pocket?.deckBottom,tint=bottom?0xffc16e:0x82ffcf;
        for(const lower of [false,true]){
          const active=lower===bottom;
          hint.rect(-TCG_MAT.cardWidth/2,lower?0:-TCG_MAT.cardHeight/2,TCG_MAT.cardWidth,TCG_MAT.cardHeight/2)
            .fill({color:active?tint:0x102322,alpha:active?.48:.65})
            .stroke({color:active?tint:0xd6b681,width:active?2.5:1,alpha:1});
          const marker=label(lower?'BOTTOM':'TOP',9,active?tint:0xffebc4,'bold');
          marker.position.set(0,lower?TCG_MAT.cardHeight/4:-TCG_MAT.cardHeight/4);marker.eventMode='none';hint.addChild(marker);
        }
      }else{
        const w=TCG_MAT.cardWidth*scale,h=TCG_MAT.cardHeight*scale;
        hint.roundRect(-w/2,-h/2,w,h,4).fill({color:remove?0xff3b30:0x83dfe7,alpha:.16})
          .stroke({color:remove?0xff6b61:0xbafaff,width:2,alpha:.96});
        if(remove){const caption=label('RELEASE TO REMOVE',7,0xff6b61,'bold');hint.addChild(caption);}
      }
    };
    const discard=(restore=true)=>{
      const d=drag.current;
      if(!d)return;
      if(d.timer!==null)window.clearTimeout(d.timer);
      if(cardPeekRef.current&&tablePrefsRef.current.controlMode!=='card'){setCardPeek(null);cardPeekRef.current=null;}
      if(restore){
        for(const member of tabletopDragPositions(currentState.current.objects,d.members.length?d.members:[{id:d.id,x:d.startX,y:d.startY}])){
          const visual=visuals.current.get(member.id);
          if(visual&&!visual.destroyed)visual.position.set(member.x,member.y);
        }
      }
      drag.current=null;releaseCardPointer(d.pointerId);endMotion();mount.current?.classList.remove('is-hand-drop-target');if(mount.current)delete mount.current.dataset.draggingCardId;
      clearReturn();clearHighlight();
    };
    cancelActiveDrag.current=()=>discard();
    const move=(event:PointerEvent)=>{
      if(handGesture.current?.pointerId===event.pointerId){handGesture.current.move(event);return;}
      const d=drag.current,current=session.current;
      if(!d||d.pointerId!==event.pointerId||!current||!mount.current)return;
      const distance=Math.hypot(event.clientX-d.startClientX,
        event.clientY-d.startClientY);
      if(d.wheel){
        // A stationary card inspection is reversible while the same
        // pointer is held. Moving the card must never become a dead gesture.
        const handCard=handHoldViewRef.current&&currentState.current.objects.some(o=>o.id===d.id&&o.kind==='card');
        if(!d.held||!d.card||(!handCard&&cardPeekRef.current!==d.id)||distance<2)return;
        d.wheel=false;d.held=false;
        if(handCard){setRadialWheel(null);wheelPointer.current=null;}
        cardPeekRef.current=null;setCardPeek(null);setPeekIds([]);
      }
      recordPointerSamples(d.history,event);
      if(!d.moved){
        const moving=currentState.current.objects.find(o=>o.id===d.id);
        const threshold=moving&&['card','deck'].includes(moving.kind)?2:moving&&['die','token','marker','miniature','deck-box','board'].includes(moving.kind)?3:GESTURE_MOVE_THRESHOLD;
        if(distance<threshold)return;
        // Once a stationary first hold has selected the stack, sliding
        // the finger invokes the wheel; it never jerks the cards away.
        if(d.held&&wheelMode==='hold'&&tablePrefsRef.current.controlMode==='radial'&&!(handHoldViewRef.current&&moving?.kind==='card')){
          d.wheel=true;
          showRadialWheel.current(d.id,d.startClientX,d.startClientY,d.pointerId);
          return;
        }
        if(d.locked){
          // Locked objects may be selected/unlocked but never dragged.
          // Movement invalidates a stationary hold: don't spawn the wheel
          // after the pointer has already crossed the resistance limit.
          if(d.timer!==null){window.clearTimeout(d.timer);d.timer=null;}
          d.moved=true;
          return;
        }
        d.moved=true;beginMotion();
        if(d.timer!==null){window.clearTimeout(d.timer);d.timer=null;}
      }
      // Minimal deadzone for responsive, precise card movement.
      // Subtract that deadzone from pointer delta so cards NEVER jump.
      const rect=tableCanvasRect(current.app.canvas);
      const coord=(clientX:number,clientY:number)=>tableStagePoint(current.app,clientX,clientY,d.nativeHeight??0);
      const parent=d.visual.parent??current.board;
      const origin=parent.toLocal(coord(d.startClientX,d.startClientY),current.app.stage);
      const point=parent.toLocal(coord(event.clientX,event.clientY),current.app.stage);
      const factor=1;
      let candidateX=Math.max(0,Math.min(BOARD_W,d.startX+(point.x-origin.x)*factor));
      let candidateY=Math.max(0,Math.min(BOARD_W,d.startY+(point.y-origin.y)*factor));
      const movedObject=currentState.current.objects.find(o=>o.id===d.id);
      if(viewRef.current.kind==='versus'&&!d.visual.destroyed&&rect.width>0&&rect.height>0){
        const sx=rect.width/current.app.screen.width,sy=rect.height/current.app.screen.height;
        const from=d.visual.toGlobal(new Point(0,0)),goal=parent.toGlobal(new Point(candidateX,candidateY));
        const radius=projectedRadius(d.visual,sx,sy);
        const a=d.visual.toGlobal(new Point(TCG_MAT.cardWidth/2,0)),b=d.visual.toGlobal(new Point(0,TCG_MAT.cardHeight/2));
        const footprint=d.card?Math.abs(a.y-from.y)*sy+Math.abs(b.y-from.y)*sy:radius;
        const resisted=resistDuelWall(mount.current,d,{x:from.x*sx,y:from.y*sy},{x:goal.x*sx,y:goal.y*sy},footprint);
        const local=parent.toLocal(new Point(resisted.x/sx,resisted.y/sy),current.app.stage);
        candidateX=Math.max(0,Math.min(BOARD_W,local.x));candidateY=Math.max(0,Math.min(BOARD_W,local.y));
      }
      if(movedObject?.tokenCoin||movedObject&&['die','miniature','marker','token'].includes(movedObject.kind)){
        const sx=rect.width/current.app.screen.width,
          sy=rect.height/current.app.screen.height;
        const moving=d.visual.toGlobal(new Point(0,0));
        const goal=parent.toGlobal(new Point(candidateX,candidateY));
        const ownRadius=projectedRadius(d.visual,sx,sy);
        const colliders=solidDragObstacles(current.board,visuals.current,sx,sy,ownRadius,d.id);
        const next=slideDrag({x:moving.x*sx,y:moving.y*sy},
          {x:goal.x*sx,y:goal.y*sy},colliders);
        const local=parent.toLocal(new Point(next.x/sx,next.y/sy),current.app.stage);
        d.x=local.x;d.y=local.y;
      }else{
        d.x=candidateX;d.y=candidateY;
      }
      const dx=d.x-d.startX,dy=d.y-d.startY;
      const roots=d.selection||d.whole?d.members:[{id:d.id,x:d.startX,y:d.startY}];
      for(const m of tabletopDragPositions(currentState.current.objects,roots.map(m=>({id:m.id,x:Math.max(0,Math.min(BOARD_W,m.x+dx)),y:Math.max(0,Math.min(BOARD_W,m.y+dy))})))){
        const visual=visuals.current.get(m.id);
        if(visual&&!visual.destroyed)visual.position.set(m.x,m.y);
      }
      if(dragMotion.current.id){const members=d.selection||d.whole?d.members:[{id:d.id,x:d.startX,y:d.startY}];motionCallback.current?.({id:dragMotion.current.id,seq:++dragMotion.current.seq,kind:'drag',items:members.slice(0,100).map(m=>({id:m.id,x:Math.max(0,Math.min(BOARD_W,m.x+dx)),y:Math.max(0,Math.min(BOARD_W,m.y+dy))}))});}
      const returnPosition=coord(event.clientX,event.clientY);
      const deckIds=(d.selection||d.whole)&&d.members.length?d.members.map(m=>m.id):[d.id];
      const deckTarget=d.card&&!d.locked?deckDropAt(event.clientX,event.clientY,deckIds):null;
      if(deckTarget){mount.current?.classList.remove('is-hand-drop-target');clearReturn();clearHighlight();paintDeckDrop(deckTarget);return;}
      const overHand=movedObject?.kind==='card'&&!d.locked&&currentKind.current==='tcg'&&cardDropDestination(event.clientX,event.clientY,'table')?.kind==='hand';
      mount.current?.classList.toggle('is-hand-drop-target',!!overHand);
      if(overHand){clearReturn();clearHighlight();return;}
      const boxTarget=d.card&&!d.locked&&currentKind.current==='tcg'?deckboxDropAt(current.board,returnPosition):null;
      updateReturn(boxTarget,returnPosition,current.board);
      if(boxTarget){clearHighlight();return;}
      showPlacementGuide.current(d.id,d.x,d.y,parent);
    };
    const end=(event:PointerEvent)=>{
      if(handGesture.current?.pointerId===event.pointerId){handGesture.current.finish(event);return;}
      const d=drag.current;if(!d||d.pointerId!==event.pointerId)return;
      const gesture=measureDieRelease(d.history,{x:event.clientX,y:event.clientY},pointerSampleTime(event));
      const object=currentState.current.objects.find(o=>o.id===d.id);
      const movedFar=Math.hypot(event.clientX-d.startClientX,event.clientY-d.startClientY)>2;
      // A release over the hand is a transfer even if a render or preview
      // consumed intermediate motion events. Resolve the destination
      // before relying on any transient Pixi visual.
      const deckMembers=(d.selection||d.whole)&&d.members.length?d.members:[{id:d.id,x:d.startX,y:d.startY}];
      const deckTarget=d.card&&!d.locked&&movedFar?deckDropAt(event.clientX,event.clientY,deckMembers.map(m=>m.id)):null;
      const returningToHand=!deckTarget&&object?.kind==='card'&&!d.locked&&currentKind.current==='tcg'&&
        movedFar&&cardDropDestination(event.clientX,event.clientY,'table')?.kind==='hand';
      if(returningToHand||deckTarget){d.moved=true;d.wheel=false;d.held=false;cardPeekRef.current=null;setCardPeek(null);setPeekIds([]);}
      else if((object?.tokenCoin||d.card)&&!d.locked&&movedFar)move(event);
      if(d.timer!==null)window.clearTimeout(d.timer);
      if(cardPeekRef.current&&tablePrefsRef.current.controlMode!=='card'){setCardPeek(null);cardPeekRef.current=null;}
      // Capture armed state before clearing all drag feedback.
      const armedTarget=returnGlow&&!returnGlow.destroyed&&deckboxReturnReady(returnEntered,performance.now(),!!returnTarget)?returnTarget:null;
      drag.current=null;clearReturn();clearHighlight();releaseCardPointer(d.pointerId);mount.current?.classList.remove('is-hand-drop-target');if(mount.current)delete mount.current.dataset.draggingCardId;if(d.moved)endMotion();
      // A locked card can be unlocked from its wheel, never moved.
      if(d.locked&&d.moved)return;
      // A simple tap joins selection mode. No further holds required.
      if(!d.moved){
        if(d.wheel||d.held)return;
        if(object?.kind==='card'||object?.kind==='deck')callbacks.current.onSelect(d.id);
        if(tablePrefsRef.current.controlMode==='card'&&d.card&&!d.coinCenter){
          const timestamp=Date.now();const o=currentState.current.objects.find(o=>o.id===d.id);
          if(o&&(o.kind==='card'||o.kind==='deck')){
            if(isDoubleCardTap(lastTap.current,d.id,timestamp,event.clientX,event.clientY)){
              const ids=selectedSet.current.has(d.id)?[...selectedSet.current]:[d.id];callbacks.current.onRadialAction(ids,'tap-toggle');lastTap.current=null;
            }else{lastTap.current={id:d.id,at:timestamp,x:event.clientX,y:event.clientY};if(!selectedSet.current.has(d.id))updateSelection([...selectedSet.current,...d.stackIds]);}
            return;
          }
        }
        if(selectedSet.current.size>0){
          const ids=radialTapMembership(selectedSet.current,d.id,d.stackIds);
          updateSelection(ids);
          lastTap.current=null;
          return;
        }
        if(d.coinCenter){
          const object=currentState.current.objects.find(o=>o.id===d.id);
          const currentVisual=visuals.current.get(d.id);
          const app=session.current?.app;
          const coords=currentVisual&&!currentVisual.destroyed&&app
            ?currentVisual.toGlobal(new Point(0,0)):d.coinAnchor;
          if(coords&&app){
            const rect=tableCanvasRect(app.canvas);
            const x=coords.x*rect.width/app.screen.width;
            const y=coords.y*rect.height/app.screen.height;
            if(object?.coinText!==undefined){
              setCoinDraft(object.coinText);
              setCoinEditing({id:d.id,x,y});
              setCoinMenu(null);
            }else if(object?.tokenCoin){
              setCoinEditing(null);
              setCoinMenu(previous=>previous?.type==='copy'&&previous.id===d.id
                ?null:{type:'copy',id:d.id,x,y});
              setCoinColorsOpen(false);
            }
          }
          lastTap.current=null;
          return;
        }
        const timestamp=Date.now();
        if(d.card&&isDoubleCardTap(lastTap.current,d.id,timestamp,event.clientX,event.clientY)){
          lastTap.current=null;
          const object=currentState.current.objects.find(o=>o.id===d.id);
          if(object?.kind==='card'||object?.kind==='deck')
            callbacks.current.onCardAction(d.id,'tap');
        }else lastTap.current={id:d.id,at:timestamp,x:event.clientX,y:event.clientY};
        return;
      }
      lastTap.current=null;
      const current=session.current;
      if(deckTarget){
        for(const m of tabletopDragPositions(currentState.current.objects,deckMembers)){const visual=visuals.current.get(m.id);if(visual&&!visual.destroyed)visual.position.set(m.x,m.y);}
        callbacks.current.onMoveToDeck(deckMembers.map(m=>m.id),deckTarget.bottom);
        updateSelection([]);callbacks.current.onSelect(null);return;
      }
      if(returningToHand){
        const hand=tcgMatCells(seatRef.current).find(c=>c.row===3&&c.column===1);
        const members=(d.selection||d.whole)&&d.members.length?d.members:[{id:d.id,x:d.startX,y:d.startY}];
        const ids=members.map(m=>m.id).filter(id=>currentState.current.objects.some(o=>o.id===id&&o.kind==='card'&&!o.locked));
        if(hand&&ids.length){placeHeldCards(ids,event.clientX);for(const m of tabletopDragPositions(currentState.current.objects,members)){const visual=visuals.current.get(m.id);if(visual&&!visual.destroyed)visual.position.set(m.x,m.y);}callbacks.current.onMoveToHand(ids);updateSelection([]);callbacks.current.onSelect(null);return;}
      }
      // Return to the physical storage box, NOT the live draw pile.
      if(current&&currentKind.current==='tcg'&&d.card){
        const rect=tableCanvasRect(current.app.canvas);
        const point=tableStagePoint(current.app,event.clientX,event.clientY);
        const target=rect.width>0&&rect.height>0?deckboxDropAt(current.board,point):null;
        if(target){
          const members=(d.selection||d.whole)&&d.members.length?d.members:[{id:d.id,x:d.startX,y:d.startY}];
          const ids=members.map(m=>m.id).filter(id=>currentState.current.objects.some(o=>o.id===id&&(o.kind==='card'||o.kind==='deck')));
          // Restore optimistic drag coordinates before the authoritative
          // removal, including non-card pieces in a mixed selection.
          for(const m of tabletopDragPositions(currentState.current.objects,members)){const visual=visuals.current.get(m.id);if(visual&&!visual.destroyed)visual.position.set(m.x,m.y);}
          if(ids.length&&target===armedTarget){updateSelection([]);callbacks.current.onReturnToDeckbox(ids);}
          return;
        }
      }
      if(current&&!isBattleView(viewRef.current.kind)){
        const dx=d.x-d.startX,dy=d.y-d.startY;
        const members=d.members.length?d.members:[{id:d.id,x:d.startX,y:d.startY}];
        if(pointerOutsideTable(current.board,current.app,event)||members.some(m=>!insideTable({x:m.x+dx,y:m.y+dy},worldTableEdge))){
          for(const m of tabletopDragPositions(currentState.current.objects,members)){const visual=visuals.current.get(m.id);if(visual&&!visual.destroyed)visual.position.set(m.x,m.y);}
          staticDice3D.current?.sync();return;
        }
      }
      const tossed=currentState.current.objects.find(o=>o.id===d.id);
      if(tossed?.tokenCoin&&!tossed.carrierId&&!d.selection&&!d.whole){
        if(gesture.flick&&throwExistingCoin.current(d.id,gesture))return;
      }
      for(const member of d.members.length?d.members:[{id:d.id}])recentLocalDrops.current.add(member.id);
      const dx=d.x-d.startX,dy=d.y-d.startY;
      if(d.selection&&d.members.length>0){
        for(const m of d.members)oldLocations.current.set(m.id,{x:m.x+dx,y:m.y+dy});
        restartSelectionIdle.current();
        callbacks.current.onMoveSelection(d.members.map(m=>m.id),d.id,
          d.x,d.y);
      }else if(d.whole){
        for(const m of d.members)oldLocations.current.set(m.id,{x:m.x+dx,y:m.y+dy});
        callbacks.current.onMoveStack(d.id,d.x,d.y);
      }else{
        oldLocations.current.set(d.id,{x:d.x,y:d.y});
        // Accessories land exactly beneath their center, with no rounding
        // to a slot or nearby anchor.
        const object=currentState.current.objects.find(o=>o.id===d.id);
        const exact=object&&['card','deck','token','marker','die','miniature'].includes(object.kind);
        callbacks.current.onMove(d.id,
          exact?d.x:Math.round(d.x),exact?d.y:Math.round(d.y));
      }
      if(object?.kind==='card'||object?.kind==='deck')callbacks.current.onSelect(d.id);
    };
    const cancel=(event:PointerEvent)=>{
      if(handGesture.current?.pointerId===event.pointerId)handGesture.current.cancel();
      else if(drag.current?.pointerId===event.pointerId)discard();
    };
    const blur=()=>{handGesture.current?.cancel();discard();};
    window.addEventListener('blur',blur,true);
    window.addEventListener('pointermove',move,true);
    window.addEventListener('pointerup',end,true);
    window.addEventListener('pointercancel',cancel,true);
    return()=>{
      cancelActiveDrag.current=()=>{};
      handGesture.current?.cancel();discard();clearReturn();
      window.removeEventListener('blur',blur,true);
      window.removeEventListener('pointermove',move,true);
      window.removeEventListener('pointerup',end,true);
      window.removeEventListener('pointercancel',cancel,true);
    };
  },[]);

  useEffect(()=>{
    const host=mount.current;if(!host)return;
    // Zooming out stops at the same 100% fit-to-table view used on launch.
    const coordinates=(event:{clientX:number;clientY:number})=>{
      return tableLocalPointer(host,event.clientX,event.clientY);
    };
    // Remember explicit Eye/self/overview framings as magnetic camera sights.
    // User gestures are unrestricted: only after release and near a target
    // will a short easing animation finish their intended alignment.
    let cameraSight:{zoom:number;panX:number;panY:number}|null=null;
    let wheelSettleTimer:number|null=null;
    const cancelMatSettle=()=>{cameraSight=null;};
    const interruptFocus=()=>{
      if(activeFocusAnimation.current!==null){
        cancelAnimationFrame(activeFocusAnimation.current);activeFocusAnimation.current=null;
      }
    };
    const animateTo=(zoom:number,panX:number,panY:number,rememberSight=true)=>{
      if(heldPointer.current!==null)return;
      cancelMatSettle();
      const w=host.clientWidth,h=host.clientHeight;
      // Locked opponent mode may need to show up to twelve mats at once.
      // Permit a below-normal fit scale ONLY there; the standard camera
      // retains its strict 100% full-table minimum zoom.
      const targetZoom=isBattleView(viewRef.current.kind)
        ?Math.min(48,Math.max(.12,Number.isFinite(zoom)?zoom:1))
        :clampTableZoom(zoom);
      const bounded=clampTablePan(panX,panY,targetZoom,w,h);
      if(rememberSight)cameraSight={zoom:targetZoom,panX:bounded.panX,panY:bounded.panY};
      const from={...camera.current};
      interruptFocus();
      // Respect the platform's reduced-motion preference and finish focus
      // atomically instead of leaving a pending camera animation.
      if(isBattleView(viewRef.current.kind)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        Object.assign(camera.current,{zoom:targetZoom,panX:bounded.panX,panY:bounded.panY});
        updateView.current();return;
      }
      const started=performance.now(),duration=360;
      const animate=(now:number)=>{
        if(heldPointer.current!==null){activeFocusAnimation.current=null;return;}
        const t=Math.min(1,(now-started)/duration),ease=1-Math.pow(1-t,3);
        camera.current.zoom=from.zoom+(targetZoom-from.zoom)*ease;
        camera.current.panX=from.panX+(bounded.panX-from.panX)*ease;
        camera.current.panY=from.panY+(bounded.panY-from.panY)*ease;
        updateView.current();
        if(t<1)activeFocusAnimation.current=requestAnimationFrame(animate);
        else activeFocusAnimation.current=null;
      };
      activeFocusAnimation.current=requestAnimationFrame(animate);
    };
    const maybeSettleToSight=()=>{
      if(heldPointer.current!==null||!cameraSight||isBattleView(viewRef.current.kind))return;
      const c=camera.current,t=cameraSight;
      const nearZoom=Math.abs(c.zoom-t.zoom)/Math.max(t.zoom,.1)<.065;
      const nearPan=Math.hypot(c.panX-t.panX,c.panY-t.panY)<40;
      if(!nearZoom||!nearPan)return;
      if(Math.abs(c.zoom-t.zoom)<1e-5&&
         Math.hypot(c.panX-t.panX,c.panY-t.panY)<.25)return;
      animateTo(t.zoom,t.panX,t.panY);
    };
    resetCamera.current=()=>animateTo(MIN_TABLE_ZOOM,0,0);
    focusMyMat.current=()=>{
      const current=session.current;
      if(!current||!host.clientWidth||!host.clientHeight)return;
      const {scene,board}=current,w=host.clientWidth,h=host.clientHeight;
      const fit=Math.min(w/(TABLE_VIEW_RADIUS*2),h/(TABLE_VIEW_RADIUS*2));
      if(fit<=0)return;
      const cells=tcgMatCells(seatRef.current);
      const a=cells.find(cell=>cell.column===0&&cell.row===0)!;
      const b=cells.find(cell=>cell.column===2&&cell.row===3)!;
      const origin=new Point((a.x+b.x)/2,(a.y+b.y)/2);
      const projected=board.toGlobal(origin);
      const localX=(projected.x-scene.x)/scene.scale.x;
      const localY=(projected.y-scene.y)/scene.scale.y;
      // Fit the complete on-screen control silhouette, not just the felt
      // rectangle. The semicircular wheel projects BELOW the hand edge:
      // a symmetric mat-only fit cropped its lower half on short screens.
      const completeMatWidth=TCG_MAT_WIDTH+2*(TCG_MAT.cardWidth+18);
      const reservedHand=handHoldViewRef.current
        ?Math.min(190,Math.max(126,h*.23)):0;
      const framed=fitSelfMatWithHud(w,h,
        TCG_MAT_WIDTH,TCG_MAT_HEIGHT,completeMatWidth,
        VIEW_BUTTON_HIT_RADIUS+6,ACTION_LCD_HEIGHT+10,reservedHand);
      const zoom=clampTableZoom(framed.scale/fit);
      const scale=fit*zoom;
      const panX=(BOARD_CENTER-localX)*scale;
      const panY=(BOARD_CENTER-localY)*scale+framed.offsetY;
      battleMinZoom.current=zoom;
      animateTo(zoom,panX,panY);
    };
    focusOpponent.current=()=>{
      const w=host.clientWidth,h=host.clientHeight;
      if(w<=0||h<=0)return;
      const fit=Math.min(w/(TABLE_VIEW_RADIUS*2),h/(TABLE_VIEW_RADIUS*2));
      if(viewRef.current.opponent===null&&viewRef.current.kind!=='castle')return;
      // Individual seat layers already contain the maximum projected fit.
      // The camera restores that reference scale without extra outer margins.
      battleMinZoom.current=battleBaseScale(h,TCG_MAT_HEIGHT)/fit;
      animateTo(battleMinZoom.current,0,0);
    };
    cycleOpponentHandler.current=(direction,sourceSeat)=>{
      const current=viewRef.current;
      if(current.kind==='castle'&&current.castleMode==='focus'){
        const role=relationsRef.current[sourceSeat];
        if(role!=='ally'&&role!=='enemy')return;
        const next=nextCastleFocusedSeat(seatRef.current,sourceSeat,
          direction,relationsRef.current);
        if(next===null||next===sourceSeat)return;
        cancelActiveDrag.current();
        if(role==='ally'){
          lastCastleAlly.current=next;
          selectView({...current,castleFocusedAlly:next,opponent:next});
        }else{
          selectView({...current,castleFocusedEnemy:next,castleSelectedEnemy:next});
        }
        return; // Cycle only this side; leave the opposite view untouched.
      }
      if(current.kind==='castle'&&current.castleMode==='single'){
        const role=relationsRef.current[sourceSeat];
        if(role!=='ally'&&role!=='enemy')return;
        const next=nextCastleFocusedSeat(seatRef.current,sourceSeat,
          direction,relationsRef.current);
        if(next===null||next===sourceSeat)return;
        cancelActiveDrag.current();
        if(role==='ally'){
          lastCastleAlly.current=next;
          selectView({...current,opponent:next});
        }else{
          selectView({...current,castleSelectedEnemy:next});
        }
        return; // Cycle this side only, never disturb the other player.
      }
      if(current.kind!=='versus'||current.opponent===null)return;
      const opponent=neighboringOpponentSeat(seatRef.current,current.opponent,direction);
      if(opponent===current.opponent)return;
      cancelActiveDrag.current();
      selectView({kind:'versus',opponent});
      // Eye always keeps the new selected seat opposite, even if an Ally.
      requestAnimationFrame(()=>focusOpponent.current());
    };
    toggleRelationHandler.current=(targetSeat,choice)=>{
      const selected=viewRef.current;
      if(!isBattleView(selected.kind)||targetSeat===seatRef.current||
         !Number.isInteger(targetSeat)||targetSeat<0||targetSeat>=12)return;
      const next={...relationsRef.current};
      next[targetSeat]=toggleOpponentRelation(next[targetSeat]??null,choice);
      relationsRef.current=next;
      setRelations(next);
      if(selected.kind==='castle'){
        const foes=Array.from({length:12},(_,s)=>s)
          .filter(s=>s!==seatRef.current&&next[s]==='enemy');
        const previousEnemy=selected.castleSelectedEnemy??null;
        const validEnemy=previousEnemy!==null&&foes.includes(previousEnemy)
          ?previousEnemy:foes[0]??null;
        if(selected.castleMode==='focus'){
          let ally=selected.castleFocusedAlly??null;
          let enemy=selected.castleFocusedEnemy??null;
          // Moving a focused player from Shield to Sword (or vice versa)
          // transfers only that player's focus to the new side. Clearing
          // the role releases only that side; keep the other side focused.
          if(ally===targetSeat&&next[targetSeat]!=='ally')ally=null;
          if(enemy===targetSeat&&next[targetSeat]!=='enemy')enemy=null;
          if((selected.castleFocusedAlly===targetSeat||
              selected.castleFocusedEnemy===targetSeat)&&
             next[targetSeat]==='ally')ally=targetSeat;
          if((selected.castleFocusedAlly===targetSeat||
              selected.castleFocusedEnemy===targetSeat)&&
             next[targetSeat]==='enemy')enemy=targetSeat;
          if(ally===null&&enemy===null){
            const selectedAlly=nextCastleAllySeat(seatRef.current,
              lastCastleAlly.current,'right',next);
            lastCastleAlly.current=selectedAlly;
            selectView({kind:'castle',opponent:selectedAlly,
              castleSelectedEnemy:validEnemy,
              castleMode:preferredCastleMode.current});
          }else{
            const selectedAlly=nextCastleAllySeat(seatRef.current,
              ally??selected.opponent,'right',next);
            selectView({...selected,opponent:ally??selectedAlly,
              castleSelectedEnemy:enemy??validEnemy,
              castleFocusedAlly:ally,castleFocusedEnemy:enemy});
          }
        }else{
          const ally=nextCastleAllySeat(seatRef.current,selected.opponent,'right',next);
          lastCastleAlly.current=ally;
          if(selected.opponent!==ally||selected.castleSelectedEnemy!==validEnemy)
            selectView({...selected,opponent:ally,castleSelectedEnemy:validEnemy});
        }
      }
      // The clicked mat may relocate from one side to the other; keep
      // the locked camera framing every marked opponent and ally.
      requestAnimationFrame(()=>focusOpponent.current());
    };
    castleFocusHandler.current=targetSeat=>{
      const current=viewRef.current;
      if(current.kind!=='castle'||targetSeat===seatRef.current)return;
      const role=relationsRef.current[targetSeat];
      if(role!=='ally'&&role!=='enemy')return;
      if(current.castleMode==='focus'&&
        (role==='ally'?current.castleFocusedAlly:current.castleFocusedEnemy)===targetSeat)return;
      cancelActiveDrag.current();panPointer.current=null;
      // The chosen side alone becomes a full-sized single-player view.
      // The other side retains either its complete All grid or its own
      // previous focus; never replace an Ally focus with an Enemy focus.
      selectView({...current,castleMode:'focus',
        opponent:role==='ally'?targetSeat:current.opponent,
        castleSelectedEnemy:role==='enemy'?targetSeat:current.castleSelectedEnemy??null,
        castleFocusedAlly:role==='ally'?targetSeat:current.castleFocusedAlly??null,
        castleFocusedEnemy:role==='enemy'?targetSeat:current.castleFocusedEnemy??null});
      // Focus is neither Single nor All. The next Castle hold continues
      // from the remembered broad-mode toggle without a camera jump.
    };
    castleTapHandler.current=()=>{
      const mode=viewRef.current;
      if(mode.kind==='castle'){
        // Castle is a separate filter, not a change to Eye semantics.
        const restore=previousCastleView.current;
        if(restore.kind==='versus'&&restore.opponent!==null){
          selectView(restore);
          requestAnimationFrame(()=>focusOpponent.current());
        }else if(restore.kind==='self'){
          selectView(restore);
          requestAnimationFrame(()=>focusMyMat.current());
        }else{
          selectView({kind:'overview',opponent:null});
          resetCamera.current();
        }
      }else{
        previousCastleView.current=mode;
        cancelActiveDrag.current();
        const ally=nextCastleAllySeat(seatRef.current,lastCastleAlly.current,
          'right',relationsRef.current);
        lastCastleAlly.current=ally;
        const enemy=Array.from({length:12},(_,s)=>s)
          .find(s=>s!==seatRef.current&&relationsRef.current[s]==='enemy')??null;
        selectView({kind:'castle',opponent:ally,castleMode:preferredCastleMode.current,
          castleSelectedEnemy:enemy});
        requestAnimationFrame(()=>focusOpponent.current());
      }
    };
    castleHoldHandler.current=()=>{
      const current=viewRef.current;
      const wasCastle=current.kind==='castle';
      const toggleFrom=wasCastle&&current.castleMode!=='focus'
        ?current.castleMode??preferredCastleMode.current
        :preferredCastleMode.current;
      const nextMode:CastleMode=toggleFrom==='all'?'single':'all';
      preferredCastleMode.current=nextMode;
      const ally=nextCastleAllySeat(seatRef.current,
        wasCastle?current.castleFocusedAlly??current.opponent:lastCastleAlly.current,
        'right',relationsRef.current);
      const enemies=Array.from({length:12},(_,s)=>s)
        .filter(s=>s!==seatRef.current&&relationsRef.current[s]==='enemy');
      const candidateEnemy=wasCastle
        ?current.castleFocusedEnemy??current.castleSelectedEnemy??null:null;
      const enemy=candidateEnemy!==null&&enemies.includes(candidateEnemy)
        ?candidateEnemy:enemies[0]??null;
      lastCastleAlly.current=ally;
      if(!wasCastle)previousCastleView.current=current;
      cancelActiveDrag.current();
      // A Castle hold ALWAYS changes BOTH sides as one mode switch,
      // including when both sides were previously independently focused.
      // Any focus ends here; the new mode itself determines the visible
      // Ally and Enemy lineups and their arrow controls.
      selectView({kind:'castle',opponent:ally,castleMode:nextMode,
        castleSelectedEnemy:enemy,castleFocusedAlly:null,castleFocusedEnemy:null});
      // Mode switch uses the SAME camera and leaves our left mat still.
      if(!wasCastle)requestAnimationFrame(()=>focusOpponent.current());
    };
    eyeTapHandler.current=()=>{
      const mode=viewRef.current.kind;
      if(mode==='overview'){
        selectView({kind:'self',opponent:null});
        requestAnimationFrame(()=>focusMyMat.current());
      }else{
        selectView({kind:'overview',opponent:null});
        resetCamera.current();
      }
    };
    eyeHoldHandler.current=()=>{
      // A single hold always enters opponent targeting, even from an
      // existing matchup. A normal tap remains the overview/self toggle.
      cancelActiveDrag.current();
      selectView({kind:'targeting',opponent:null});
      resetCamera.current();
    };
    const onCardMenu=(target:EventTarget|null)=>target instanceof Element&&
      !!target.closest('.tcg-card-action-menu, .seneternal-coin-radial-layer, .seneternal-dice-selection, .seneternal-dice-engine-error, .seneternal-action-lcd, .card-radial-wheel, .seneternal-radial-overlay, .seneternal-card-tabs, .seneternal-full-card-peek, .seneternal-held-card, .seneternal-micro-hand-trigger, .seneternal-depth-trigger, .seneternal-stack-count, .seneternal-hand-lock, .seneternal-player-score');
    let eyePress:{id:number;x:number;y:number;held:boolean;timer:number}|null=null;
    const cancelEyePress=()=>{if(eyePress)window.clearTimeout(eyePress.timer);eyePress=null;};
    const eyeMove=(event:PointerEvent)=>{if(eyePress?.id===event.pointerId&&Math.hypot(event.clientX-eyePress.x,event.clientY-eyePress.y)>12&&!eyePress.held)cancelEyePress();};
    const eyeRelease=(event:PointerEvent)=>{
      if(eyePress?.id!==event.pointerId)return;
      const held=eyePress.held;cancelEyePress();
      if(event.type==='pointerup'&&!held)eyeTapHandler.current();
    };
    const selectOpponent=(event:PointerEvent)=>{
      if(heldPointer.current!==null||onCardMenu(event.target)||event.button!==0)return;
      const active=session.current,eye=eyeHitTarget.current;
      // Hit the visible physical die/coin, not its flattened ground point.
      // Claim the gesture before Pixi's empty-space camera route runs.
      const perspective=activeTableProjection(host);
      if(active&&perspective&&host.dataset.nativePresented==='true'&&event.target===active.app.canvas&&viewRef.current.kind!=='targeting'){
        const rect=tableCanvasRect(active.app.canvas),sx=rect.width/active.app.screen.width,sy=rect.height/active.app.screen.height;
        let best:{piece:Container;score:number;point:Point}|undefined;
        const hit=(piece:Container,z:number,radius:number,source=false)=>{
          if(piece.destroyed||!physicalPressHandlers.current.has(piece)||piece.eventMode==='none'||piece.eventMode==='auto')return;
          for(let p:Container|null=piece;p;p=p.parent)if(!p.visible||p.destroyed)return;
          if(source){const mat=piece.parent?.parent;if(!mat)return;const local=mat.toLocal(piece.toGlobal(new Point(0,0)));if(local.x<TCG_MAT_WIDTH/2+3)return;}
          const center=piece.toGlobal(new Point(0,0)),x=center.x*sx,y=center.y*sy,m=perspective.matrix3D;
          const w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.001)return;
          const p=projectTablePoint3D(perspective,x,y,z);if(!Number.isFinite(p.x+p.y))return;
          const pr=Math.max(...[[radius,0,0],[-radius,0,0],[0,radius,0],[0,-radius,0],[0,0,radius],[0,0,-radius]].map(([dx,dy,dz])=>{const q=projectTablePoint3D(perspective,x+dx,y+dy,z+dz);return Math.hypot(q.x-p.x,q.y-p.y);}));
          const distance=Math.hypot(event.clientX-rect.left-p.x,event.clientY-rect.top-p.y),reach=Math.max(event.pointerType==='touch'?23:14,Math.min(90,pr+8));
          if(distance>reach)return;
          const score=distance/reach;if(!best||score<best.score)best={piece,score,point:center};
        };
        for(const entry of staticDiceEntries.current){const piece=entry.piece;if(entry.drawerClosed||entry.live)continue;const center=piece.toGlobal(new Point(0,0)),edge=piece.toGlobal(new Point(1,0)),scale=Math.hypot((edge.x-center.x)*sx,(edge.y-center.y)*sy),r=dieContactRadius(entry.sides)*(entry.source?DICE_SOURCE_RACK_SCALE:1)*scale;
          hit(piece,(entry.altitude??dieContactRadius(entry.sides))*(entry.source?DICE_SOURCE_RACK_SCALE:1)*scale+(entry.source?2.5:entry.restingSurface??3.2)*scale,r,!!entry.source);}
        for(const [id,piece] of visuals.current){const obj=currentState.current.objects.find(o=>o.id===id);if(obj?.tokenCoin)hit(piece,getNativeAssetHeight(piece),projectedRadius(piece,sx,sy));}
        for(const piece of drawerCoinNodes(active.board))hit(piece,getNativeAssetHeight(piece),projectedRadius(piece,sx,sy),true);
        if(best){cancelMatSettle();interruptFocus();panPointer.current=null;host.classList.remove('is-panning');event.preventDefault();event.stopImmediatePropagation();const {piece,point}=best;physicalPressHandlers.current.get(piece)?.({button:event.button,pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,timeStamp:event.timeStamp,global:point,stopPropagation:()=>{}});controlPointer.current=event.pointerId;return;}
      }
      if(active&&eye&&!eye.destroyed&&eye.visible&&eye.eventMode!=='none'&&event.target===active.app.canvas){
        const point=eye.toLocal(tableStagePoint(active.app,event.clientX,event.clientY));
        if(eye.hitArea?.contains(point.x,point.y)){
          event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
          cancelEyePress();
          const press={id:event.pointerId,x:event.clientX,y:event.clientY,held:false,timer:0};
          eyePress=press;press.timer=window.setTimeout(()=>{if(eyePress===press){press.held=true;eyeHoldHandler.current();}},250);
          return;
        }
      }
      if(viewRef.current.kind!=='targeting'){
        // Capture a visible table card before Pixi render-layer hit testing
        // or empty-space camera handling. Use the actual painted artwork.
        if(!active||event.target!==active.app.canvas||(!handHoldViewRef.current&&!activeTableProjection(host))||currentKind.current!=='tcg')return;
        const rect=tableCanvasRect(active.app.canvas);
        if(rect.width<=0||rect.height<=0)return;
        let point=tableStagePoint(active.app,event.clientX,event.clientY);
        let id:string|undefined;
        const perspective=activeTableProjection(host);
        if(perspective&&host.dataset.nativePresented==='true'){
         let nearest=Infinity;
         for(const [candidate,piece] of visuals.current){
          if(!cardPressHandlers.current.has(candidate)||piece.destroyed||!piece.visible||!piece.parent)continue;
          const z=getNativeAssetHeight(piece),p=unprojectTableHeight(perspective,event.clientX-rect.left,event.clientY-rect.top,z);
          if(!Number.isFinite(p.x+p.y))continue;
          const stagePoint=new Point(p.x*active.app.screen.width/rect.width,p.y*active.app.screen.height/rect.height),local=piece.toLocal(stagePoint,active.app.stage),m=perspective.matrix3D;
          const depth=m[3]*p.x+m[7]*p.y+m[11]*z+m[15];
          if(Math.abs(local.x)<=31&&Math.abs(local.y)<=44&&depth>0&&depth<nearest){nearest=depth;id=candidate;point=stagePoint;}
         }
        }
        const images=Array.from(host.querySelectorAll<HTMLImageElement>('img[data-game-card-id]')).reverse();
        const localPointer=tableLocalPointer(host,event.clientX,event.clientY);
        for(const img of images){
          if(id||perspective)break;
          const candidate=img.dataset.gameCardId;
          if(!candidate||img.style.display==='none'||!img.style.transform||!visuals.current.has(candidate))continue;
          const b=img.getBoundingClientRect();
          if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)continue;
          const local=new DOMMatrixReadOnly(img.style.transform).inverse().transformPoint(new DOMPoint(localPointer.x-img.offsetLeft,localPointer.y-img.offsetTop));
          if(local.x>=0&&local.y>=0&&local.x<=img.offsetWidth&&local.y<=img.offsetHeight){id=candidate;break;}
        }
        if(!id&&!perspective){
          for(const [candidate,piece] of Array.from(visuals.current.entries()).reverse()){
            if(!cardPressHandlers.current.has(candidate)||piece.destroyed||!piece.visible||!piece.parent)continue;
            const local=piece.toLocal(point,active.app.stage);
            if(Math.abs(local.x)<=31&&Math.abs(local.y)<=44){id=candidate;break;}
          }
        }
        const press=id?cardPressHandlers.current.get(id):undefined;
        if(!press)return;
        cancelMatSettle();interruptFocus();
        if(wheelSettleTimer!==null){window.clearTimeout(wheelSettleTimer);wheelSettleTimer=null;}
        event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
        press({button:event.button,pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,timeStamp:event.timeStamp,global:point,stopPropagation:()=>{}});
        return;
      }
      const current=session.current;
      if(!current)return;
      const rect=tableCanvasRect(current.app.canvas);
      if(rect.width<=0||rect.height<=0)return;
      const point=tableStagePoint(current.app,event.clientX,event.clientY);
      const local=current.board.toLocal(point,current.app.stage);
      const target=opponentAtTablePoint(local.x,local.y,seatRef.current);
      if(target===null)return;
      // Capture before Pixi gets pointerdown: cards and other objects
      // cannot steal a click intended to select the opponent's mat.
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      cancelActiveDrag.current();panPointer.current=null;
      selectView({kind:'versus',opponent:target});
      requestAnimationFrame(()=>focusOpponent.current());
    };
    const zoomAt=(x:number,y:number,ratio:number)=>{
      const current=session.current;if(!current||!Number.isFinite(ratio)||ratio<=0)return;
      // Keep the opponent lens fixed, but allow magnification of its world.
      interruptFocus();
      const {scene}=current,c=camera.current;
      const kind=viewRef.current.kind;
      // Self and single-opponent focus are camera presets, not zoom locks.
      // Only the independent Castle layout retains its dedicated fit floor.
      const minimum=kind==='versus'?battleBaseScale(host.clientHeight,TCG_MAT_HEIGHT)/Math.min(host.clientWidth/(TABLE_VIEW_RADIUS*2),host.clientHeight/(TABLE_VIEW_RADIUS*2)):isBattleView(kind)?battleMinZoom.current*.65:MIN_TABLE_ZOOM;
      const before=c.zoom;
      if(ratio<1){
        cancelMatSettle();
        // Do not magnetically snap a deliberate outward gesture back to
        // the focus preset after the wheel/pinch has stopped.
        cameraSight=null;
        if(kind==='self'&&before*ratio<=MIN_TABLE_ZOOM){
          selectView({kind:'overview',opponent:null});
          Object.assign(c,{zoom:MIN_TABLE_ZOOM,panX:0,panY:0});
          updateView.current();return;
        }
      }
      const after=Math.min(kind==='versus'?Math.max(48,minimum*4):48,Math.max(minimum,before*ratio));
      if(after===before)return;
      const localX=(x-scene.x)/scene.scale.x;
      const localY=(y-scene.y)/scene.scale.y;
      c.zoom=after;
      const fit=Math.min(host.clientWidth/(TABLE_VIEW_RADIUS*2),
        host.clientHeight/(TABLE_VIEW_RADIUS*2));
      const newScale=fit*after;
      c.panX=x-localX*newScale-(host.clientWidth/2-BOARD_CENTER*newScale);
      c.panY=y-localY*newScale-(host.clientHeight/2-BOARD_CENTER*newScale);
      cancelMatSettle();cameraSight=null;
      updateView.current();
    };
    const pan=(dx:number,dy:number,fromPinch=false)=>{
      if(!fromPinch)cancelMatSettle();
      interruptFocus();
      camera.current.panX+=dx;camera.current.panY+=dy;
      updateView.current();
    };
    const wheel=(event:WheelEvent,overScoreCounter=false)=>{
      if(suspendedRef.current)return;
      if(heldPointer.current!==null){event.preventDefault();return;}
      // Action tray owns its own scroll; never zoom or pan the table
      // while scrolling the tray on a touchpad or with a mouse wheel.
      if(!overScoreCounter&&onCardMenu(event.target))return;
      event.preventDefault();
      // Shift-scroll pans in every view; scroll/pinch zooms from the fitted minimum.
      const bounds=host.getBoundingClientRect();
      const hasPointer=Number.isFinite(event.clientX+event.clientY)&&event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom;
      const sx=hasPointer?event.clientX-bounds.left:bounds.width/2,sy=hasPointer?event.clientY-bounds.top:bounds.height/2;
      const point=coordinates({clientX:bounds.left+sx,clientY:bounds.top+sy});
      const factor=event.deltaMode===1?16:event.deltaMode===2?host.clientHeight:1;
      if(event.shiftKey&&!event.ctrlKey){
        if(host.dataset.lockedBattle==='true'&&viewRef.current.kind!=='versus')return;
        if(activeTableProjection(host)&&host.dataset.lockedBattle!=='true'){host.dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{panX:-event.deltaX*factor,panY:-event.deltaY*factor}}));return;}
        pan(-event.deltaY*factor,-event.deltaX*factor);
      }else{
        // Standard mouse wheel, high-resolution touchpad two-finger scroll,
        // and browser touchpad pinch (ctrlKey wheel) use the same camera.
        const ratio=Math.exp(-event.deltaY*factor*(event.ctrlKey?.009:.0018));
        if(activeTableProjection(host)&&host.dataset.lockedBattle!=='true'){cancelMatSettle();host.dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{ratio,x:sx,y:sy}}));return;}
        zoomAt(point.x,point.y,ratio);
      }
      // Wheel/trackpad have no pointer-up: settle only after input stops.
      if(wheelSettleTimer!==null)window.clearTimeout(wheelSettleTimer);
      wheelSettleTimer=window.setTimeout(()=>{
        wheelSettleTimer=null;
      },210);
    };
    // Track completed, stationary mouse clicks, not DOM dblclick targets:
    // camera panning captures the pointer on the host between down and up.
    let focusPress:{id:number;seat:number;x:number;y:number;at:number}|null=null;
    let lastFocusClick:{seat:number;x:number;y:number;at:number}|null=null;
    const focusSeatAt=(event:PointerEvent):number|null=>{
      const current=session.current;
      if(!current||event.target!==current.app.canvas||currentKind.current!=='tcg'||viewRef.current.kind==='targeting')return null;
      if(drag.current||dicePointer.current||rerollPointer.current||tokenDrag.current||heldPointer.current!==null||controlPointer.current===event.pointerId||activeBookPointer===event.pointerId)return null;
      const rect=tableCanvasRect(current.app.canvas);
      if(rect.width<=0||rect.height<=0)return null;
      const point=tableStagePoint(current.app,event.clientX,event.clientY);
      // Opponent cards and locked pieces may not claim a drag. They still
      // occupy the surface and must never count as empty felt.
      for(const piece of visuals.current.values()){
        if(piece.destroyed||!piece.visible||!piece.parent)continue;
        const local=piece.toLocal(point,current.app.stage);
        if(piece.hitArea?.contains(local.x,local.y))return null;
        if(!piece.hitArea){const bounds=piece.getLocalBounds();if(local.x>=bounds.minX&&local.x<=bounds.maxX&&local.y>=bounds.minY&&local.y<=bounds.maxY)return null;}
      }
      const layers=duelLayers.current;
      const seats=layers?[...layers.keys()]:Array.from({length:12},(_,i)=>i);
      for(const seat of seats){
        const at=(layers?.get(seat)??current.board).toLocal(point,current.app.stage);
        const local=tcgMatLocal(at.x,at.y,seat);
        if(Math.abs(local.x)<=TCG_MAT_WIDTH/2&&Math.abs(local.y)<=TCG_MAT_HEIGHT/2)return seat;
      }
      if(!layers){
        const at=current.board.toLocal(point,current.app.stage);
        for(const seat of seats){
          const theta=seat*Math.PI/6-Math.PI/2;
          const dx=at.x-(BOARD_CENTER+(TABLE_APOTHEM+34)*Math.cos(theta)),dy=at.y-(BOARD_CENTER+(TABLE_APOTHEM+34)*Math.sin(theta));
          const angle=playerSeatRotation(seat);
          if(Math.abs(dx*Math.cos(angle)+dy*Math.sin(angle))<=78&&Math.abs(-dx*Math.sin(angle)+dy*Math.cos(angle))<=25)return seat;
        }
      }
      return null;
    };
    const focusSeat=(seat:number)=>{
      cancelMatSettle();interruptFocus();cancelActiveDrag.current();
      if(wheelSettleTimer!==null){window.clearTimeout(wheelSettleTimer);wheelSettleTimer=null;}
      panPointer.current=null;pointers.current.clear();host.classList.remove('is-panning');
      lastTap.current=null;
      const current=viewRef.current;
      // Repeating the same empty-mat gesture toggles its focus off.
      // A different seat still selects that specific player as opponent.
      if((current.kind==='self'&&seat===seatRef.current)||
        (current.kind==='versus'&&seat===current.opponent)){
        selectView({kind:'overview',opponent:null});
        resetCamera.current();return;
      }
      if(seat===seatRef.current){
        selectView({kind:'self',opponent:null});
        requestAnimationFrame(()=>focusMyMat.current());
      }else{
        selectView({kind:'versus',opponent:seat});
        requestAnimationFrame(()=>focusOpponent.current());
      }
    };
    const down=(event:PointerEvent)=>{
      focusPress=null;
      if(event.button===0&&event.pointerType==='mouse'){
        const seat=focusSeatAt(event);
        if(seat!==null)focusPress={id:event.pointerId,seat,x:event.clientX,y:event.clientY,at:event.timeStamp};
        else lastFocusClick=null;
      }
      // Native host listeners run before React's delegated pointerdown.
      // A DOM hand card is a game piece, never an empty camera surface.
      if(event.target instanceof Element&&event.target.closest('.seneternal-held-card')){
        cancelMatSettle();interruptFocus();
        panPointer.current=null;pointers.current.clear();host.classList.remove('is-panning');
        if(wheelSettleTimer!==null){window.clearTimeout(wheelSettleTimer);wheelSettleTimer=null;}
        return;
      }
      if(heldPointer.current!==null)return;
      if(activeBookPointer===event.pointerId)return; // Book dragging never pans or clears the table.
      if(onCardMenu(event.target))return; // Menu taps never initiate tabletop pan.
      if(controlPointer.current===event.pointerId)return; // Controls must not clear selection or interrupt their own gesture.
      cancelMatSettle();interruptFocus();
      // A click anywhere else on the tabletop discards a pending roll.
      // Pixi receives source-die pointerdown first and marks dicePointer,
      // so tapping another die adds to the queue rather than clearing it.
      if(event.button===0&&dicePointer.current?.pointerId!==event.pointerId)
        clearDiceQueueRef.current();
      // Pixi targets live on the canvas. A selected card's pointerdown
      // sets drag.current before this host handler executes: it must not
      // be misclassified as an empty-space click.
      if(event.button===0&&event.target===session.current?.app.canvas&&
        !drag.current&&controlPointer.current!==event.pointerId){
        setGestureMenu(null);
        if(radialOpen.current&&Date.now()-radialOpenedAt.current>450)setRadialWheel(null);
        if(selectedSet.current.size||selectedRef.current!==null){
          selectedSet.current.clear();
          setSelectedIds([]);
          selectedRef.current=null;
          callbacks.current.onSelect(null);
          lastTap.current=null;
        }
      }
      // Matchup perspective is locked. Card, drawer and die handlers above
      // still own their pointer gestures; empty space never pans the board.
      if(viewRef.current.kind==='castle'&&host.dataset.lockedBattle==='true')return;
      // All modes track touch pointers, including Castle/Eye views.
      // A second finger always cancels any pending card move or stack
      // hold before the two touches can be mistaken for two card drags.
      if(event.pointerType==='touch'){
        pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if(pointers.current.size>=2){
          cancelActiveDrag.current();
          panPointer.current=null;
          lastTap.current=null;
          if(snapHighlight.current&&!snapHighlight.current.destroyed)snapHighlight.current.clear();
          host.classList.remove('is-panning');
        }
      }
      // Pixi's piece pointerdown is dispatched on the canvas before this
      // bubbling handler. Its active object drag takes priority over panning.
      if(drag.current?.pointerId===event.pointerId||controlPointer.current===event.pointerId)return;
      if(event.pointerType==='touch'){
        if(pointers.current.size===1){
          panPointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
        }
      }else if(event.button===0||event.button===1){
        // Left-button drag over any empty felt OR surrounding view moves the
        // camera intuitively. Middle mouse also works as a shortcut.
        if(event.button===1)event.preventDefault();
        panPointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
      }
      if(panPointer.current?.id===event.pointerId){
        host.classList.add('is-panning');
        // Keep receiving moves after the pointer leaves the canvas.
        try{host.setPointerCapture(event.pointerId);}catch{/* Some devices reject capture. */}
      }
    };
    const move=(event:PointerEvent)=>{
      if(focusPress?.id===event.pointerId&&Math.hypot(event.clientX-focusPress.x,event.clientY-focusPress.y)>5){focusPress=null;lastFocusClick=null;}
      if(heldPointer.current!==null||activeBookPointer===event.pointerId)return;
      const touches=pointers.current;
      if(event.pointerType==='touch'&&touches.has(event.pointerId)){
        const old=[...touches.values()];
        touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if(touches.size>=2){
          const now=[...touches.values()];
          const [a,b]=old,[c,d]=now;
          const oldCenter={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
          const newCenter={x:(c.x+d.x)/2,y:(c.y+d.y)/2};
          const oldDistance=Math.hypot(a.x-b.x,a.y-b.y);
          const newDistance=Math.hypot(c.x-d.x,c.y-d.y);
          const target=coordinates({clientX:oldCenter.x,clientY:oldCenter.y});
          if(oldDistance>5&&newDistance>5){const ratio=newDistance/oldDistance;if(activeTableProjection(host)&&host.dataset.lockedBattle!=='true'){if(Math.abs(ratio-1)>.003)host.dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{ratio}}));}else zoomAt(target.x,target.y,ratio);}
          const start=tableLocalPointer(host,oldCenter.x,oldCenter.y),end=tableLocalPointer(host,newCenter.x,newCenter.y);
          pan(end.x-start.x,end.y-start.y,true);
          return;
        }
      }
      const active=panPointer.current;
      if(!active||active.id!==event.pointerId)return;
      if(drag.current?.pointerId===event.pointerId||dicePointer.current?.pointerId===event.pointerId||rerollPointer.current?.pointerId===event.pointerId||tokenDrag.current?.pointerId===event.pointerId||controlPointer.current===event.pointerId)return;
      // Translation exactly follows the user's pointer in screen pixels.
      // Since it changes only the view transform, card positions are intact.
      const from=tableLocalPointer(host,active.x,active.y),to=tableLocalPointer(host,event.clientX,event.clientY);
      const dx=to.x-from.x,dy=to.y-from.y;
      const screenDx=event.clientX-active.x,screenDy=event.clientY-active.y;
      active.x=event.clientX;active.y=event.clientY;
      if(activeTableProjection(host)&&host.dataset.lockedBattle!=='true'){if(screenDx||screenDy)host.dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{dx:screenDx,dy:screenDy}}));}else if(dx||dy)pan(dx,dy);
    };
    const up=(event:PointerEvent)=>{
      let requestedSeat:number|null=null;
      if(focusPress?.id===event.pointerId){
        const press=focusPress;focusPress=null;
        const result=completeMatFocusClick(press,lastFocusClick,event);
        requestedSeat=result.requestedSeat;lastFocusClick=result.last;
      }
      if(heldPointer.current===event.pointerId)return;
      if(controlPointer.current===event.pointerId)controlPointer.current=null;
      pointers.current.delete(event.pointerId);
      if(panPointer.current?.id===event.pointerId){
        panPointer.current=null;
        host.classList.remove('is-panning');
        if(!activeTableProjection(host)&&requestedSeat===null&&pointers.current.size===0)maybeSettleToSight();
      }
      if(host.hasPointerCapture(event.pointerId)){
        try{host.releasePointerCapture(event.pointerId);}catch{/* Capture already released. */}
      }
      if(requestedSeat!==null)focusSeat(requestedSeat);
    };
    const blur=()=>{
      focusPress=null;lastFocusClick=null;
      cancelMatSettle();interruptFocus();
      if(wheelSettleTimer!==null){window.clearTimeout(wheelSettleTimer);wheelSettleTimer=null;}
      panPointer.current=null;
      pointers.current.clear();
      host.classList.remove('is-panning');
    };
    const reset=()=>{selectView({kind:'overview',opponent:null});resetCamera.current();};
    const key=(event:KeyboardEvent)=>{
      if(suspendedRef.current)return;
      if(heldPointer.current!==null){if(event.key==='Escape'){handPointerCleanup.current();cancelActiveDrag.current();}return;}
      if(event.key==='Escape'){setCoinMenu(null);setCoinColorsOpen(false);setGestureMenu(null);setRadialWheel(null);setCardPeek(null);setRevealIds([]);updateSelection([]);lastTap.current=null;}
      const target=event.target;
      if(target instanceof HTMLElement&&target.closest('input,textarea,select,[contenteditable="true"]'))return;
      if(currentKind.current==='tcg'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
        const key=event.key.toLowerCase();
        if(key==='d'){event.preventDefault();callbacks.current.onDrawMat();return;}
        const card=currentState.current.objects.find(o=>o.id===selectedRef.current&&o.kind==='card');
        if(card&&(key==='t'||key==='f')){
          event.preventDefault();callbacks.current.onCardAction(card.id,key==='t'?'tap':'flip');return;
        }
      }
      if(isBattleView(viewRef.current.kind)&&host.dataset.lockedBattle==='true'&&['0','+','=','-'].includes(event.key)){event.preventDefault();if(event.key==='0')focusOpponent.current();else{const b=host.getBoundingClientRect(),p=coordinates({clientX:b.left+b.width/2,clientY:b.top+b.height/2});zoomAt(p.x,p.y,event.key==='-'?1/1.25:1.25);}return;}
      // Single-opponent focus shares the ordinary zoom and reset controls.
      // Castle is a separate multi-mat layout and keeps its fitted floor.
      if(viewRef.current.kind==='castle'){
        if(event.key==='0'){event.preventDefault();return;}
        if(event.key==='+'||event.key==='='){
          event.preventDefault();
          zoomAt(host.clientWidth/2,host.clientHeight/2,1.25);
        }
        if(event.key==='-'){
          event.preventDefault();
          zoomAt(host.clientWidth/2,host.clientHeight/2,1/1.25);
        }
        return;
      }
      if(activeTableProjection(host)){
        if(event.key==='0'){event.preventDefault();return;}
        if(event.key==='+'||event.key==='='||event.key==='-'){event.preventDefault();host.dispatchEvent(new CustomEvent('seneternal-perspective-gesture',{detail:{ratio:event.key==='-'?1/1.25:1.25}}));return;}
      }
      if(event.key==='0'){reset();}
      if(event.key==='+'||event.key==='='){event.preventDefault();zoomAt(host.clientWidth/2,host.clientHeight/2,1.25);}
      if(event.key==='-'){event.preventDefault();zoomAt(host.clientWidth/2,host.clientHeight/2,1/1.25);}
    };
    const cancelCameraInput=()=>{cancelActiveDrag.current();handPointerCleanup.current();panPointer.current=null;pointers.current.clear();host.classList.remove('is-panning');cancelMatSettle();interruptFocus();};
    host.addEventListener('seneternal-camera-cancel-input',cancelCameraInput);
    // PlayerScoreCounters is portaled into mount.current (the Pixi host),
    // not its parent. The ordinary menu guard deliberately excludes score
    // controls from pointer panning, but their non-scrollable surfaces must
    // still route wheel gestures to the same camera as the tabletop.
    const hostWheel=(event:WheelEvent)=>{
      const target=event.target;
      const overScoreCounter=target instanceof Element&&!!target.closest('.seneternal-score-layer .seneternal-player-score');
      wheel(event,overScoreCounter);
    };
    host.addEventListener('wheel',hostWheel,{capture:true,passive:false});
    host.addEventListener('pointerdown',selectOpponent,true);
    window.addEventListener('pointermove',eyeMove,true);
    window.addEventListener('pointerup',eyeRelease,true);
    window.addEventListener('pointercancel',eyeRelease,true);
    window.addEventListener('blur',cancelEyePress);
    host.addEventListener('pointerdown',down);
    host.addEventListener('contextmenu',preventMenu);
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
    window.addEventListener('blur',blur);
    window.addEventListener('keydown',key);
    function preventMenu(event:MouseEvent){event.preventDefault();}
    return()=>{
      if(wheelSettleTimer!==null)window.clearTimeout(wheelSettleTimer);
      cancelMatSettle();interruptFocus();focusMyMat.current=()=>{};focusOpponent.current=()=>{};resetCamera.current=()=>{};eyeTapHandler.current=()=>{};eyeHoldHandler.current=()=>{};castleTapHandler.current=()=>{};castleHoldHandler.current=()=>{};castleFocusHandler.current=()=>{};cycleOpponentHandler.current=()=>{};toggleRelationHandler.current=()=>{};
      host.removeEventListener('seneternal-camera-cancel-input',cancelCameraInput);
      host.removeEventListener('wheel',hostWheel,true);
      host.removeEventListener('pointerdown',selectOpponent,true);
      cancelEyePress();window.removeEventListener('pointermove',eyeMove,true);window.removeEventListener('pointerup',eyeRelease,true);window.removeEventListener('pointercancel',eyeRelease,true);window.removeEventListener('blur',cancelEyePress);
      host.removeEventListener('pointerdown',down);
      host.removeEventListener('contextmenu',preventMenu);
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      window.removeEventListener('blur',blur);
      window.removeEventListener('keydown',key);
    };
  },[]);
  // The hand is a projection of the same authoritative card objects, not
  // a second deck or an independent interaction system. The shared native
  // pointer router above owns move/release/cancel for both representations.
  const beginHeldHandDrag=(event:PointerEvent,id:string)=>{
    if(event.button!==0||readonly||!session.current||heldPointer.current!==null)return;
    const object=currentState.current.objects.find(o=>o.id===id);
    if(!object||object.zone!=='HAND'||object.locked||
       (object.owner&&object.owner!==actorId&&object.owner!=='local'))return;
    event.preventDefault();event.stopPropagation();
    handPointerCleanup.current();cancelActiveDrag.current();
    const pointerId=event.pointerId;
    claimCardPointer(pointerId);
    if(mount.current)mount.current.dataset.handPointer=id;
    const startX=event.clientX,startY=event.clientY;
    let moved=false,inspecting=false,done=false;
    const motionId=crypto.randomUUID();let motionSeq=0;
    const timer=window.setTimeout(()=>{
      if(done||moved)return;
      inspecting=true;openPeek(id);
    },cardViewHoldMs);
    const clear=()=>{
      if(done)return;
      done=true;window.clearTimeout(timer);
      if(handGesture.current?.pointerId===pointerId)handGesture.current=null;
      releaseCardPointer(pointerId);
      if(mount.current)delete mount.current.dataset.handPointer;
      handPointerCleanup.current=()=>{};
      mount.current?.classList.remove('is-hand-drop-target');
      setHeldHandDrag(null);clearPlacementGuide.current();
      if(motionSeq)motionCallback.current?.({id:motionId,seq:++motionSeq,kind:'stop'});
      if(inspecting&&tablePrefsRef.current.controlMode!=='card'){cardPeekRef.current=null;setCardPeek(null);setPeekIds([]);}
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==pointerId||done)return;
      e.preventDefault();
      const host=mount.current?.getBoundingClientRect();if(!host)return;
      heldGhostPoint.current={x:e.clientX-host.left,y:e.clientY-host.top};
      if(!moved&&Math.hypot(e.clientX-startX,e.clientY-startY)>2){
        moved=true;window.clearTimeout(timer);
        if(inspecting){inspecting=false;cardPeekRef.current=null;setCardPeek(null);setPeekIds([]);}
        setHeldHandDrag({id,x:e.clientX,y:e.clientY});restartSelectionIdle.current();
      }
      if(moved&&heldGhostNode.current){const p=heldGhostPoint.current;heldGhostNode.current.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%)';}
      if(moved){
        const destination=cardDropDestination(e.clientX,e.clientY,'hand');
        const world=destination?.kind==='table'?destination.world:destination?.kind==='hand'
          ?tcgMatWorld((Math.max(0,Math.min(1,heldGhostPoint.current.x/Math.max(1,host.width)))-.5)*(TCG_MAT_WIDTH-TCG_MAT.cardWidth),TCG_MAT_HEIGHT/2+45,seatRef.current):null;
        if(world)motionCallback.current?.({id:motionId,seq:++motionSeq,kind:'drag',items:[{id,x:Math.max(0,Math.min(BOARD_W,world.x)),y:Math.max(0,Math.min(BOARD_W,world.y))}]});
        const deckTarget=destination?.kind==='hand'?null:deckDropAt(e.clientX,e.clientY,[id]);
        if(deckTarget){mount.current?.classList.remove('is-hand-drop-target');clearPlacementGuide.current();paintDeckDrop(deckTarget);return;}
        mount.current?.classList.toggle('is-hand-drop-target',destination?.kind==='hand');
        const current=session.current;
        if(destination?.kind==='table'&&current)showPlacementGuide.current(id,destination.world.x,destination.world.y,duelLayers.current?.get(seatRef.current)??current.board);
        else clearPlacementGuide.current();
      }
    };
    const finish=(e:PointerEvent)=>{
      if(e.pointerId!==pointerId||done)return;
      e.preventDefault();
      if(!moved&&Math.hypot(e.clientX-startX,e.clientY-startY)>2)move(e);
      if(moved){
        const destination=cardDropDestination(e.clientX,e.clientY,'hand');
        const deckTarget=destination?.kind==='hand'?null:deckDropAt(e.clientX,e.clientY,[id]);
        clear();
        if(deckTarget){callbacks.current.onMoveToDeck([id],deckTarget.bottom);updateSelection([]);callbacks.current.onSelect(null);return;}
        if(destination?.kind==='hand'){placeHeldCards([id],e.clientX);return;}
        if(destination?.kind!=='table')return;
        const world=destination.world;
        recentLocalDrops.current.add(id);
        callbacks.current.onMove(id,world.x,world.y);
        updateSelection([id]);callbacks.current.onSelect(id);
        return;
      }
      clear();
      if(!inspecting){
        updateSelection(selectedSet.current.has(id)
          ?[...selectedSet.current].filter(other=>other!==id)
          :[...selectedSet.current,id]);
        callbacks.current.onSelect(id);
      }
    };
    handGesture.current={pointerId,move,finish,cancel:clear};
    handPointerCleanup.current=clear;
  };
  // Native capture owns the complete hand gesture. React's delegated
  // pointerdown can race a hover portal, a coverage update, or native
  // pointer capture immediately following a previous card's release.
  const handPressRef=useRef(beginHeldHandDrag);handPressRef.current=beginHeldHandDrag;
  useEffect(()=>{
    const host=mount.current;if(!host)return;
    const press=(event:PointerEvent)=>{
      const card=event.target instanceof Element?event.target.closest<HTMLElement>('.seneternal-held-card'):null;
      if(!card||!host.contains(card)||handMicroRef.current||handFlightRunning.current)return;
      const id=card.dataset.gameCardId;if(!id)return;
      setHandHover(null);handPressRef.current(event,id);
    };
    host.addEventListener('pointerdown',press,true);
    return()=>host.removeEventListener('pointerdown',press,true);
  },[]);
  useEffect(()=>{handPointerCleanup.current();cancelActiveDrag.current();setRadialWheel(null);setGestureMenu(null);setCardPeek(null);cardPeekRef.current=null;setPeekIds([]);wheelPointer.current=null;lastTap.current=null;setRevealIds([]);opponentPeekCleanup.current();},[tableControlPrefs.controlMode]);
  useEffect(()=>{if(!ready||tableControlPrefs.controlMode!=='card'||!viewRequest)return;if(viewRequest.kind==='me'){selectView({kind:'self',opponent:null});requestAnimationFrame(()=>focusMyMat.current());}else if(viewRequest.kind==='single')eyeHoldHandler.current();else if(viewRef.current.kind!=='castle')castleTapHandler.current();else if(viewRef.current.castleMode!=='all')castleHoldHandler.current();},[viewRequest,ready,tableControlPrefs.controlMode]);
  useEffect(()=>{if(!handHoldView||readonly)handPointerCleanup.current();},[handHoldView,readonly]);
  const authoritativeHeldCards=handHoldView&&state.kind==='tcg'
    ?state.objects.filter(o=>o.kind==='card'&&o.zone==='HAND'&&
      (o.matSeat===seat||o.owner===actorId)&&
      (!o.owner||o.owner===actorId||o.owner==='local'))
      .sort((a,b)=>tcgMatLocal(a.x,a.y,seat).x-
        tcgMatLocal(b.x,b.y,seat).x||a.order-b.order||a.id.localeCompare(b.id))
    :[];
  const receiptKey=JSON.stringify([state.roomId,actorId,seat,handHoldView,readonly]);
  const observed=receiptScope.current===receiptKey?receivedHandIds.current:null;
  const arriving=observed?authoritativeHeldCards.filter(c=>!observed.has(c.id)).map(c=>c.id):[];
  const deferArrival=microActive||handFlightRunning.current||previousMicroMode.current;
  const deferredIds=new Set(observed?queuedHandIds.current:[]);
  if(deferArrival)for(const id of arriving)deferredIds.add(id);
  const localHeldCards=authoritativeHeldCards.filter(c=>!deferredIds.has(c.id));
  // This is the single receive path for DRAW, reserve draws, menu actions,
  // remote commands, undo/redo and tabletop-to-hand transfers. State is
  // authoritative immediately; only the local visual arrival is queued.
  useLayoutEffect(()=>{
    if(receiptScope.current!==receiptKey){
      receiptScope.current=receiptKey;receivedHandIds.current=new Set(authoritativeHeldCards.map(c=>c.id));
      queuedHandIds.current.clear();setIncomingHandIds([]);return;
    }
    const ids=new Set(authoritativeHeldCards.map(c=>c.id));
    const added=[...ids].filter(id=>!receivedHandIds.current?.has(id));
    receivedHandIds.current=ids;
    for(const id of queuedHandIds.current)if(!ids.has(id))queuedHandIds.current.delete(id);
    if(!added.length||readonly)return;
    setIncomingHandIds(prior=>[...new Set([...prior.filter(id=>ids.has(id)),...added])]);
    if(deferArrival){
      for(const id of added)queuedHandIds.current.add(id);
      // Capture existing card poses before changing micro mode. Newly
      // received cards are not mounted until the expansion lands.
      if(microActive)handIdleActions.current.expand();
    }else handIdleActions.current.arm();
    if(heldHandPrefs.idleDepth===100)setDeepHandRevealed(true);
  },[state,receiptKey,microActive,readonly,heldHandPrefs.idleDepth]);
  const handWidth=mount.current?.clientWidth||viewport.width;
  const handCardWidth=heldCardWidth(viewport.width,viewport.height);
  const currentAnchors=anchorsForHand();
  const resolvedHandAnchors=fillHandAnchors(localHeldCards.map(card=>card.id),currentAnchors,handWidth,handCardWidth);
  const heldLayout=layoutHeldHand(resolvedHandAnchors,handWidth,handCardWidth);
  const microGeometry=microHandGeometry(heldLayout.length,handCardWidth,heldHandPrefs.microSize/100,handWidth);
  const cardHeight=viewport.height<=570?122:Math.min(164,Math.max(116,viewport.width*.149));
  const fullyTucked=heldHandPrefs.idleDepth===100;
  const toggleHandPin=()=>{
    if(!microEnabled||handMicroRef.current||handFlightRunning.current||queuedHandIds.current.size)return;
    const next=!handPinnedRef.current;
    if(!next){
      captureHandFlight();manualMicroReturn.current=true;
      setDeepHandRevealed(false);setMicroCollapsed(true);handMicroRef.current=true;
    }else{setMicroCollapsed(false);handMicroRef.current=false;}
    handPinnedRef.current=next;setHandPinned(next);
    try{localStorage.setItem('seneternal.held-hand.pinned.v1',String(next));}catch{/* The in-memory pin remains usable. */}
    handIdleActions.current.arm();
  };
  // The lock is behind the cards, not an overlay on them. If even one
  // transformed card intersects the small lock footprint, hide the
  // entire control (including its hit target), not only the covered pixels.
  // Recheck during brief CSS positioning transitions, then stop polling.
  const syncHandLockCoverage=()=>{
    const lock=handLockNode.current;
    const hand=lock?.closest('.seneternal-held-hand');
    if(!lock||!hand)return;
    const box=lock.getBoundingClientRect();
    const covered=Array.from(hand.querySelectorAll<HTMLElement>('.seneternal-held-card')).some(card=>{
      if(card.classList.contains('is-dragging'))return false;
      const b=card.getBoundingClientRect();
      return b.width>0&&b.height>0&&b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top;
    });
    lock.dataset.covered=String(covered);
  };
  useLayoutEffect(()=>{
    const hand=handLockNode.current?.closest('.seneternal-held-hand');
    if(!hand)return;
    let frame=0;const start=performance.now();
    const check=()=>{
      syncHandLockCoverage();
      if(performance.now()-start<550)frame=requestAnimationFrame(check);
    };
    // Also reconcile at the actual end of CSS transitions, even if a
    // slow renderer takes longer than the short projection-watch window.
    // Reconcile committed inline anchor changes and completed drag releases,
    // including a release under pointer capture. Never poll indefinitely.
    let queued=0;
    const reconcile=()=>{if(queued)return;queued=requestAnimationFrame(()=>{queued=0;syncHandLockCoverage();});};
    const mutations=new MutationObserver(records=>{if(records.some(record=>record.type==='childList'||record.target instanceof HTMLElement&&record.target.matches('.seneternal-held-card,.seneternal-held-hand')))reconcile();});
    mutations.observe(hand,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','data-hand-anchor']});
    const resize=new ResizeObserver(reconcile);resize.observe(hand);
    window.addEventListener('pointerup',reconcile,true);window.addEventListener('pointercancel',reconcile,true);
    hand.addEventListener('transitionend',syncHandLockCoverage);
    hand.addEventListener('animationend',syncHandLockCoverage);
    check();return()=>{cancelAnimationFrame(frame);if(queued)cancelAnimationFrame(queued);mutations.disconnect();resize.disconnect();window.removeEventListener('pointerup',reconcile,true);window.removeEventListener('pointercancel',reconcile,true);hand.removeEventListener('transitionend',syncHandLockCoverage);hand.removeEventListener('animationend',syncHandLockCoverage);};
  },[microEnabled,microActive,handPinned,handWidth,cardHeight,heldHandPrefs.idleDepth,heldHandPrefs.microSize,deepHandRevealed,heldHandDrag,resolvedHandAnchors.size,JSON.stringify([...resolvedHandAnchors])]);
  const hoverCard=handHover&&!microActive&&!heldHandDrag&&!cardPeek&&!remoteReveal&&!readonly&&handHoldView&&!handFlightRunning.current?localHeldCards.find(c=>c.id===handHover.id):undefined;
  const showHandHover=(node:HTMLButtonElement,id:string)=>{
    if(handMicroRef.current||handFlightRunning.current||heldPointer.current!==null||cardPeekRef.current||remoteReveal)return;
    const hand=node.closest('.seneternal-held-hand')?.getBoundingClientRect();
    if(!hand)return;
    const x=hand.left+(parseFloat(node.style.getPropertyValue('--held-x'))||0);
    setHandHover({id,x,y:hand.bottom+(viewport.height<=570?34:38),width:node.offsetWidth,height:node.offsetHeight});
  };
  useEffect(()=>{
    setHandHover(null);
  },[state.roomId,actorId,seat,handHoldView,readonly,microActive,viewport.width,viewport.height]);
  useEffect(()=>{
    const clear=()=>setHandHover(null);
    window.addEventListener('blur',clear);
    return()=>window.removeEventListener('blur',clear);
  },[]);
  // The game engine supplies the flight trajectories. Present them on one
  // independent frame clock so slow Pixi draws cannot consume the flight.
  useLayoutEffect(()=>{
    const scope=JSON.stringify([state.roomId,actorId,seat,handHoldView,readonly]);
    if(previousFlightScope.current!==scope){
      previousFlightScope.current=scope;previousMicroMode.current=microActive;
      handFlightSnapshot.current.clear();stopHandFlight.current();return;
    }
    if(previousMicroMode.current===microActive)return;
    previousMicroMode.current=microActive;
    const host=mount.current?.querySelector<HTMLElement>('.seneternal-held-hand');
    const nodes=[...host?.querySelectorAll<HTMLElement>('.seneternal-held-card')??[]];
    const snapshot=handFlightSnapshot.current;
    handFlightSnapshot.current=new Map();
    // Read logical endpoints directly from the saved hand layout. Sampling
    // the target from computed transforms during a CSS transition could
    // return the old/interpolated pose, making a flight visually stationary.
    const numberVar=(node:HTMLElement,name:string)=>parseFloat(node.style.getPropertyValue(name))||0;
    const endpoint=(node:HTMLElement,collapsed:boolean):HandFlightPose=>{
      const lift=numberVar(node,'--held-lift');
      return collapsed
        ?{x:numberVar(node,'--micro-x'),y:-5,angle:numberVar(node,'--micro-angle'),scale:heldHandPrefs.microSize/100}
        :{x:numberVar(node,'--held-x'),y:fullyTucked?cardHeight*.23-lift:cardHeight*heldHandPrefs.idleDepth/100-lift,
          angle:numberVar(node,'--held-angle'),scale:1};
    };
    const starts=new Map<string,HandFlightPose>();
    for(const node of nodes){
      const id=node.dataset.gameCardId;
      if(id)starts.set(id,snapshot.get(id)??endpoint(node,!microActive));
    }
    stopHandFlight.current();
    if(!host||!nodes.length||heldHandPrefs.animateFlight===false){if(!microActive)revealReceivedCards();return;}
    host.classList.add('is-engine-hand-flight');
    const byId=new Map<string,HTMLElement>();
    const cards=nodes.flatMap(node=>{
      const id=node.dataset.gameCardId,from=id?starts.get(id):undefined;
      if(!id||!from)return [];
      // Explicit transforms are authoritative even if reduced-motion CSS,
      // the renderer's startup, or a concurrent React update intervenes.
      node.style.setProperty('transition','none','important');
      byId.set(id,node);
      return [{id,from,to:endpoint(node,microActive),handX:numberVar(node,'--held-x')}];
    });
    const tracks=planHandFlight(cards,microActive);
    if(!tracks.length){host.classList.remove('is-engine-hand-flight');if(!microActive)revealReceivedCards();return;}
    handFlightRunning.current=true;
    host.dataset.handFlight=microActive?'minimizing':'expanding';
    const landed=new Set<string>();
    const paint=(track:HandFlightTrack,elapsed:number,index:number)=>{
      const node=byId.get(track.id);
      if(!node?.isConnected||landed.has(track.id))return;
      node.style.setProperty('transform',handFlightTransform(sampleHandFlight(track,elapsed)),'important');
      if(elapsed>=track.delay+track.duration){
        landed.add(track.id);node.style.removeProperty('--hand-flight-z');
      }else if(elapsed>=track.delay){
        node.style.setProperty('--hand-flight-z',String(300+tracks.length-index));
      }
    };
    let elapsed=0,previousFrame:number|undefined,frame=0,finished=false;
    const end=Math.max(...tracks.map(t=>t.delay+t.duration));
    const finish=(completed=false)=>{
      if(finished)return;finished=true;
      cancelAnimationFrame(frame);
      for(const node of nodes){
        node.style.removeProperty('transform');node.style.removeProperty('--hand-flight-z');node.style.removeProperty('transition');
      }
      host.classList.remove('is-engine-hand-flight');delete host.dataset.handFlight;delete host.dataset.handFlightElapsed;
      handFlightRunning.current=false;stopHandFlight.current=()=>{};
      syncHandLockCoverage();
      // Interrupting a minimizing flight to reverse it must not reveal
      // the queued arrivals until the replacement expansion actually ends.
      if(completed&&!microActive)revealReceivedCards();
    };
    // One update per presentation opportunity. Never catch up a stalled
    // renderer by skipping the entire animation in one wall-clock tick.
    const tick=(now:number)=>{
      if(finished)return;
      elapsed=advanceHandFlightClock(elapsed,previousFrame,now);
      previousFrame=now;
      host.dataset.handFlightElapsed=elapsed.toFixed(2);
      tracks.forEach((track,index)=>paint(track,elapsed,index));
      if(elapsed>=end){finish(true);return;}
      frame=requestAnimationFrame(tick);
    };
    tracks.forEach((track,index)=>paint(track,0,index));
    host.dataset.handFlightElapsed='0';
    stopHandFlight.current=()=>finish(false);
    frame=requestAnimationFrame(tick);
  },[microActive,state.roomId,actorId,seat,handHoldView,readonly,heldHandPrefs.animateFlight]);
  useEffect(()=>{
    if(!fullyTucked||microActive){setDeepHandRevealed(false);return;}
    const close=(e:PointerEvent)=>{
      if(!(e.target instanceof Element)||!e.target.closest('.seneternal-held-card,.seneternal-depth-trigger'))setDeepHandRevealed(false);
    };
    document.addEventListener('pointerdown',close,true);
    return ()=>document.removeEventListener('pointerdown',close,true);
  },[fullyTucked,microActive,state.roomId]);
  useLayoutEffect(()=>{
    let changed=false;
    for(const [id,x] of resolvedHandAnchors)if(!currentAnchors.has(id)){currentAnchors.set(id,x);changed=true;}
    if(changed)persistHandAnchors(currentAnchors);
    // Share the complete actual fan arrangement after the renderer resolves
    // new arrivals, transfers and manual reorder. Never send face data.
    // Remember the signature before dispatch to avoid prediction feedback.
    const items=authoritativeHeldCards.filter(card=>card.owner===actorId&&currentAnchors.has(card.id))
      .map(card=>({id:card.id,anchor:currentAnchors.get(card.id)!}));
    const signature=JSON.stringify([state.roomId,actorId,items]);
    if(!readonly&&seated&&signature!==lastSharedHandLayout.current){
      lastSharedHandLayout.current=signature;
      for(let i=0;i<items.length;i+=100)handLayoutCallback.current?.(items.slice(i,i+100));
    }
  });
  const cardTabsFor=(item:TableObject)=>{const stack=cardStackMembers(state,item.id);const shuffleSide='top-left';return ([['right','rotate-cw','M17 8a7 7 0 1 0 2 5M17 3v5h-5','Rotate clockwise'],['left','rotate-ccw','M7 8a7 7 0 1 1-2 5M7 3v5h5','Rotate counterclockwise'],['top','scale-bigger','M12 5v14M5 12h14','Increase size'],['bottom','scale-smaller','M5 12h14','Decrease size'],['bottom-left-edge','flip','M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4','Flip'],['top-right-edge','reveal','M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z','Reveal'],...(stack.length>1?[[shuffleSide,'shuffle','M3 6h3c4 0 8 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.5 0 3-1.5 4.5-3.5m3-5C15 7 16.5 6 18 6h3m-4-4 4 4-4 4','Shuffle this stack']]:[])] as [string,RadialAction,string,string][]);};
  return <div ref={mount} className="pixi-host" inert={suspendRendering||undefined} style={suspendRendering?{visibility:"hidden",pointerEvents:"none"}:undefined} data-table-view={eyeView.kind} data-opponent-seat={eyeView.opponent??undefined} role="img" aria-label="Interactive twelve-seat tabletop. Drag empty space to move the camera; drag cards to move them. Hold the eye control for a quarter second to choose an opponent.">
    {isBattleView(eyeView.kind)&&<div className="opponent-battle-divider" aria-hidden="true"/>}
    {(cardPeek||remoteReveal)&&(()=>{
      const items:SharedCardPreview[]=remoteReveal?remoteReveal.cards:(peekIds.length?peekIds:[cardPeek!]).map(id=>state.objects.find(o=>o.id===id)).filter((o):o is TableObject=>!!o&&['card','deck'].includes(o.kind)).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map(o=>{
        // Even before journal redaction, another player's hand must be a
        // back-only preview. Never render the concealed URL or card name.
        const privateHand=o.zone==='HAND'&&(o.owner?o.owner!==actorId&&!(o.owner==='local'&&!state.players.length):o.matSeat!==undefined&&o.matSeat!==seat);
        return privateHand||!o.faceUp?{id:o.id,name:'Card back',faceUp:false,backUrl:o.backUrl}:o;
      });
      if(!items.length)return null;
      const close=()=>{setRevealIds([]);setUprightActive([]);if(remoteReveal)onDismissReveal?.();else{setCardPeek(null);cardPeekRef.current=null;}};
      return <div className="seneternal-full-card-peek seneternal-group-peek" role="dialog" aria-label={remoteReveal?'Cards revealed by '+remoteReveal.name:'Viewing selected cards'} onPointerDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)close();}}>
        <div className="seneternal-peek-cards" style={{'--peek-count':items.length,'--upright-opacity':1-(tableControlPrefs.secondaryZoomTransparency??75)/100,'--control-idle':1-tableControlPrefs.controlTransparency/100} as React.CSSProperties}>
          {items.map(item=>{
            const object=!remoteReveal?state.objects.find(o=>o.id===item.id):undefined;
            const frame=item.faceUp&&object?.frameUrls?.length?object.frameUrls[nearestFrameIndex(seat,object.rotation,object.frameUrls.length)]:undefined;
            const url=bestCardImage(item.faceUp?frame||item.faceUrl||'':item.backUrl||'');
            const own=object&&!readonly&&tableControlPrefs.controlMode==='card'&&(!object.owner||object.owner===actorId||object.owner==='local'&&!state.players.length)?object:undefined;
            const geometry=object?cardInspectionGeometry(object.rotation,object.scale??1):null;
            const rotated=geometry&&Math.abs(((geometry.rotation%360)+360)%360)>0.01&&Math.abs(((geometry.rotation%360)+360)%360-360)>0.01;
            const art=()=>url?<img src={url} alt={item.faceUp?item.name:'Card back'}/>:<div className="seneternal-full-card-fallback">{item.faceUp?item.name:'Card back'}</div>;
            return <div className={'seneternal-inspection-pair'+(rotated?' is-rotated':'')} key={item.id} style={geometry?{'--inspection-fit':geometry.fit,'--inspection-width':geometry.width,'--inspection-height':geometry.height,'--inspection-rotation':geometry.rotation+'deg'} as React.CSSProperties:undefined}>
              <div className={'seneternal-peek-card'+(geometry?' has-live-inspection':'')} data-card-id={item.id} data-card-rotation={object?.rotation} data-card-scale={object?.scale??(object?1:undefined)} data-card-face-up={String(item.faceUp)} style={geometry?{'--inspection-fit':geometry.fit,'--inspection-width':geometry.width,'--inspection-height':geometry.height,'--inspection-rotation':geometry.rotation+'deg'} as React.CSSProperties:undefined}>
                <div className={geometry?'seneternal-live-inspection-art':'seneternal-static-inspection-art'}>{art()}</div>
                {own&&<div className="seneternal-peek-card-tabs" style={{'--control-idle':1-tableControlPrefs.controlTransparency/100} as React.CSSProperties}>
                  {cardTabsFor(own).filter(([,action])=>action!=='reveal'||!!onRevealCards).map(([at,action,path,title])=><button type="button" key={action} className={'seneternal-card-tab tab-'+at} aria-label={title} onClick={e=>{e.stopPropagation();if(action==='reveal'){setRevealIds(items.filter(i=>state.objects.some(o=>o.id===i.id&&(!o.owner||o.owner===actorId||o.owner==='local'&&!state.players.length))).map(i=>i.id));return;}const ids=action==='shuffle'?[own.id,...cardStackMembers(state,own.id).filter(o=>o.id!==own.id).map(o=>o.id)]:[own.id];if(action==='shuffle'&&ids.length>1)setPeekIds(previous=>[...new Set([...previous,...ids])]);callbacks.current.onRadialAction(ids,action);restartSelectionIdle.current();}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg></button>)}
                </div>}
              </div>
              {rotated&&<UprightInspection key={item.id+':'+url} active={uprightActive.includes(item.id)} onLeave={()=>setUprightActive(prev=>prev.filter(id=>id!==item.id))} onToggle={()=>setUprightActive(prev=>prev.includes(item.id)?prev.filter(id=>id!==item.id):[...prev,item.id])}>{art()}</UprightInspection>}
            </div>;
          })}
        </div>
        {!!revealIds.length&&<div className="seneternal-reveal-picker" role="group" aria-label="Choose reveal recipient">
          {state.players.filter(p=>p.id!==actorId&&p.seat!==seat).map(p=><button type="button" key={p.id} onClick={()=>{revealCallback.current?.(revealIds,p.id);setRevealIds([]);}}>{p.name}</button>)}
          <button type="button" onClick={()=>setRevealIds([])}>Cancel reveal</button>
        </div>}
      </div>;
    })()}
    {tableControlPrefs.controlMode==='card'&&!readonly&&selected&&(()=>{
      const item=state.objects.find(o=>o.id===selected);if(!item||!['card','deck'].includes(item.kind)||item.owner&&item.owner!==actorId&&item.owner!=='local')return null;
      const stack=cardStackMembers(state,item.id);
      const fire=(action:RadialAction)=>{const ids=action==='shuffle'?[item.id,...stack.filter(o=>o.id!==item.id).map(o=>o.id)]:selectedSet.current.has(item.id)?[...selectedSet.current]:[item.id];callbacks.current.onRadialAction(ids,action);restartSelectionIdle.current();};
      return <div key={item.id} data-card-id={item.id} ref={cardControlsNode} className="seneternal-card-tabs" style={{visibility:'hidden','--control-idle':1-tableControlPrefs.controlTransparency/100,'--card-half-width':'31px','--card-half-height':'44px'} as React.CSSProperties} onPointerEnter={()=>restartSelectionIdle.current()} onPointerLeave={()=>restartSelectionIdle.current()} onPointerDown={e=>e.stopPropagation()}>
        {cardTabsFor(item).map(([at,action,path,title])=><button type="button" key={action} className={'seneternal-card-tab tab-'+at} aria-label={title} onClick={e=>{e.stopPropagation();fire(action);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg></button>)}
      </div>;
    })()}
    {handHoldView&&state.kind==='tcg'&&!readonly&&
      <div className={'seneternal-held-hand'+(microActive?' is-micro-hand':'')+(fullyTucked?' is-fully-tucked':'')+(deepHandRevealed?' is-depth-revealed':'')} role="region"
        style={{'--held-rest-depth':cardHeight*heldHandPrefs.idleDepth/100+'px','--held-hover-size':heldHandPrefs.hoverSize/100,'--micro-scale':heldHandPrefs.microSize/100,'--micro-width':microGeometry.width+'px','--micro-height':Math.max(44,cardHeight*heldHandPrefs.microSize/100+12)+'px'} as React.CSSProperties}
        data-hand-flight-disabled={heldHandPrefs.animateFlight===false?'true':undefined} aria-label={'Your held hand, '+localHeldCards.length+' cards'}>
        {microEnabled&&<button ref={handLockNode} type="button" className="seneternal-hand-lock" data-pinned={handPinned} data-covered="false"
          aria-label={handPinned?'Unlock hand and minimize now':'Lock hand open'} aria-pressed={handPinned}
          title={handPinned?'Unlock hand and minimize':'Lock hand open'}
          style={{right:Math.max(17,microGeometry.margin+microGeometry.cardWidth/2)+'px',bottom:'calc((var(--seneternal-gold-control-size,34px) + 8px) / 2)'} as React.CSSProperties}
          onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();toggleHandPin();}}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {handPinned?<path d="M7 10V6.5a5 5 0 0 1 10 0V10"/>:<path d="M7 10V6.5a5 5 0 0 1 9.5-2.2"/>}
            <rect x="5" y="10" width="14" height="11" rx="2.2"/><path d="M12 14.4v2.9"/><circle cx="12" cy="14.1" r=".7" fill="currentColor" stroke="none"/>
          </svg>
        </button>}
        {microActive&&<button type="button" className="seneternal-micro-hand-trigger" aria-label={'Expand hand, '+localHeldCards.length+' cards'} title="Expand hand"
          onPointerEnter={e=>{if(e.pointerType==='mouse'&&!manualMicroReturn.current)handIdleActions.current.expand();}}
          onPointerLeave={()=>{manualMicroReturn.current=false;}}
          onPointerDown={e=>{e.stopPropagation();manualMicroReturn.current=false;if(e.pointerType!=='mouse')handIdleActions.current.expand();}}
          onClick={e=>{e.stopPropagation();manualMicroReturn.current=false;handIdleActions.current.expand();}}><span>{localHeldCards.length}</span></button>}
        <div className="seneternal-hand-drop-rail" aria-label="Drop cards into hand">{fullyTucked&&!microActive&&localHeldCards.length>0?<button type="button" className="seneternal-depth-trigger" aria-label="Show tucked hand cards" aria-expanded={deepHandRevealed} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();setDeepHandRevealed(v=>!v);}}>Hand · {localHeldCards.length} ▴</button>:<span>{localHeldCards.length?'Hand · '+localHeldCards.length:'Hand · Drop Cards Here'}</span>}</div>
        {heldLayout.map(({id,x,angle,lift},index)=>{
          const card=localHeldCards.find(item=>item.id===id)!;
          const art=bestCardImage(card.faceUrl||card.backUrl||'');
          const isDragging=heldHandDrag?.id===card.id;
          return <button type="button" key={card.id}
            className={'seneternal-held-card'+(selectedSet.current.has(card.id)?' is-selected':'')+
              (isDragging?' is-dragging':'')+(incomingHandIds.includes(card.id)?' is-hand-arriving':'')}
            style={{'--held-x':(x*Math.max(0,handWidth-handCardWidth)+handCardWidth/2)+'px',
              '--micro-x':Math.max(0,handWidth-microGeometry.margin-microGeometry.cardWidth/2-(heldLayout.length-1-index)*microGeometry.step)+'px',
              '--held-angle':`${angle}deg`,'--held-lift':lift+'px','--micro-angle':`${Math.max(-8,Math.min(8,(index-(heldLayout.length-1)/2)*2))}deg`,
              zIndex:10+index} as React.CSSProperties}
            data-game-card-id={card.id} data-hand-anchor={x} aria-label={'Hand card '+card.name}
            tabIndex={microActive?-1:0} aria-hidden={microActive||undefined}
            onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')showHandHover(e.currentTarget,card.id);}}
            onPointerLeave={()=>setHandHover(prior=>prior?.id===card.id?null:prior)}
            onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))showHandHover(e.currentTarget,card.id);}}
            onBlur={()=>setHandHover(prior=>prior?.id===card.id?null:prior)}
            onAnimationEnd={e=>{if(e.target===e.currentTarget&&e.animationName==='seneternal-hand-arrival')setIncomingHandIds(ids=>ids.filter(id=>id!==card.id));}}
            onContextMenu={e=>e.preventDefault()}>
            {art?<img draggable={false} src={art} alt={card.name}/>:
              <span className="seneternal-held-card-placeholder">{card.name}</span>}
          </button>;
        })}
      </div>}
    {hoverCard&&handHover&&createPortal(
      <div key={hoverCard.id} className="seneternal-held-hover-preview" data-hover-card-id={hoverCard.id} aria-hidden="true"
        style={{left:handHover.x,top:handHover.y,width:handHover.width,height:handHover.height,'--hand-preview-scale':heldHandPrefs.hoverSize/100} as React.CSSProperties}>
        {bestCardImage(hoverCard.faceUrl||hoverCard.backUrl||'')?<img src={bestCardImage(hoverCard.faceUrl||hoverCard.backUrl||'')} alt="" draggable={false}/>:<span className="seneternal-held-card-placeholder">{hoverCard.name}</span>}
      </div>,document.body)}
    <div ref={deckDropGuide} className="seneternal-deck-drop-guide" aria-hidden="true" style={{display:'none'}}>
      <div data-deck-half="top">TOP</div><div data-deck-half="bottom">BOTTOM</div>
    </div>
    {heldHandDrag&&(()=>{
      const card=state.objects.find(o=>o.id===heldHandDrag.id);
      if(!card)return null;
      const art=bestCardImage(card.faceUrl||card.backUrl||'');
      return <div ref={positionHeldGhost} className="seneternal-held-drag-ghost" aria-hidden="true">
        {art?<img src={art} alt=""/>:<span>{card.name}</span>}
      </div>;
    })()}
    {coinEditing&&<input autoFocus className="seneternal-coin-editor" type="text" inputMode="text" maxLength={20}
      aria-label="Edit coin inscription" value={coinDraft}
      onFocus={e=>e.currentTarget.select()}
      onChange={e=>{if(validCoinText(e.target.value))setCoinDraft(e.target.value);}}
      style={{left:coinEditing.x,top:coinEditing.y}} onPointerDown={e=>e.stopPropagation()}
      onBlur={commitCoinEdit} onKeyDown={e=>{
        if(e.key==='Enter'){e.preventDefault();commitCoinEdit();}
        if(e.key==='Escape')setCoinEditing(null);
      }}/>}

    {state.kind==='tcg'&&ready&&mount.current?.parentElement&&createPortal(<div className="seneternal-table-minimap" data-scoreboard={scoreboardOpen} role="group" aria-label="Live overhead tabletop minimap" style={{position:'absolute',zIndex:136,left:9,top:9,width:220,boxSizing:'border-box',padding:3,border:'1px solid #b49762',borderRadius:8,background:'repeating-linear-gradient(7deg,#cba06b09 0 1px,transparent 1px 5px),linear-gradient(135deg,#6b4a30 0%,#38271c 13%,#221913 72%,#523721 100%)',boxShadow:'inset 0 0 0 2px #291d14,inset 0 3px 5px #e5b7782b,0 5px 14px #000a',pointerEvents:'none'}}><button type="button" className="seneternal-minimap-grip" aria-label="Move minimap; Enter to dock above gold controls" title="Drag to move · double-click or hold to switch scores" aria-pressed={scoreboardOpen} style={{position:'absolute',top:3,left:3,zIndex:2,display:'grid',placeItems:'center',width:18,height:18,padding:0,border:0,borderRadius:3,background:'transparent',color:'#b59b70',cursor:'grab',touchAction:'none',pointerEvents:'auto'}}><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">{[8,16].flatMap(y=>[5,12,19].map(x=><circle key={x+':'+y} cx={x} cy={y} r="1.75"/>))}</svg></button><div className="seneternal-minimap-content" data-scoreboard={scoreboardOpen}><canvas ref={minimapCanvas} style={{display:'block',width:'100%',aspectRatio:'1',height:'auto'}}/><div className="seneternal-scoreboard" role="table" aria-label="All player scores" aria-hidden={!scoreboardOpen}><div className="seneternal-scoreboard-grid" role="row" aria-label="All player scores">{Array.from({length:12},(_,s)=><div key={s} className={'seneternal-scoreboard-cell'+(s===seat?' is-local':!state.players.some(p=>p.seat===s)?' is-inactive':'')} title={(state.players.find(p=>p.seat===s)?.name??'P'+String(s+1).padStart(2,'0'))+': '+(state.playerScores?.[s]?.value??0)} role="cell"><span>P{String(s+1).padStart(2,'0')}</span><strong style={{'--score-font-width':Math.min(67,150/Math.max(1,String(state.playerScores?.[s]?.value??0).length))+'cqi'} as React.CSSProperties}>{state.playerScores?.[s]?.value??0}</strong></div>)}</div></div></div></div>,mount.current.parentElement)}
    {state.kind==='tcg'&&ready&&mount.current?.parentElement&&createPortal(<PlayerScoreCounters key={scorePositionView(eyeView.kind)} view={scorePositionView(eyeView.kind)} state={state} seat={seat} readonly={readonly||radialPaused} onAction={onPlayerScore}
      isPresented={()=>{const host=mount.current;return !!host&&!suspendedRef.current&&host.dataset.scoreOrbsPresented==='true'&&!!host.dataset.sceneReady;}}
      resolveMove={(s,from,to,gesture)=>{
        const current=session.current;if(!current)return from;
        const node=scoreColliderNodes.get(current.board)?.get(s);if(!node||node.destroyed)return from;
        const anchor=tcgMatLocal(node.x,node.y,s);
        const docking=gesture===undefined;
        const rects=visibleBookColliders(current.board,1,1,node,node,docking);
        // Flat card piles touch the wooden plinth, not the elevated orb.
        // Using the orb's full depth here blocked the home anchor when
        // cards occupied PLAY 03, despite no physical intersection.
        const obstacles:DragObstacle[]=rects.map(b=>{
          const depth=docking||b.height!==undefined&&b.height<=20?23:40;
          // At a dock, tangent plinth/board edges are contact, not overlap.
          const tolerance=docking?.75:0;
          return {left:b.left+anchor.x-71+tolerance,right:b.right+anchor.x+71-tolerance,top:b.top+anchor.y-depth+tolerance,bottom:b.bottom+anchor.y+depth-tolerance,radius:.01};
        });
        for(const piece of visuals.current.values()){
          if(piece.destroyed||!piece.visible)continue;
          const at=node.toLocal(piece.toGlobal(new Point(0,0))),unit=node.toLocal(piece.toGlobal(new Point(1,0)));
          const radius=solidRadius(piece)*Math.hypot(unit.x-at.x,unit.y-at.y);
          if(radius>0)obstacles.push(bookAgainstDie({x:at.x+anchor.x,y:at.y+anchor.y},radius,71,docking?23:40));
        }
        const clampPoint=(p:{x:number;y:number})=>{
          if(scorePositionView(viewRef.current.kind)==='overhead')return clampOverheadScorePosition(p);
          p=clampBattleScorePosition(p,TCG_MAT_HEIGHT);
          const world=tcgMatWorld(p.x,p.y,s),x=Math.max(75,Math.min(BOARD_W-75,world.x)),y=Math.max(75,Math.min(BOARD_W-75,world.y));
          if(!duelLayers.current){const safe=containTablePoint({x,y},worldTableEdge,81);return tcgMatLocal(safe.x,safe.y,s);}
          return tcgMatLocal(x,y,s);
        };
        let target=clampPoint(to);
        // The magnet is a docking operation, not a free-drag sweep. A
        // clear destination can accept a short snap even if the ordinary
        // path skimmed a pile or the opposite counter. Never dock into an
        // occupied physical plinth footprint.
        if(docking)return obstacles.some(o=>overlapsDragObstacle(target,o))?from:target;
        // Only the actual pointer gesture feels the wall. The explicit
        // short home-snap sweep retains its existing solid collisions.
        if(gesture&&viewRef.current.kind==='versus'&&node.parent){
          const parent=node.parent,rect=tableCanvasRect(current.app.canvas);
          const sx=rect.width/current.app.screen.width,sy=rect.height/current.app.screen.height;
          if(sx>0&&sy>0){
            const a=tcgMatWorld(from.x,from.y,s),b=tcgMatWorld(target.x,target.y,s),edge=tcgMatWorld(from.x,from.y+23,s);
            const start=parent.toGlobal(new Point(a.x,a.y)),end=parent.toGlobal(new Point(b.x,b.y)),rim=parent.toGlobal(new Point(edge.x,edge.y));
            const resisted=resistDuelWall(mount.current,gesture,{x:start.x*sx,y:start.y*sy},{x:end.x*sx,y:end.y*sy},Math.abs(rim.y-start.y)*sy);
            const world=parent.toLocal(new Point(resisted.x/sx,resisted.y/sy),current.app.stage);
            target=clampPoint(tcgMatLocal(world.x,world.y,s));
          }
        }
        return clampPoint(slideDrag(from,target,obstacles));
      }}
      onPreview={p=>{scoreDragPreview.current=p;const current=session.current;if(current){const nodes=scoreColliderNodes.get(current.board);if(nodes)for(const [s,node] of nodes){const at=p?.seat===s?p:scoreLocalPosition(currentState.current.playerScores?.[s],scorePositionView(viewRef.current.kind)),world=tcgMatWorld(at.x,at.y,s);node.position.set(world.x,world.y);}}staticDice3D.current?.sync(true);}}
      project={(s,p)=>{
        const current=session.current,root=mount.current;if(!current||!root)return null;
        const group=duelLayers.current;if(group&&!group.has(s))return null;
        const parent=group?.get(s)??current.board;if(parent.destroyed)return null;
        const world=tcgMatWorld(p.x,p.y,s),unit=tcgMatWorld(p.x+1,p.y,s),point=parent.toGlobal(new Point(world.x,world.y)),edge=parent.toGlobal(new Point(unit.x,unit.y));
        const r=tableCanvasRect(current.app.canvas),b=root.getBoundingClientRect(),x=point.x*r.width/current.app.screen.width,y=point.y*r.height/current.app.screen.height;
        const z=((p.z??0)+2)*Math.hypot(edge.x-point.x,edge.y-point.y)*Math.sqrt(r.width*r.height/(current.app.screen.width*current.app.screen.height));
        const projection=activeTableProjection(current.app.canvas);
        if(projection){const m=projection.matrix3D,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;}
        const at=projection?projectTablePoint3D(projection,x,y,z):{x,y};
        if(at.x<-100||at.y<-100||at.x>r.width+100||at.y>r.height+100)return null;
        return {x:r.left-b.left+at.x,y:r.top-b.top+at.y};
      }}
      unproject={(s,p)=>{const current=session.current;if(!current)return null;const group=duelLayers.current;if(group&&!group.has(s))return null;const parent=group?.get(s)??current.board;if(parent.destroyed)return null;const world=parent.toLocal(tableStagePoint(current.app,p.x,p.y));return tcgMatLocal(world.x,world.y,s);}}/>,mount.current)}

    {state.kind==='tcg'&&ready&&mount.current?.parentElement&&createPortal(<FloatingReceiptDock root={mount.current.parentElement}>
        <button type="button" className="seneternal-action-lcd-button"
          onClick={onUndo} disabled={!canUndo}
          aria-label="Undo last action" title="Undo">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none"
            stroke="currentColor" strokeWidth="2.15" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d="M9 14 4 9l5-5"/>
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>
          </svg>
        </button>
        <div className="seneternal-action-lcd-display" role="button"
          tabIndex={0} aria-label="Open complete action receipt"
          onClick={onOpenReceipt}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpenReceipt();}}}
          title={(showDiceSelection&&selectionReadout)||latestAction}>
          <span aria-live="polite">{(showDiceSelection&&selectionReadout)||latestAction}</span>
        </div>
        {(selectionReadout||dicePointer.current)&&<button type="button" className="seneternal-action-lcd-roll" title="Throw selected dice"
          onClick={()=>{const die=DICE_TYPES.find(s=>diceQuantities[s]);
            if(die!==undefined)throwDiceNow.current(die,0,0,240);}}>ROLL</button>}
        <button type="button" className="seneternal-action-lcd-button"
          onClick={onRedo} disabled={!canRedo}
          aria-label="Redo last undone action" title="Redo">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none"
            stroke="currentColor" strokeWidth="2.15" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d="m15 14 5-5-5-5"/>
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>
          </svg>
        </button>
      </FloatingReceiptDock>,mount.current.parentElement)}
    {state.kind==='tcg'&&ready&&mount.current?.parentElement&&createPortal(<LinkedTableDocks root={mount.current.parentElement}/>,mount.current.parentElement)}

    {dice3DError&&<div className="seneternal-dice-engine-error" role="alert">
      {dice3DError}<button onClick={()=>setDice3DError(null)}>Dismiss</button>
    </div>}
    {coinMenu&&<div className="seneternal-coin-radial-layer" onPointerDown={e=>{
      if(e.target===e.currentTarget){setCoinMenu(null);setCoinColorsOpen(false);}
      e.stopPropagation();
    }}>
      <div className="seneternal-coin-radial" style={{left:coinMenu.x,top:coinMenu.y}}>
        <svg viewBox={`0 0 ${COIN_RADIAL_SIZE} ${COIN_RADIAL_SIZE}`} aria-hidden="true" focusable="false" className="seneternal-coin-ring">
          {COIN_ACTIONS.map((_,i)=><path key={i} d={coinSector(i).d}
            className="seneternal-coin-sector"/>)}
        </svg>
        {COIN_ACTIONS.map((action,i)=>{
          const p=coinSector(i);
          const shown=COIN_RADIAL_LABELS[i];
          return <button type="button" key={i}
            className="seneternal-coin-action-button"
            aria-label={action}
            title={action}
            style={{left:p.x,top:p.y}}
            onPointerDown={e=>{e.stopPropagation();}}
            onClick={e=>{e.preventDefault();e.stopPropagation();applyCoinAction(i);}}>
            {shown}
          </button>;
        })}
        <button type="button" className="seneternal-coin-radial-center-hold"
          title="Hold for 0.25 seconds to close"
          aria-label="Hold coin center to close radial"
          onPointerDown={e=>{
            e.stopPropagation();
            clearRadialCenterHold();
            radialCenterHold.current=window.setTimeout(()=>{
              radialCenterHold.current=null;
              setCoinMenu(null);setCoinColorsOpen(false);
            },250);
          }}
          onPointerUp={e=>{e.stopPropagation();clearRadialCenterHold();}}
          onPointerCancel={e=>{e.stopPropagation();clearRadialCenterHold();}}
          onPointerLeave={e=>{e.stopPropagation();clearRadialCenterHold();}}/>

      </div>
    </div>}
    {coinColorsOpen&&coinMenu&&createPortal(<CoinColorPicker
      key={coinMenu.type+'-'+(coinMenu.id??coinMenu.index??'')}
      initial={coinMenu.type==='copy'?
        state.objects.find(o=>o.id===coinMenu.id)?.color??'#d8b979':
        coinSources.colors[coinMenu.index===1?0:1]??
          (coinMenu.index===0?'#c4d8d9':'#d8b979')}
      onApply={applyCoinColor} onCancel={()=>setCoinColorsOpen(false)}
    />,document.body)}
    {drawer&&<div ref={playerTagNode} data-outward={playerTagGeometry.current.outward} className="seneternal-player-tag-anchor" style={{left:playerTagGeometry.current.x,top:playerTagGeometry.current.y,'--seat-scale':playerTagGeometry.current.scale,'--drawer-width':`${playerTagGeometry.current.width}px`} as React.CSSProperties}>{drawer}</div>}
    {false&&state.kind==='tcg'&&!readonly&&wheelMode==='docked'&&seat>=0&&seat<12&&
      <div className="seneternal-radial-overlay" style={{pointerEvents:'none'}}>
        <div ref={attachDockedWheel} style={{position:'absolute',left:0,top:0,
          width:180,height:180,transformOrigin:'top left',pointerEvents:'auto',
          zIndex:120}}>
          <CardRadialWheel x={90} y={0} size={180} count={selectedIds.length||Number(!!selected)}
            allLocked={(selectedIds.length?selectedIds:(selected?[selected]:[]))
              .every(id=>state.objects.find(o=>o.id===id)?.locked)}
            pointerId={null} docked={false} half={true}
            tapLabel={(selectedIds.length?selectedIds:(selected?[selected]:[]))
              .some(id=>{const obj=state.objects.find(o=>o.id===id);
                return obj&&((obj.rotation%360)+360)%360!==0;})?'Untap':'Tap'}
            onChoose={action=>{
              const targets=selectedIds.length?selectedIds:(selected?[selected]:[]);
              if(targets.length)callbacks.current.onRadialAction(targets,action);
            }}
            onCancel={()=>{}}
            onExpandedChange={expanded=>interfaceAction.current(
              expanded?'Expand':'Collapse','Action radial',
              expanded?'Show actions':'Hide actions')}/>
        </div>
      </div>}
    {tableControlPrefs.controlMode==='radial'&&state.kind==='tcg'&&!readonly&&seat>=0&&seat<12&&wheelMode!=='docked'&&(wheelMode!=='hold'||radialWheel)&&<div className="seneternal-radial-overlay">
      <div className={'seneternal-radial-free-anchor'}
        ref={undefined}>
      <CardRadialWheel
        x={wheelMode==='mobile'?Math.max(76,Math.min(viewport.width-76,dockPosition?.x??viewport.width-88)):radialWheel!.x} y={wheelMode==='mobile'?Math.max(76,Math.min(viewport.height-76,dockPosition?.y??viewport.height-88)):radialWheel!.y} size={wheelMode==='mobile'?152:radialWheel!.size} docked={wheelMode==='mobile'} half={false} onMoveDock={saveDockPosition}
        count={wheelMode!=='hold'?(selectedIds.length||Number(!!selected)):radialWheel!.ids.length}
        allLocked={(wheelMode!=='hold'?(selectedIds.length?selectedIds:(selected?[selected]:[])):radialWheel!.ids).every(id=>state.objects.find(o=>o.id===id)?.locked)}
        pointerId={wheelMode!=='hold'?null:radialWheel!.pointerId}
        tapLabel={(wheelMode!=='hold'?(selectedIds.length?selectedIds:(selected?[selected]:[])):radialWheel!.ids).some(id=>{const card=state.objects.find(o=>o.id===id);return card&&((card.rotation%360)+360)%360!==0;})?'Untap':'Tap'}
        onChoose={action=>{
          const targets=wheelMode!=='hold'?(selectedIds.length?selectedIds:(selected?[selected]:[])):radialWheel!.ids;
          if(targets.length)callbacks.current.onRadialAction(targets,action);
          if(wheelMode==='hold')setRadialWheel(null);
          wheelPointer.current=null;
        }}
        onCancel={()=>{if(wheelMode==='hold')setRadialWheel(null);wheelPointer.current=null;}}
        onExpandedChange={expanded=>interfaceAction.current(expanded?'Expand':'Collapse',
          'Action radial',expanded?'Show actions':'Hide actions')}
      />
      </div>
    </div>}
    {tableControlPrefs.controlMode==='radial'&&gestureMenu&&(()=>{
      const item=state.objects.find(o=>o.id===gestureMenu.id);
      if(!item)return null;
      const ownerLocked=!!item.owner&&item.owner!=='local'&&item.owner!==actorId;
      const actions=cardGestureOptions(item,state.kind);
      const fire=(action:CardGestureAction)=>{
        if(action==='inspect'){setGestureMenu(m=>m?{...m,inspect:!m.inspect}:null);return;}
        if(ownerLocked)return;
        callbacks.current.onGestureAction(item.id,action);
        if(action!=='counter-add'&&action!=='counter-remove')setGestureMenu(null);
      };
      return <div className="tcg-card-gesture-layer" onPointerDown={e=>e.stopPropagation()}>
        <div className="tcg-card-action-menu" style={{left:gestureMenu.x,top:gestureMenu.y}}
          role="dialog" aria-label={'Card actions for '+item.name}>
          <header><span><strong>{item.name}</strong><small>{item.zone} · {item.kind}
            {item.counters?' · '+item.counters+' counters':''}</small></span>
            <button type="button" aria-label="Close card actions"
              onClick={()=>setGestureMenu(null)}>×</button></header>
          {ownerLocked&&<p className="tcg-menu-locked">This card belongs to another player. Its actions are locked.</p>}
          {(['quick','piles','other'] as const).map(group=>{
            const options=actions.filter(a=>a.group===group);
            return options.length>0?<section key={group}>
              <small className="tcg-menu-group">{group==='quick'?'CARD':group==='piles'?'PILES':'MORE'}</small>
              <div className="tcg-card-action-grid">{options.map(option=>
                <button key={option.action} type="button"
                  disabled={ownerLocked&&option.action!=='inspect'}
                  onClick={()=>fire(option.action)}>{option.label}</button>)}</div>
            </section>:null;
          })}
          {gestureMenu.inspect&&<div className="tcg-card-inspect">
            {item.faceUrl&&<img src={item.faceUrl} alt={item.name}/>}
            <p>{item.description||'No additional card details.'}</p>
          </div>}
          <footer>Drag: move one · Hold + drag: stack · Double-tap: tap/untap</footer>
        </div>
      </div>;
    })()}
    {/* Our own name/seat tag lives in the unified book shelf outside
        the canvas in ALL views. Do not create a duplicate bottom tag. */}
    {eyeView.kind==='targeting'&&<div className="opponent-target-prompt" role="status">
      <span>Choose an opponent's mat or seat</span>
      <button type="button" onClick={()=>{selectView({kind:'overview',opponent:null});resetCamera.current();}}>Cancel</button>
    </div>}
  </div>;
}
