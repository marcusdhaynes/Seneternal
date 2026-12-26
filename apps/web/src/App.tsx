import {readTurnOrbColors,writeTurnOrbColors} from './lib/ScoreOrbScene';
import {accountStorage as localStorage} from './lib/accountStorage';
import {AccountCloud,readCloudRecords,recordKey,roomKey,setCloudResume,cloudResume,resumeKey,meaningfulGame,forgetOwnSave,type CloudRecords,type CloudStatus} from './lib/accountCloud';
import type {Account} from './lib/seneternalAccount.mjs';
import {Component,lazy,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState,type ChangeEvent,type CSSProperties,type ReactNode,type SetStateAction} from 'react';
import {createPortal} from 'react-dom';
import {SomnielAccount} from './components/SomnielAccount';
import type {TableRadialAction} from './lib/radialPlacement';
import {DEFAULT_TABLE_CONTROL_PREFS,normalizeTableControlPrefs,type TableControlPrefs,type RadialCorner} from './lib/tableControlPrefs';
import {normalizeHeldHandPrefs,type HeldHandPrefs} from './lib/heldHandPrefs';
import type {RoomChatMessage,RoomParticipant,RoomPause,RoomReveal,RoomExtras} from './lib/roomSocial';
import RoomVoice from './components/RoomVoice';
import {UserRound,MessageCircle,UserRoundPlus,Send,GripHorizontal,UserRoundMinus,RotateCcw,Pause,LogOut} from 'lucide-react';
import {bookCoverRevision,hasCustomBookCover,installBookCoverArtwork,resetBookCoverArtwork} from './lib/bookCoverArtwork';
import {FolioFit,FolioList,FolioPager} from './components/FolioPages';
import {FolioPageControls} from './components/FolioPageControls';
import {fitFolioLeaf,type FolioSide} from './lib/folioLeafZoom';
import {settingsBookScale,SETTINGS_FOLIO_WIDTH,SETTINGS_FOLIO_HEIGHT} from './lib/settingsBookScale';
import {BOOK_FREE_SCALES,normalizeBookFreeScale,type BookFreeScale} from './lib/bookDrawerPlacement';
import {UpdateBanner,UpdatesSection} from './updates';
import {ArrowLeft,BookOpen,Check,ChevronRight,Code2,Copy,Dices,Download,FlipHorizontal,Globe2,Layers,Link2,Minus,Package,Play,Plus,RotateCw,Save,Search,Settings2,ShieldCheck,Shuffle,SkipForward,Trash2,Upload,Users,Wifi,WifiOff,X,Zap} from 'lucide-react';
import {applyCommand,createGame,createId,gameFromPack,parseGamePack,replay,expireThrownDice,thrownDieDeadlines,THROWN_DIE_LIFETIME_MS,type Command,type EventRecord,type GameKind,type GamePack,type GameState,type PlayMode,type TableObject,BOARD_CENTER,tcgMatCells,tcgMatLocal,tcgDropZone,TCG_MAT,TCG_MAT_WIDTH,TCG_MAT_HEIGHT,isTcgRemoveDrop,cardStackMembers,defaultPlaymatAppearance,normalizePlaymatAppearance,type PlaymatAppearance,type SharedAppearance,type RoomHistorySummary} from '@seneternal/core';
import {runLua,SAMPLE_LUA} from '@seneternal/lua';
import TableCanvas from './components/TableCanvas';
import PerspectiveTable,{type CameraMode} from './components/CameraTable3D';
import LockedBattleCamera from './components/LockedBattleCamera';
const CAMERA_LABELS:Record<CameraMode,string>={flat:'Overhead',tcg:'3D Table',free:'3D Table'};
class CameraBoundary extends Component<{children:ReactNode;onExit:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<div role="alert" style={{position:'absolute',inset:0,zIndex:140,display:'grid',placeContent:'center',background:'#19201d',color:'#f0d7a0'}}>Perspective renderer unavailable.<button onClick={this.props.onExit}>Return to overhead</button></div>:this.props.children;}
}
import {DEFAULT_TABLE_MATERIALS,TABLE_MATERIAL_OPTIONS,normalizeTableMaterials,normalizeTextureQuality,materialPreviewColor,materialPreviewImage,materialFamily,type TableMaterialId,type TableMaterials,type TextureQuality} from './lib/tableMaterials';
import {EMERALD_FELT_REFERENCE_URL} from './lib/emeraldFeltReference';
import {GRAY_FELT_REFERENCE_URL} from './lib/grayFeltReference';
import {formatLatestAction} from './lib/actionDisplay';
import {canStepHistory,stepHistory,type HistoryDirection} from './lib/historyTimeline';
import {mergeReceipt,parseReplayFile,receiptForCommand,receiptTimestamp,RECEIPT_SCHEMA,
  type ReceiptRow} from './lib/actionReceipt';
import {DEFAULT_COIN_APPEARANCE,type CoinAppearance,type CoinFinish} from './components/CoinArt';
import {DICE_THEMES,DICE_SIDES,DEFAULT_DICE_APPEARANCE,
  normalizeDiceAppearance,type DiceAppearance,type DiceThemeId,diceLabel}
  from './lib/diceThemes';
import TcgDeckBuilder from './components/TcgDeckBuilder';
import {SavedDeckbox} from './components/SavedDeckbox';
import {currentDeckboxGame,rememberedDeckboxGame,rememberDeckboxGame} from './lib/deckboxContext';
import {readDecks,type SavedDeck} from './lib/deckWorkspace';
import {runDeckLua,deckLuaContext} from './lib/deckRules';
import {tcgCardBack,cachedTcgCatalog,type TcgId} from './lib/tcgCatalog';
import PlaymatEditor from './components/PlaymatEditor';
import TableAppearancePreview from './components/TableAppearancePreview';
import PersonalDrawer from './components/PersonalDrawer';
import {RoomConnection,defaultRelay,isManagedRelay,isLegacyRelay,DEFAULT_RELAY} from './lib/network';
import {choosePseudoBotAction} from './lib/bot';
import {directUpload,downloadText,getPacks,importPackFile,importPackUrl,rememberPack} from './lib/storage';

type Book = 'seneternal'|'games'|'settings';
type BookDock='left'|'right'|'free'|'hidden';
function materialSwatchStyle(id:TableMaterialId,custom:string|null):CSSProperties{
  const base=materialPreviewColor(id);
  if(id==='custom-pattern'&&custom)
    return {backgroundColor:base,backgroundImage:`url("${custom}")`,backgroundSize:'cover'};
  const image=id==='emerald-felt-tile'?EMERALD_FELT_REFERENCE_URL:
    id==='gray-felt-tile'?GRAY_FELT_REFERENCE_URL:materialPreviewImage(id);
  return {backgroundColor:base,backgroundImage:`url("${image}")`,backgroundSize:'cover'};
}
type BookOffset={x:number;y:number};
const BOOK_POSITION_KEY='seneternal.book.position.v4';
const PREVIOUS_BOOK_POSITION_KEY='seneternal.book.position.v3';
function initialBookPlacement():{dock:BookDock;offset:BookOffset}{
  try{
    const current=localStorage.getItem(BOOK_POSITION_KEY);
    const saved=JSON.parse(current??localStorage.getItem(PREVIOUS_BOOK_POSITION_KEY)??'null');
    // Migrate old default positions; retain deliberately moved books.
    if(saved?.dock==='free'&&Number.isFinite(saved.offset?.x)&&Number.isFinite(saved.offset?.y)&&
       (current!==null||saved.offset.x!==0||saved.offset.y!==0))return {dock:'free',offset:saved.offset};
  }catch{/* Storage is optional. */}
  return {dock:'left',offset:{x:0,y:0}};
}
type GamePage = 'all'|'recent'|'library'|'import'|'export'|'miniature'|'storage'|'tools'|'tcg-tools'|'starter'|'history';
const SETTINGS_GROUPS=[
  {name:'Appearance',items:[
    {id:'appearance',label:'Table & Surfaces',description:'Materials, floor, resolution',keywords:'texture quality gallery wood rim felt slate'},
    {id:'floor-image',label:'Custom Floor',description:'Import a repeating image',keywords:'upload custom floor tile pattern'},
    {id:'playmat',label:'Playmat Finish',description:'Fabric, shadows, bevels',keywords:'matte sandy glossy texture opacity'},
    {id:'mat-artwork',label:'Playmat Artwork',description:'Upload or link an image',keywords:'artwork background image upload repeat span'},
    {id:'mat-placement',label:'Card Placement',description:'Snapping and free placement',keywords:'snapping merged sections free cards'},
    {id:'mat-trays',label:'Mat Labels & Trays',description:'Label scale and wood finish',keywords:'labels wood boxes'},
    {id:'pieces',label:'Dice Designs',description:'Sets and finishes',keywords:'die theme appearance'},
    {id:'dice-individual',label:'Individual Dice',description:'Per-die overrides',keywords:'die overrides'},
    {id:'coins',label:'Coins',description:'Finish, size and inscription',keywords:'token inscription shine rim depth'},
    {id:'interface',label:'Book & Interface',description:'Cover, buttons, hover',keywords:'position dock drawer scale size merge transparency opacity delay'}]},
  {name:'Gameplay',items:[
    {id:'general',label:'Controls & Player',description:'Control style, seat, gestures, game mode',keywords:'name select hold deselect hand radial card controls'},
    {id:'dice-controls',label:'Dice Interactions',description:'Hold and lifetime',keywords:'dice pickup throw coin'},
    {id:'session',label:'Current Table',description:'Session and reset',keywords:'reset clear table moves'},
    {id:'deckbuilder',label:'Deckbuilder',description:'Build and import decks',keywords:'cards load'},
    {id:'multiplayer',label:'Play Together',description:'Create, join and invite',keywords:'online invitation'},
    {id:'rooms',label:'Saved Rooms',description:'Resume online games',keywords:'online saved rooms'},
    {id:'hosting',label:'Online Hosting',description:'Server connection',keywords:'relay server connection hosting'}]},
  {name:'System',items:[
    {id:'help',label:'Help & Guides',description:'Camera, stacks, dice',keywords:'zoom pan eye castle instructions shortcuts'},
    {id:'scripting',label:'Advanced',description:'Lua scripting',keywords:'code worker execute'},
    {id:'updates',label:'Updates & Version',description:'Installed build and updates',keywords:'release refresh check version'}]}
] as const;
type SettingsItem=typeof SETTINGS_GROUPS[number]['items'][number];
type SettingsPage=SettingsItem['id'];
const SETTINGS_ITEMS=SETTINGS_GROUPS.flatMap<SettingsItem>(group=>[...group.items]);
type SavedSession = {id:string;title:string;updated:number;initial:GameState;game:GameState;history:EventRecord[];seat?:number;
  redoStack?:EventRecord[];receipt?:ReceiptRow[]};
const KINDS:{id:GameKind;label:string;description:string;symbol:string}[]=[
  {id:'sandbox',label:'Sandbox',description:'An open table with no rules.',symbol:'◈'},
  {id:'boardgame',label:'Board Games',description:'Boards, tiles, pawns and strategy.',symbol:'♟'},
  {id:'tcg',label:'Trading Card Games',description:'Cards, decks, hands and battles.',symbol:'▤'},
  {id:'rpg',label:'Tabletop RPGs',description:'Campaigns, maps and characters.',symbol:'⚔'},
  {id:'wargame',label:'Wargames',description:'Miniatures and tactical encounters.',symbol:'♜'},
  {id:'dice',label:'Dice & Tiles',description:'Dice, dominoes and tabletop classics.',symbol:'⚄'},
  {id:'party',label:'Party Games',description:'Quick games with friends.',symbol:'✦'},
  {id:'custom',label:'Custom Games',description:'Build whatever you can imagine.',symbol:'✳'}
];
const ACTOR_KEY='seneternal.actor.v1';
const TOKEN_KEY='seneternal.player-token.v1';
const ONLINE_ROOMS_KEY='seneternal.online-rooms.v1';
type OnlineRoom={room:string;endpoint:string;updated:number;seat:number|null;actor?:string;token?:string};
function onlineRooms():OnlineRoom[]{
  try{
    const list=JSON.parse(localStorage.getItem(ONLINE_ROOMS_KEY)||'[]');
    return Array.isArray(list)?list.filter((item):item is OnlineRoom=>
      typeof item?.room==='string'&&typeof item?.endpoint==='string'):[];
  }catch{return [];}
}
function playerToken():string{
  let saved='';
  try{saved=localStorage.getItem(TOKEN_KEY)||'';}catch{}
  if(/^[a-f0-9]{64}$/i.test(saved))return saved;
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  const fresh=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
  try{localStorage.setItem(TOKEN_KEY,fresh);}catch{}
  return fresh;
}
function normalizeRelay(raw:string):string{
  const value=raw.trim();
  const url=new URL(value);
  if(url.protocol==='https:')url.protocol='wss:';
  if(url.protocol==='http:')url.protocol='ws:';
  if(url.protocol!=='ws:'&&url.protocol!=='wss:')throw Error('Enter the HTTPS or WSS address of your Seneternal relay.');
  if(location.protocol==='https:'&&url.protocol!=='wss:')throw Error('Online Seneternal requires a secure HTTPS or WSS address.');
  if(url.username||url.password||url.search||url.hash)throw Error('Invalid relay address.');
  return isManagedRelay(url.href)?url.origin+url.pathname.replace(/\/$/,''):url.origin;
}
function inviteUrl(room:string,endpoint:string):string{
  const url=new URL(window.location.href);
  url.searchParams.set('room',room);
  url.searchParams.set('relay',endpoint);
  return url.href;
}
const RECENT_KEY='seneternal.recent.v1';
const LAST_SESSION_KEY='seneternal.last-play-session.v1';
const REWIND_SESSION_KEY='seneternal.rewind-play-session.v1';
const MERGE_OPACITY_KEY='seneternal.merge-control-opacity.v1';
const MERGE_DELAY_KEY='seneternal.merge-hover-delay.v2';
const PREVIOUS_MERGE_DELAY_KEY='seneternal.merge-hover-delay.v1';
const LEGACY_PLAYMAT_KEY='seneternal.playmat.appearance.v1';
const PLAYMAT_KEY_PREFIX='seneternal.playmat.appearance.v2.';
const scopedPlaymatKey=(playerId:string)=>PLAYMAT_KEY_PREFIX+encodeURIComponent(playerId);
function storedPlaymatAppearance(playerId:string):PlaymatAppearance{
  try{
    const own=localStorage.getItem(scopedPlaymatKey(playerId));
    if(own!==null)return normalizePlaymatAppearance(JSON.parse(own));
    // One-time migration: attach the earlier browser-wide appearance to
    // the player identity already established on this installation.
    // Remove the old key so subsequent identities do not inherit it.
    const legacy=localStorage.getItem(LEGACY_PLAYMAT_KEY);
    if(legacy!==null){
      const migrated=normalizePlaymatAppearance(JSON.parse(legacy));
      localStorage.setItem(scopedPlaymatKey(playerId),JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_PLAYMAT_KEY);
      return migrated;
    }
  }catch{/* Storage missing or damaged; use built-in look. */}
  return defaultPlaymatAppearance();
}
const MERGE_OPACITY_DEFAULT=.16;
const MERGE_DELAY_DEFAULT=250;
function storedPreference(key:string,fallback:number,min:number,max:number):number{
  try{
    const raw=localStorage.getItem(key);
    if(raw===null)return fallback;
    const value=Number(raw);
    return Number.isFinite(value)&&value>=min&&value<=max?value:fallback;
  }catch{return fallback;}
}
function storedMergeHoverMs():number{
  try{
    const newer=localStorage.getItem(MERGE_DELAY_KEY);
    if(newer!==null)return storedPreference(MERGE_DELAY_KEY,MERGE_DELAY_DEFAULT,100,2500);
    const older=localStorage.getItem(PREVIOUS_MERGE_DELAY_KEY);
    if(older!==null){
      const previous=Number(older);
      // Version 1 automatically persisted its 500 ms default on first visit.
      // Migrate that original default to 250 ms; retain other custom timings.
      if(Number.isFinite(previous)&&previous>=100&&previous<=2500&&previous!==500)return previous;
    }
  }catch{/* Storage unavailable. */}
  return MERGE_DELAY_DEFAULT;
}
function emptyTable():GameState{return {...createGame('sandbox'),objects:[],players:[],message:'A fresh table. Open a book to begin.'};}
function localActor(){try{let id=localStorage.getItem(ACTOR_KEY);if(!id){id='player_'+createId();localStorage.setItem(ACTOR_KEY,id);}return id;}catch{return 'player-local';}}
/** Every saved-session entrypoint must drop expired physical dice and
 * flipcoins BEFORE they can reappear on the renderer. */
function pruneSession(s:SavedSession):SavedSession{
  const now=Date.now();
  return {...s,game:expireThrownDice(s.game,now,s.history),
    initial:expireThrownDice(s.initial,now,s.history)};
}
function recentGames():SavedSession[]{
  try{
    const value=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]');
    return Array.isArray(value)?value.filter((s):s is SavedSession=>
      !!s&&s.game?.version===1&&Array.isArray(s.game.objects)&&Array.isArray(s.history))
      .map(pruneSession):[];
  }catch{return [];}
}
function lastSession():SavedSession|null{
 try{
  const session=JSON.parse(localStorage.getItem(LAST_SESSION_KEY)||'null') as SavedSession|null;
  return session&&typeof session.id==='string'&&session.game?.version===1&&
    Array.isArray(session.game.objects)&&Array.isArray(session.history)?pruneSession(session):null;
 }catch{return null;}
}
const json=(value:unknown)=>JSON.stringify(value,null,2);
const nameFor=(kind:GameKind)=>KINDS.find(k=>k.id===kind)?.label||kind;
const Tabs=({items,active,change}:{items:{id:string;label:string}[];active:string;change:(value:string)=>void})=><div className="book-tabs" role="tablist">{items.map(item=><button role="tab" aria-selected={active===item.id} className={active===item.id?'current':''} key={item.id} onClick={()=>change(item.id)}>{item.label}</button>)}</div>;

export default function App(){
  const [accountOpen,setAccountOpen]=useState(false),[accountSignedIn,setAccountSignedIn]=useState(false);
  const [showAccountGames,setShowAccountGames]=useState(false);
  const [cloudSession,setCloudSession]=useState<{account:Account;id:string}|null>(null);
  const [authReady,setAuthReady]=useState(false),[cloudReady,setCloudReady]=useState(false);
  const [cloudStatus,setCloudStatus]=useState<CloudStatus>('Connecting'),[cloudDetail,setCloudDetail]=useState('');
  const cloud=useRef<AccountCloud|null>(null);
  const cloudCapture=useRef<()=>CloudRecords>(()=>readCloudRecords());
  const cloudUpdate=useRef<(updates:CloudRecords,initial:boolean,foreground:boolean,forks:Map<string,string>)=>void>(()=>{});
  const localActionAt=useRef(0);
  const [pauseInfo,setPauseInfo]=useState<RoomPause>(null),[incomingReveal,setIncomingReveal]=useState<RoomReveal|null>(null),[roomExtras,setRoomExtras]=useState<RoomExtras>({pause:null,reveals:[],voicePeers:[],signals:[]});
  const seenReveals=useRef(new Set<string>());
  const [viewRequest,setViewRequest]=useState<{kind:'me'|'single'|'multiple';serial:number}>();
  const [focusKind,setFocusKind]=useState<'me'|'single'|'multiple'>('me');
  const [battleActive,setBattleActive]=useState(false),[targetingActive,setTargetingActive]=useState(false);
  const [userMenu,setUserMenu]=useState(false);
  const [focusExpanded,setFocusExpanded]=useState(false);
  const focusChoiceRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!focusExpanded)return;const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!focusChoiceRef.current?.contains(e.target))setFocusExpanded(false);};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setFocusExpanded(false);};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[focusExpanded]);
  const [chatPosition,setChatPosition]=useState<{x:number;y:number}|null>(()=>{try{const p=JSON.parse(localStorage.getItem('seneternal.chat-position.v1')||'null');return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:null;}catch{return null;}});
  const chatPanel=useRef<HTMLElement|null>(null);
  const [goldSize,setGoldSize]=useState(()=>{try{const n=Number(localStorage.getItem('seneternal.gold-control-size.v1'));return n>=22&&n<=46?n:34;}catch{return 34;}});
  const [goldSizeOpen,setGoldSizeOpen]=useState(false);
  useEffect(()=>{const resize=(e:Event)=>{const action=(e as CustomEvent<string>).detail;if(action==='close')setGoldSizeOpen(false);else if(action==='toggle')setGoldSizeOpen(o=>!o);};window.addEventListener('seneternal-linked-dock-resize',resize);return()=>window.removeEventListener('seneternal-linked-dock-resize',resize);},[]);
  useEffect(()=>{if(!goldSizeOpen)return;const outside=(e:PointerEvent)=>{if(!(e.target instanceof Element)||!e.target.closest('.seneternal-gold-size-popover,.seneternal-chat-grip'))setGoldSizeOpen(false);};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[goldSizeOpen]);
  const [sizeAnchor,setSizeAnchor]=useState({left:0,top:0});
  useLayoutEffect(()=>{if(!goldSizeOpen)return;const dock=chatPanel.current,root=dock?.parentElement;if(!dock||!root)return;const place=()=>{const a=dock.getBoundingClientRect(),b=root.getBoundingClientRect();setSizeAnchor({left:Math.max(0,Math.min(b.width-44,a.left-b.left)),top:Math.max(0,Math.min(b.height-150,a.top-b.top>=150?a.top-b.top-150:a.bottom-b.top+4))});};place();const resize=new ResizeObserver(place);resize.observe(root);resize.observe(dock);return()=>resize.disconnect();},[goldSizeOpen,goldSize,chatPosition]);
  useEffect(()=>{document.documentElement.style.setProperty('--seneternal-gold-control-size',goldSize+'px');try{localStorage.setItem('seneternal.gold-control-size.v1',String(goldSize));}catch{}},[goldSize]);
  const startChatMove=(e:React.PointerEvent<HTMLElement>)=>{if(e.button!==0||!chatPanel.current||e.target instanceof Element&&e.target.closest('button'))return;e.preventDefault();const node=chatPanel.current,root=node.parentElement;if(!root)return;const r=node.getBoundingClientRect(),b=root.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;const id=e.pointerId;const startX=e.clientX,startY=e.clientY;let moved=false;const move=(v:PointerEvent)=>{if(v.pointerId!==id)return;if(!moved&&Math.hypot(v.clientX-startX,v.clientY-startY)<5)return;moved=true;setGoldSizeOpen(false);const p={x:Math.max(0,Math.min(Math.max(0,b.width-node.offsetWidth),v.clientX-b.left-dx)),y:Math.max(0,Math.min(Math.max(0,b.height-node.offsetHeight),v.clientY-b.top-dy))};node.style.left=p.x+'px';node.style.top=p.y+'px';node.style.right='auto';node.style.bottom='auto';};const up=(v:PointerEvent)=>{if(v.pointerId!==id)return;window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);if(!moved){if(v.type==='pointerup')setGoldSizeOpen(o=>!o);return;}const p={x:parseFloat(node.style.left),y:parseFloat(node.style.top)};if(Number.isFinite(p.x)&&Number.isFinite(p.y)){setChatPosition(p);try{localStorage.setItem('seneternal.chat-position.v1',JSON.stringify(p));}catch{}}};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);};
  const [cameraMode,setCameraMode]=useState<CameraMode>(()=>{try{const prefs=normalizeTableControlPrefs(JSON.parse(localStorage.getItem('seneternal.table-control-prefs.v1')||'null'));return prefs.startupCamera==='overhead'||prefs.controlMode==='radial'?'flat':'tcg';}catch{return 'tcg';}});
  const [initialSeated,setInitialSeated]=useState(cameraMode!=='flat');
  const [seatedCameraRequest,setSeatedCameraRequest]=useState(0);
  const [radialPaused,setRadialPaused]=useState(false),[radialMuted,setRadialMuted]=useState(false),[chatOpen,setChatOpen]=useState(false),[rosterOpen,setRosterOpen]=useState(false);
  const [chatMessages,setChatMessages]=useState<RoomChatMessage[]>([]),[chatDraft,setChatDraft]=useState(''),[participants,setParticipants]=useState<RoomParticipant[]>([]),[roomOwner,setRoomOwner]=useState(false);
  const [chatRead,setChatRead]=useState(0);
  useEffect(()=>{if(chatOpen)setChatRead(chatMessages.at(-1)?.at??0);},[chatOpen,chatMessages]);
  const [tableControlPrefs,setTableControlPrefs]=useState<TableControlPrefs>(()=>{try{return normalizeTableControlPrefs(JSON.parse(localStorage.getItem('seneternal.table-control-prefs.v1')||'null'));}catch{return {...DEFAULT_TABLE_CONTROL_PREFS};}});
  useEffect(()=>{const node=chatPanel.current;if(!node||!chatPosition||!node.classList.contains('seneternal-unified-dock'))return;const fit=()=>{const root=node.parentElement;if(!root||root.dataset.linkedTableDocks==='true')return;node.style.left=Math.max(0,Math.min(chatPosition.x,root.clientWidth-node.offsetWidth))+'px';node.style.top=Math.max(0,Math.min(chatPosition.y,root.clientHeight-node.offsetHeight))+'px';};fit();const observer=new ResizeObserver(fit);observer.observe(node);if(node.parentElement)observer.observe(node.parentElement);return()=>observer.disconnect();},[chatPosition,chatOpen,rosterOpen,userMenu,tableControlPrefs.controlMode]);
  useEffect(()=>{try{localStorage.setItem('seneternal.table-control-prefs.v1',JSON.stringify(tableControlPrefs));}catch{}},[tableControlPrefs]);
  const changeControlMode=(mode:'card'|'radial')=>{setInitialSeated(mode==='card'&&tableControlPrefs.startupCamera!=='overhead');setCameraMode(mode==='card'&&tableControlPrefs.startupCamera!=='overhead'?'tcg':'flat');setTableControlPrefs(p=>({...p,controlMode:mode,startupCamera:mode==='radial'?'overhead':p.startupCamera}));setUserMenu(false);setChatOpen(false);setRosterOpen(false);setViewRequest(undefined);setFocusExpanded(false);};
  const [showOpponentDrawers,setShowOpponentDrawers]=useState(()=>{try{return localStorage.getItem('seneternal.show-opponent-drawers.v1')!=='false';}catch{return true;}});
  const [showOpponentDrawerContents,setShowOpponentDrawerContents]=useState(()=>{try{return localStorage.getItem('seneternal.show-opponent-drawer-content.v1')==='true';}catch{return false;}});
  useEffect(()=>{try{localStorage.setItem('seneternal.show-opponent-drawers.v1',String(showOpponentDrawers));localStorage.setItem('seneternal.show-opponent-drawer-content.v1',String(showOpponentDrawerContents));}catch{}},[showOpponentDrawers,showOpponentDrawerContents]);
  const [galleryPreview]=useState(()=>new URLSearchParams(window.location.search).get('somnielPreview')==='tcg');
  const [previewGame]=useState(()=>galleryPreview?createGame('tcg'):null);
  const [restored]=useState(()=>galleryPreview?null:lastSession());
  const [game,setGame]=useState<GameState>(()=>previewGame??restored?.game??emptyTable());
  const [initial,setInitial]=useState<GameState>(()=>previewGame??restored?.initial??emptyTable());
  const [history,renderHistory]=useState<EventRecord[]>(()=>restored?.history??[]);
  const [redoStack,renderRedoStack]=useState<EventRecord[]>(()=>restored?.redoStack??[]);
  // A rapid click sequence must advance the actual cursor, not replay
  // the same stale render closure while React batches state updates.
  const historyRef=useRef(history),redoRef=useRef(redoStack);
  const setHistory=(value:SetStateAction<EventRecord[]>)=>{
    const next=typeof value==='function'?value(historyRef.current):value;
    historyRef.current=next;renderHistory(next);
  };
  const setRedoStack=(value:SetStateAction<EventRecord[]>)=>{
    const next=typeof value==='function'?value(redoRef.current):value;
    redoRef.current=next;renderRedoStack(next);
  };
  const [receipt,setReceipt]=useState<ReceiptRow[]>(()=>mergeReceipt(
    restored?.receipt,previewGame??restored?.initial??emptyTable(),restored?.history??[]));
  const current=useRef(game);current.current=game;
  const sessionId=useRef(restored?.id??createId());
  const [recent,setRecent]=useState<SavedSession[]>(recentGames);
  const [book,setBook]=useState<Book|null>(null);
  const [folioZoom,setFolioZoom]=useState<FolioSide|null>(null);
  const folioReaderRef=useRef<HTMLElement>(null);
  const folioShellRef=useRef<HTMLDivElement>(null);
  const [folioTransform,setFolioTransform]=useState<string|undefined>();
  useLayoutEffect(()=>{setFolioZoom(null);setFolioTransform(undefined);},[book]);
  const [bookDesign,setBookDesign]=useState<'tiny'|'dragon'|'journal'|'arcane'|'strapped'>(()=>(localStorage.getItem('seneternal.book.design') as 'tiny'|'dragon'|'journal'|'arcane'|'strapped')||'dragon');
  // The physical tome always rests on exposed tabletop space and retains
  // its user-adjusted location across games, modes and app sections.
  const [coverRevision,setCoverRevision]=useState(bookCoverRevision);
  const [coverBusy,setCoverBusy]=useState(false);
  const [coverMessage,setCoverMessage]=useState('');
  const [bookDock,setBookDock]=useState<BookDock>(()=>initialBookPlacement().dock);
  const [bookOffset,setBookOffset]=useState<BookOffset>(()=>initialBookPlacement().offset);
  const [bookFreeScale,setBookFreeScale]=useState<BookFreeScale>(()=>{try{return normalizeBookFreeScale(localStorage.getItem('seneternal.book.free-scale.v1'));}catch{return 2;}});
  useEffect(()=>{try{localStorage.setItem('seneternal.book.free-scale.v1',String(bookFreeScale));}catch{}},[bookFreeScale]);
  const [tableMaterials,setTableMaterials]=useState<TableMaterials>(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('seneternal.table.materials.v1')||'null');
      const normalized=normalizeTableMaterials(saved);
      // One-time migration of the old all-default green-on-green room.
      // Explicitly different material combinations and custom floor images
      // remain unchanged. The former emerald floor remains selectable.
      const key='seneternal.floor.realism.migrated.v2';
      if(!localStorage.getItem(key)){
        localStorage.setItem(key,'1');
        if(saved?.table==='emerald-felt'&&saved?.rim==='walnut'&&saved?.floor==='emerald-felt-tile')
          return {...normalized,floor:'slate'};
      }
      return normalized;
    }catch{return {...DEFAULT_TABLE_MATERIALS};}
  });
  useEffect(()=>{try{localStorage.setItem('seneternal.table.materials.v1',JSON.stringify(tableMaterials));}catch{}},[tableMaterials]);
  const [materialPreviewSurface,setMaterialPreviewSurface]=useState<keyof TableMaterials>('table');
  const [textureQuality,setTextureQuality]=useState<TextureQuality>(()=>{
    try{return normalizeTextureQuality(localStorage.getItem('seneternal.texture.quality.v1')??'balanced');}
    catch{return 'balanced';}
  });
  useEffect(()=>{try{localStorage.setItem('seneternal.texture.quality.v1',textureQuality);}catch{}},[textureQuality]);
  const [customFloorPattern,setCustomFloorPattern]=useState<string|null>(()=>{
    try{
      const saved=localStorage.getItem('seneternal.floor.repeat-image.v1');
      return saved?.startsWith('data:image/')&&saved.length<3_000_000?saved:null;
    }catch{return null;}
  });
  const [floorPatternError,setFloorPatternError]=useState('');
  const importFloorPattern=async(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.currentTarget.files?.[0];event.currentTarget.value='';
    if(!file)return;
    if(!/^image\/(?:png|jpeg|webp)$/.test(file.type)||file.size>12_000_000){
      setFloorPatternError('Choose a PNG, JPG or WebP image under 12 MB.');return;
    }
    try{
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');
      if(!context)throw Error('Canvas is unavailable');
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      // Preserve native source detail up to 2048px instead of discarding
      // 93.75% of its pixels at the old 512px import limit. WebP avoids
      // exhausting the browser's small per-origin localStorage allocation.
      const tile=canvas.toDataURL('image/webp',.94);
      if(tile.length>2_500_000)throw Error('Pattern is too large after resizing');
      localStorage.setItem('seneternal.floor.repeat-image.v1',tile);
      setCustomFloorPattern(tile);
      setTableMaterials(current=>({...current,floor:'custom-pattern'}));
      setFloorPatternError('');
    }catch(error){
      setFloorPatternError('Could not save the floor tile locally: '+String(error));
    }
  };
  useEffect(()=>{localStorage.setItem('seneternal.book.design',bookDesign)},[bookDesign]);
  useEffect(()=>{localStorage.setItem('seneternal.book.dock.v2',bookDock)},[bookDock]);
  useEffect(()=>{localStorage.setItem('seneternal.book.offset.v2',JSON.stringify(bookOffset))},[bookOffset]);
  useEffect(()=>{localStorage.setItem(BOOK_POSITION_KEY,JSON.stringify({dock:bookDock,offset:bookOffset}))},[bookDock,bookOffset]);
  // Token appearance and the Custom generator are independent user preferences.
  // Physical coin copies live in the normal replayable game state instead.


  const [tcgStudioOpen,setTcgStudioOpen]=useState(false);
  const [deckboxGame,setDeckboxGame]=useState<TcgId|null>(null);
  const [studioInitialGame,setStudioInitialGame]=useState<TcgId>(rememberedDeckboxGame);
  const [studioDeckId,setStudioDeckId]=useState<string|undefined>();
  const [gamesPage,setGamesPage]=useState<GamePage>('all');
  const [manualChapter,setManualChapter]=useState(1);
  const [materialPage,setMaterialPage]=useState(0);
  const [materialHover,setMaterialHover]=useState<TableMaterialId|null>(null);
  const [settingsPage,setSettingsPage]=useState<SettingsPage>('appearance');
  const [settingsSearch,setSettingsSearch]=useState('');
  const [materialSearch,setMaterialSearch]=useState('');
  const [materialFilter,setMaterialFilter]=useState<'all'|'felt'|'wood'|'stone'|'leather'|'metal'|'glass'|'custom'>('all');
  const visibleMaterials=TABLE_MATERIAL_OPTIONS.filter(material=>{
    if(material.id==='custom-pattern'&&materialPreviewSurface!=='floor')return false;
    const family=material.id==='custom-pattern'?'custom':materialFamily(material.id);
    return (materialFilter==='all'||materialFilter===family)&&
      (material.label+' '+material.id).toLowerCase().includes(materialSearch.trim().toLowerCase());
  });
  const chooseMaterialSurface=(surface:keyof TableMaterials)=>{
    setMaterialPreviewSurface(surface);
    if(materialFilter==='custom'&&surface!=='floor')setMaterialFilter('all');
  };

  const settingsBackdropRef=useRef<HTMLDivElement>(null);
  const [settingsScale,setSettingsScale]=useState(1);
  useLayoutEffect(()=>{
    if(!book)return;
    const node=settingsBackdropRef.current;if(!node)return;
    const measure=()=>{
      const css=getComputedStyle(node);
      const availableWidth=node.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
      const availableHeight=node.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
      setSettingsScale(settingsBookScale(availableWidth,availableHeight,window.innerWidth));
    };
    measure();
    const observer=new ResizeObserver(measure);observer.observe(node);
    window.addEventListener('resize',measure);
    return ()=>{observer.disconnect();window.removeEventListener('resize',measure);};
  },[book]);
  useEffect(()=>{setMaterialPage(0);setMaterialHover(null);},[materialSearch,materialFilter,materialPreviewSurface]);
  useEffect(()=>{setMaterialHover(null);},[book,settingsPage,materialPage]);
  const previewMaterials=materialHover?{...tableMaterials,[materialPreviewSurface]:materialHover}:tableMaterials;
  // Measure untransformed layout dimensions, even while a leaf is zoomed.
  // One uniform transform preserves the actual page, content and aspect ratio.
  useLayoutEffect(()=>{
    if(!book||!folioZoom){setFolioTransform(undefined);return;}
    const reader=folioReaderRef.current,shell=folioShellRef.current,backdrop=settingsBackdropRef.current;
    const spread=reader?.querySelector<HTMLElement>('.reader-spread');
    const page=spread?.querySelector<HTMLElement>('.reader-page-'+folioZoom);
    if(!reader||!shell||!backdrop||!spread||!page)return;
    const measure=()=>{
      const css=getComputedStyle(backdrop),b=backdrop.getBoundingClientRect(),r=shell.getBoundingClientRect();
      const pl=parseFloat(css.paddingLeft)||0,pr=parseFloat(css.paddingRight)||0;
      const pt=parseFloat(css.paddingTop)||0,pb=parseFloat(css.paddingBottom)||0;
      const fit=fitFolioLeaf({
        x:spread.offsetLeft+page.offsetLeft,y:spread.offsetTop+page.offsetTop,
        width:page.offsetWidth,height:page.offsetHeight
      },{x:b.left+pl-r.left,y:b.top+pt-r.top,width:b.width-pl-pr,height:b.height-pt-pb});
      if(fit)setFolioTransform('translate('+fit.x+'px,'+fit.y+'px) scale('+fit.scale+')');
    };
    measure();
    const observer=new ResizeObserver(measure);observer.observe(backdrop);observer.observe(shell);observer.observe(page);
    window.addEventListener('resize',measure);
    window.visualViewport?.addEventListener('resize',measure);
    return()=>{observer.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure);};
  },[book,folioZoom,settingsScale]);
  const toggleFolioZoom=(side:FolioSide)=>setFolioZoom(previous=>previous===side?null:side);
  const activeSettings=SETTINGS_ITEMS.find(item=>item.id===settingsPage)!;
  const settingsQuery=settingsSearch.trim().toLowerCase();
  const matchesSetting=(item:SettingsItem)=>
    settingsQuery.split(/\s+/).every(word=>(item.label+' '+item.description+' '+item.keywords).toLowerCase().includes(word));
  const [selected,setSelected]=useState<string|null>(null);
  const [turnColors,setTurnColors]=useState(readTurnOrbColors);
  const [seat,setSeat]=useState(()=>restored?.seat??0);
  const [mergeOpacity,setMergeOpacity]=useState(()=>storedPreference(MERGE_OPACITY_KEY,MERGE_OPACITY_DEFAULT,.05,.5));
  const [mergeHoverMs,setMergeHoverMs]=useState(storedMergeHoverMs);
  // Resolve identity before reading appearance. One player's saved playmat
  // can never be loaded as the default for another player identity.
  const [actor,setActor]=useState(localActor);
  const [playmat,setPlaymat]=useState<PlaymatAppearance>(()=>storedPlaymatAppearance(actor));
  const [labelScale,setLabelScale]=useState<number>(()=>storedPreference('seneternal.mat.label-scale.v1',1.25,.75,2));
  const [coinAppearance,setCoinAppearance]=useState<CoinAppearance>(()=>{try{
    const saved=JSON.parse(localStorage.getItem('seneternal.coin.appearance.v1')||'null');
    return saved&&['polished','brushed','matte','enamel'].includes(saved.finish)&&
      Number.isFinite(saved.shine)&&Number.isFinite(saved.bevel)&&Number.isFinite(saved.size)
      ?{finish:saved.finish,shine:Math.max(0,Math.min(100,saved.shine)),
        bevel:Math.max(0,Math.min(100,saved.bevel)),size:Math.max(.55,Math.min(1.3,saved.size))}
      :DEFAULT_COIN_APPEARANCE;
  }catch{return DEFAULT_COIN_APPEARANCE;}});
  const [diceHoldMs,setDiceHoldMs]=useState(()=>{
    try{const n=Number(localStorage.getItem('seneternal.dice.hold.ms'));
      return n>=100&&n<=1500?n:250;}catch{return 250;}
  });
  const [autoDeselect,setAutoDeselect]=useState(()=>localStorage.getItem('seneternal.selection.auto')!=='false');
  const [deselectMs,setDeselectMs]=useState(()=>{
    const n=Number(localStorage.getItem('seneternal.selection.idle.ms'));
    return Number.isFinite(n)&&n>=500&&n<=30000?n:3000;
  });
  const [cardViewHoldMs,setCardViewHoldMs]=useState(()=>{
    const n=Number(localStorage.getItem('seneternal.card.inspect.hold.ms'));
    return Number.isFinite(n)&&n>=100&&n<=1500?n:250;
  });
  // The held-hand presentation and the stationary-card selection gesture
  // are independent. Earlier versions accidentally wired one switch to both.
  const [handHoldView,setHandHoldView]=useState(()=>localStorage.getItem('seneternal.hand.hold.view')==='true'||localStorage.getItem('seneternal.hand.play00')==='true');
  const [heldHandPrefs,setHeldHandPrefs]=useState<HeldHandPrefs>(()=>{try{return normalizeHeldHandPrefs(JSON.parse(localStorage.getItem('seneternal.held-hand.prefs.v1')||'null'));}catch{return normalizeHeldHandPrefs(null);}});
  useEffect(()=>{try{localStorage.setItem('seneternal.held-hand.prefs.v1',JSON.stringify(heldHandPrefs));}catch{}},[heldHandPrefs]);
  const [holdSelectStacks,setHoldSelectStacks]=useState(()=>localStorage.getItem('seneternal.cards.hold.select')==='true');
  // The private held hand and the fourth public play row are mutually dependent.
  // Migrate either legacy preference into the single authoritative mode.
  const handPlayMode=handHoldView;
  useEffect(()=>{try{
    localStorage.setItem('seneternal.selection.auto',String(autoDeselect));
    localStorage.setItem('seneternal.selection.idle.ms',String(deselectMs));
    localStorage.setItem('seneternal.card.inspect.hold.ms',String(cardViewHoldMs));
    localStorage.setItem('seneternal.hand.hold.view',String(handHoldView));
    localStorage.setItem('seneternal.cards.hold.select',String(holdSelectStacks));
    localStorage.setItem('seneternal.hand.play00',String(handPlayMode));
  }catch{}},[autoDeselect,deselectMs,cardViewHoldMs,handHoldView,holdSelectStacks,handPlayMode]);
  // Thrown pieces are removed permanently at exactly 10 seconds.
  // The built-in dice/flipcoin generators in the tray are not disposable.
  const diceFadeMs=THROWN_DIE_LIFETIME_MS;
  const [diceAppearance,setDiceAppearance]=useState<DiceAppearance>(()=>{
    try{return normalizeDiceAppearance(JSON.parse(localStorage.getItem('seneternal.dice.appearance.v1')||'null'));}
    catch{return {...DEFAULT_DICE_APPEARANCE};}
  });
  const [customCoinText,setCustomCoinText]=useState<string>(()=>{
    try{
      const text=localStorage.getItem('seneternal.coin.custom.text.v1');
      return text!==null&&/^[0-9,+-]{0,20}$/.test(text)?text:'1';
    }catch{return '1';}
  });
  const [customCoinValue,setCustomCoinValue]=useState<number>(()=>{
    try{const saved=Number(localStorage.getItem('seneternal.coin.custom.v1'));
      return Number.isInteger(saved)&&saved>=1&&saved<=9999?saved:1;
    }catch{return 1;}
  });
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [packs,setPacks]=useState<GamePack[]>(getPacks);
  const [packUrl,setPackUrl]=useState('');
  const [packTitle,setPackTitle]=useState('My tabletop creation');
  const [assetName,setAssetName]=useState('New miniature');
  const [spriteUrls,setSpriteUrls]=useState('');
  const [signedUrl,setSignedUrl]=useState('');
  const [uploadFile,setUploadFile]=useState<File|null>(null);
  const [deckName,setDeckName]=useState('My first deck');
  const [cardName,setCardName]=useState('');
  const [cards,setCards]=useState([{name:'The Wanderer',amount:4},{name:'Moon Sentinel',amount:3},{name:'Golden Oracle',amount:2}]);
  const [script,setScript]=useState(SAMPLE_LUA);
  const [scriptOutput,setScriptOutput]=useState('');
  const [endpoint,setEndpoint]=useState(()=>defaultRelay(new URLSearchParams(window.location.search).get('relay')||localStorage.getItem('seneternal.ws')||import.meta.env.VITE_SENETERNAL_WS_URL));
  const [room,setRoom]=useState(()=>new URLSearchParams(window.location.search).get('room')||'');
  const [playerName,setPlayerName]=useState(()=>localStorage.getItem('seneternal.name')||'Player');
  const [onlineStatus,setOnlineStatus]=useState(()=>endpoint?'Ready to connect':'Hosting not configured · local table only');
  const [joinInput,setJoinInput]=useState(()=>new URLSearchParams(window.location.search).get('room')||'');
  const [hostingBusy,setHostingBusy]=useState(false);
  const [hostingHealth,setHostingHealth]=useState<'untested'|'ready'|'error'>('untested');
  const [createAfterSetup,setCreateAfterSetup]=useState(false);
  const [isConnected,setConnected]=useState(false);
  const [pendingDraws,setPendingDraws]=useState(0);
  const [onlineHistory,setOnlineHistory]=useState<RoomHistorySummary|null>(null);
  const [historyBusy,setHistoryBusy]=useState(false);
  const historyBusyRef=useRef(false);
  const [legacyInvite,setLegacyInvite]=useState('');
  const [onlineRoomsList,setOnlineRoomsList]=useState<OnlineRoom[]>(onlineRooms);
  const [replayAt,setReplayAt]=useState<number|null>(null);
  const [actionLogOpen,setActionLogOpen]=useState(false);
  const receiptUpload=useRef<HTMLInputElement|null>(null);
  const writeReceipt=(type:string,location:string,description:string)=>{
    setReceipt(rows=>[...rows,{id:createId(),at:Date.now(),type,location,description}]);
  };
  const connection=useRef<RoomConnection|null>(null);
  const snapshotRoom=useRef('');
  useEffect(()=>{connection.current?.setPlayerName(playerName);},[playerName,isConnected]);
  const appearanceRef=useRef<()=>SharedAppearance>(()=>({}));
  appearanceRef.current=()=>({playmat,dice:diceAppearance,coin:coinAppearance,
    coinText:customCoinText,coinValue:customCoinValue,labelScale,bookDesign,bookDock,bookOffset,bookFreeScale});
  const activeObject=game.objects.find(o=>o.id===selected);
  const replayIndex=replayAt===null?-1:history.findIndex(h=>h.seq===replayAt);
  const viewedGame=replayAt===null?game:expireThrownDice(
    replay(initial,history.slice(0,replayIndex+1)),Date.now(),
    history.slice(0,replayIndex+1));
  function inform(message:string){setNotice(message);window.setTimeout(()=>setNotice(s=>s===message?'':s),4500);}
  function resetWith(next:GameState,id=createId(),past:EventRecord[]=[],origin:GameState=next,
    audit:ReceiptRow[]=[],redo:EventRecord[]=[],skipRewind=false){
    if(!skipRewind&&!connection.current&&(current.current.objects.length>0||history.length>0)){
      const previous:SavedSession=pruneSession({
        id:sessionId.current,title:nameFor(current.current.kind),
        updated:Date.now(),game:current.current,initial,history,seat,redoStack,receipt
      });
      try{localStorage.setItem(REWIND_SESSION_KEY,JSON.stringify(previous));}
      catch{/* Continue without persistence when browser storage is full. */}
    }
    if(connection.current)disconnect();
    const cleanGame=expireThrownDice(next,Date.now(),past);
    const cleanOrigin=expireThrownDice(origin,Date.now(),past);
    sessionId.current=id;current.current=cleanGame;setInitial(cleanOrigin);
    setGame(cleanGame);setHistory(past);setRedoStack(redo);
    setReceipt(mergeReceipt(audit,cleanOrigin,past));
    if(cleanGame.kind!=='sandbox'||cleanGame.objects.length||past.length)setCloudResume({kind:'game',id:encodeURIComponent(id)});else setCloudResume(null);
    setSelected(null);setReplayAt(null);setBook(null);setActionLogOpen(false);
  }
  function resetToEmptyWithoutRewind(){const empty=emptyTable();resetWith(empty,createId(),[],empty,[],[],true);}
  function removeSavedGame(id:string){
    if(!recent.some(entry=>entry.id===id))return;
    const active=!connection.current&&sessionId.current===id;
    localActionAt.current=Date.now();
    forgetOwnSave(recordKey('game',id));setRecent(recentGames());
    if(active)resetToEmptyWithoutRewind();
  }
  function removeSavedRoom(id:string,relay:string){
    if(!onlineRoomsList.some(entry=>entry.room===id&&entry.endpoint===relay))return;
    const active=!!connection.current&&room===id&&endpoint===relay;
    localActionAt.current=Date.now();
    forgetOwnSave(roomKey({room:id,endpoint:relay}));setOnlineRoomsList(onlineRooms());
    if(active){disconnect();resetToEmptyWithoutRewind();}
  }
  function startGame(kind:GameKind){resetWith(createGame(kind,'local',false));}
  function loadPack(pack:GamePack){resetWith(gameFromPack(pack));}
  function loadRecent(s:SavedSession){resetWith(s.game,s.id,s.history,s.initial,s.receipt,s.redoStack);if(s.seat!==undefined)setSeat(s.seat);}
  function returnToEmpty(){resetWith(emptyTable());}
  function takeAction(type:Command['type'],payload:Record<string,unknown>={}){
    if(radialPaused){inform((pauseInfo?.name||playerName)+' paused the game. Select Play to resume.');return;}
    if(replayAt!==null){inform('Exit replay mode before making a move.');return;}
    // The same held-hand mode is sent with EVERY action that can change
    // a card's zone, including draw, explicit hand return and Lua actions.
    const cardPayload=type==='DRAW'||type==='SET_ZONE'||type==='MOVE'||type==='MOVE_STACK'||type==='BATCH_CARD_ACTION'
      ?{...payload,play00:handHoldView}:payload;
    const command:Command={id:createId(),actor:isConnected?actor:'local',type,
      payload:type==='THROW_TRAY'||type==='REROLL_DIE'
        ?{...cardPayload,expiresAt:Date.now()+THROWN_DIE_LIFETIME_MS}:cardPayload};
    if(isConnected){
      try{connection.current?.send(command);}catch(e){inform(String(e));}
      return;
    }
    try{
      const before=current.current;
      const next=applyCommand(before,command);current.current=next;setGame(next);localActionAt.current=Date.now();setCloudResume({kind:'game',id:encodeURIComponent(sessionId.current)});
      const event:EventRecord={...command,seq:next.seq,at:Date.now()};
      setRedoStack([]);
      setHistory(h=>[...h,event]);
      setReceipt(rows=>[...rows,receiptForCommand(event,before,next)]);
    }catch(e){inform(e instanceof Error?e.message:String(e));}
  }
  function disconnect(){
    connection.current?.close();connection.current=null;snapshotRoom.current='';setChatMessages([]);setParticipants([]);setRoomOwner(false);setChatOpen(false);setRosterOpen(false);setRadialPaused(false);setPauseInfo(null);setIncomingReveal(null);setRoomExtras({pause:null,reveals:[],voicePeers:[],signals:[]});seenReveals.current.clear();setChatRead(0);
    setActor(localActor());setCloudResume(null);
    setConnected(false);setPendingDraws(0);setOnlineHistory(null);historyBusyRef.current=false;setHistoryBusy(false);setOnlineStatus(endpoint?'Ready to join another table':'Hosting not configured · local table only');
    const link=new URL(window.location.href);
    link.searchParams.delete('room');link.searchParams.delete('relay');
    window.history.replaceState({},'',link);
  }
  function joinRoom(options?:{room?:string;endpoint?:string;onConfirmed?:()=>void}){
    try{
      const creating=(options?.room??room).trim()==='';
      const requested=options?.endpoint??endpoint;
      if(!creating&&isLegacyRelay(requested)){
        // A retired relay cannot be repaired by changing VPN settings. Never
        // manufacture a replacement room under an old invitation or erase a save.
        setLegacyInvite((options?.room??room).trim());setBook('settings');setSettingsPage('multiplayer');
        inform('This invitation uses the retired relay. Ask the host to create a new table.');return;
      }
      setLegacyInvite('');
      const raw=(creating?DEFAULT_RELAY:requested).trim();
      if(!raw){
        setCreateAfterSetup(!options?.room);setBook('settings');setSettingsPage('hosting');
        setOnlineStatus('Hosting not configured · connect a relay below');
        return;
      }
      const address=normalizeRelay(raw);
      const roomId=(options?.room??room).trim()||('table-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),byte=>byte.toString(16).padStart(2,'0')).join(''));
      if(!/^[a-z0-9_-]{3,48}$/i.test(roomId))throw new Error('Room code must be 3–48 letters, numbers, dashes or underscores.');
      connection.current?.close();connection.current=null;setConnected(false);setPendingDraws(0);setOnlineHistory(null);historyBusyRef.current=false;setHistoryBusy(false);snapshotRoom.current='';
      setEndpoint(address);setRoom(roomId);setJoinInput(roomId);setOnlineStatus('Connecting…');
      try{localStorage.setItem('seneternal.ws',address);localStorage.setItem('seneternal.name',playerName);}catch{}
      window.history.replaceState({},'',inviteUrl(roomId,address));
      const saved=onlineRooms().find(r=>r.room===roomId&&r.endpoint===address)??onlineRoomsList.find(r=>r.room===roomId&&r.endpoint===address);
      const returning=!!saved?.actor&&!!saved?.token&&isManagedRelay(address);
      const joiningActor=returning?saved!.actor!:localActor(),joiningToken=returning?saved!.token!:playerToken();
      setActor(joiningActor);
      connection.current=new RoomConnection(address,roomId,game.kind==='sandbox'&&!options?.room?'tcg':game.kind,joiningActor,saved?.seat??seat,playerName,joiningToken,{
        onJoined:(assigned,joinedRoom)=>{
          if(assigned!==null)setSeat(assigned);
          options?.onConfirmed?.();
          connection.current?.publishAppearance(appearanceRef.current());
          const known:OnlineRoom={room:joinedRoom,endpoint:address,updated:Date.now(),seat:assigned,...(isManagedRelay(address)?{actor:joiningActor,token:joiningToken}:{})};
          setCloudResume({kind:'room',id:roomKey(known).slice(5)});
          setOnlineRoomsList(previous=>{
            const next=[known,...previous.filter(entry=>entry.room!==joinedRoom||entry.endpoint!==address)];
            try{localStorage.setItem(ONLINE_ROOMS_KEY,JSON.stringify(next));}catch{}
            return next;
          });
        },
        onState:state=>{
          const clean=expireThrownDice(state,Date.now());
          const newRoom=snapshotRoom.current!==clean.roomId;
          current.current=clean;setGame(clean);
          if(newRoom){
            snapshotRoom.current=clean.roomId;
            setInitial(clean);setHistory([]);setRedoStack([]);setReceipt([]);
            setReplayAt(null);setBook(null);
          }
          setConnected(true);
        },
        onEvent:event=>{try{
          if(event.seq!==current.current.seq+1)throw new Error('Sequence gap');
          const before=current.current;
          const next=expireThrownDice(applyCommand(before,event),Date.now(),[event as EventRecord]);
          current.current=next;setGame(next);
          setHistory(h=>[...h,event as EventRecord]);
          setReceipt(rows=>[...rows,receiptForCommand(event as EventRecord,before,next)]);
        }catch{connection.current?.requestSnapshot();}},
        onPendingDraws:setPendingDraws,
        onHistory:next=>setOnlineHistory(old=>JSON.stringify(old)===JSON.stringify(next)?old:next),
        onPlayers:players=>{if(JSON.stringify(current.current.players)===JSON.stringify(players))return;const next={...current.current,players};current.current=next;setGame(next);},
        onSocial:(messages,roster,owner,extras)=>{if(extras){setPauseInfo(extras.pause);setRadialPaused(!!extras.pause);setRoomExtras(old=>JSON.stringify(old)===JSON.stringify(extras)?old:extras);for(const reveal of extras.reveals){if(seenReveals.current.has(reveal.id))continue;seenReveals.current.add(reveal.id);setIncomingReveal(reveal);}}setChatMessages(old=>JSON.stringify(old)===JSON.stringify(messages)?old:messages);setParticipants(old=>JSON.stringify(old)===JSON.stringify(roster)?old:roster);setRoomOwner(owner);},
        onStatus:setOnlineStatus,onError:message=>{if(message.includes('removed from this table'))disconnect();inform(message);}
      },creating);
    }catch(e){inform(e instanceof Error?e.message:String(e));}
  }
  function setGamePaused(paused:boolean){if(isConnected){void connection.current?.roomAction('pause',{paused}).catch(e=>inform(String(e)));}else{setPauseInfo(paused?{actor,name:playerName,at:Date.now()}:null);setRadialPaused(paused);}}
  function radialTableAction(action:TableRadialAction){
    if(action==='game-play')setGamePaused(false);
    else if(action==='game-pause')setGamePaused(true);
    else if(action==='game-exit'){if(window.confirm('Leave this game? Your saved table is retained.')){setRadialPaused(false);if(isConnected)disconnect();returnToEmpty();}}
    else if(action==='users-mute')setRadialMuted(v=>!v);
    else if(action==='users-manage'){setRosterOpen(v=>!v);setChatOpen(false);}
    else if(action==='users-chat'){setChatOpen(v=>!v);setRosterOpen(false);}
  }
  function createOnlineTable(){
    if(!endpoint.trim())setCreateAfterSetup(true);
    joinRoom({room:'',endpoint:DEFAULT_RELAY});
  }
  function joinEnteredTable(){
    const value=joinInput.trim();
    if(!value){inform('Paste your invitation link or a room code.');return;}
    try{
      if(value.toLowerCase().startsWith('https://')||value.toLowerCase().startsWith('http://')){
        const link=new URL(value);
        const roomCode=link.searchParams.get('room');
        const relayUrl=link.searchParams.get('relay');
        if(!roomCode)throw Error('The link does not contain a Seneternal room code.');
        if(!relayUrl&&!endpoint){setBook('settings');setSettingsPage('hosting');throw Error('This invitation does not include a hosting address.');}
        joinRoom({room:roomCode,endpoint:relayUrl||endpoint});
      }else joinRoom({room:value});
    }catch(error){inform(error instanceof Error?error.message:String(error));}
  }
  async function testRelay(){
    setHostingBusy(true);setHostingHealth('untested');
    try{
      const address=normalizeRelay(endpoint);
      const check=address.replace(/^wss:/,'https:').replace(/^ws:/,'http:')+'/health';
      const response=await fetch(check,{mode:'cors',cache:'no-store',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Error('Server returned HTTP '+response.status);
      const json=await response.json();
      if(json?.ok!==true)throw Error('This address is not a Seneternal multiplayer relay.');
      try{localStorage.setItem('seneternal.ws',address);}catch{}
      setEndpoint(address);setHostingHealth('ready');
      setOnlineStatus('Relay reachable · ready to connect');
      if(createAfterSetup){setCreateAfterSetup(false);joinRoom({room:'',endpoint:address});}
      else{setSettingsPage('multiplayer');inform('Relay connected and saved. You can create or join a table.');}
    }catch(error){
      setHostingHealth('error');setBook('settings');setSettingsPage('hosting');
      inform('Cannot reach Seneternal relay: '+(error instanceof Error?error.message:String(error)));
    }finally{setHostingBusy(false);}
  }
  async function shareRoom(){
    if(!isConnected||!room||!endpoint){inform('Wait until the table is connected before sharing.');return;}
    const url=inviteUrl(room,endpoint);
    try{
      if(navigator.share)await navigator.share({title:'Join my Seneternal table',url});
      else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);inform('Invitation link copied!');}
      else{window.prompt('Copy this invite link',url);}
    }catch{/* User dismissed system share sheet. */}
  }
  const autoJoinTried=useRef(false);
  useEffect(()=>{
    if(!authReady||cloudSession&&!cloudReady||autoJoinTried.current)return;
    autoJoinTried.current=true;
    const params=new URLSearchParams(window.location.search);
    const invitation=params.get('room');
    if(!invitation)return;
    const address=params.get('relay')||endpoint;
    if(address)joinRoom({room:invitation,endpoint:address});
    else{setBook('settings');setSettingsPage('hosting');setOnlineStatus('Invite received · configure your relay to join');}
  },[authReady,cloudReady,cloudSession]);
  useEffect(()=>()=>connection.current?.close(true),[]);
  useEffect(()=>{
    const deadlines=thrownDieDeadlines(game,history);
    if(!deadlines.size)return;
    const next=Math.min(...deadlines.values());
    const timeout=window.setTimeout(()=>{
      const clean=expireThrownDice(current.current,Date.now(),history);
      if(clean!==current.current){
        current.current=clean;
        setGame(clean);
        setSelected(chosen=>chosen&&clean.objects.some(o=>o.id===chosen)?chosen:null);
      }
    },Math.max(0,next-Date.now()));
    return()=>window.clearTimeout(timeout);
  },[game,history]);
  useEffect(()=>{try{localStorage.setItem(MERGE_OPACITY_KEY,String(mergeOpacity));}catch{/* Storage unavailable. */}},[mergeOpacity]);
  useEffect(()=>{try{localStorage.setItem('seneternal.coin.custom.v1',String(customCoinValue));}catch{}},[customCoinValue]);
  useEffect(()=>{try{localStorage.setItem('seneternal.mat.label-scale.v1',String(labelScale));}catch{}},[labelScale]);
  useEffect(()=>{
    connection.current?.publishAppearance(appearanceRef.current());
  },[playmat,diceAppearance,coinAppearance,customCoinText,customCoinValue,labelScale,bookDesign,bookDock,bookOffset,bookFreeScale]);
  useEffect(()=>{try{localStorage.setItem('seneternal.coin.custom.text.v1',customCoinText);}catch{}},[customCoinText]);
  useEffect(()=>{try{localStorage.setItem('seneternal.coin.appearance.v1',JSON.stringify(coinAppearance));}catch{}},[coinAppearance]);
  useEffect(()=>{try{localStorage.setItem('seneternal.dice.appearance.v1',JSON.stringify(diceAppearance));}catch{}},[diceAppearance]);
  useEffect(()=>{try{localStorage.setItem('seneternal.dice.hold.ms',String(diceHoldMs));}catch{}},[diceHoldMs]);
  useEffect(()=>{try{localStorage.setItem(MERGE_DELAY_KEY,String(mergeHoverMs));}catch{/* Storage unavailable. */}},[mergeHoverMs]);
  useEffect(()=>{
    try{localStorage.setItem(scopedPlaymatKey(actor),JSON.stringify(playmat));}
    catch{inform('Not enough browser storage to save this playmat image. Try a smaller image.');}
  },[actor,playmat]);
  useEffect(()=>{
    if(isConnected||connection.current||galleryPreview||onlineRoomsList.some(r=>r.room===game.roomId))return;
    const snapshot:SavedSession={
      id:sessionId.current,title:nameFor(game.kind),updated:Date.now(),
      initial,game,history,redoStack,receipt,seat
    };
    if(localStorage.getItem(resumeKey)===null&&meaningfulGame(snapshot))setCloudResume({kind:'game',id:encodeURIComponent(snapshot.id)});
    try{localStorage.setItem(LAST_SESSION_KEY,JSON.stringify(snapshot));}
    catch{/* Storage quota or private session: current play remains usable. */}
  },[game,history,initial,isConnected,seat,redoStack,receipt]);
  useEffect(()=>{
    if(isConnected||connection.current||galleryPreview||onlineRoomsList.some(r=>r.room===game.roomId)||game.kind==='sandbox'&&game.objects.length===0&&history.length===0)return;
    setRecent(old=>{
      const saved:SavedSession={id:sessionId.current,title:nameFor(game.kind),
        updated:Date.now(),initial,game,history,redoStack,receipt,seat};
      const updated=[saved,...old.filter(item=>item.id!==saved.id)];
      try{localStorage.setItem(RECENT_KEY,JSON.stringify(updated));}catch{/* Storage may be full. */}
      return updated;
    });
  },[game,history,initial,isConnected,redoStack,receipt,seat]);
  // Live multiplayer rooms are resumed through their verified original seat.
  // A projected multiplayer snapshot is never uploaded as a solo game.
  cloudCapture.current=()=>{
    const records=readCloudRecords();
    if(!isConnected&&!connection.current&&!galleryPreview&&!onlineRoomsList.some(r=>r.room===game.roomId)){
      const snapshot:SavedSession={id:sessionId.current,title:nameFor(game.kind),updated:Date.now(),initial,game:current.current,history,redoStack,receipt,seat};
      if(meaningfulGame(snapshot))records.set(recordKey('game',snapshot.id),snapshot);
    }
    for(const room of onlineRoomsList){
      const saved=isManagedRelay(room.endpoint)&&!room.token?{...room,actor:localActor(),token:playerToken()}:room;
      records.set(roomKey(saved),saved);
    }
    return records;
  };
  const resumeCloudGame=(saved:SavedSession)=>{
    loadRecent(saved);
    try{localStorage.setItem(LAST_SESSION_KEY,JSON.stringify(saved));}catch{}
  };
  cloudUpdate.current=(updates,first,foreground,forks)=>{
    const saved=recentGames(),rooms=onlineRooms();
    setRecent(saved);setOnlineRoomsList(rooms);setPacks(getPacks());
    const prefChange=[...updates.keys()].some(k=>k.startsWith('pref/'));
    const pointer=cloudResume();
    const activeKey=recordKey('game',sessionId.current);
    const activeFork=forks.get(activeKey);
    if(updates.has(activeKey)&&updates.get(activeKey)===null&&!activeFork&&!connection.current){resetToEmptyWithoutRewind();}
    if(connection.current&&updates.has(roomKey({room,endpoint}))&&updates.get(roomKey({room,endpoint}))===null){disconnect();resetToEmptyWithoutRewind();}
    const forkSave=activeFork?saved.find(s=>recordKey('game',s.id)===activeFork):undefined;
    if(forkSave&&!connection.current){resumeCloudGame(forkSave);inform('Concurrent edits preserved as a recovered game copy.');}
    else if(!connection.current&&!new URLSearchParams(location.search).has('room')){
      const target=pointer?.kind==='game'?saved.find(s=>recordKey('game',s.id)==='game/'+pointer.id):undefined;
      const allowSwitch=(first||foreground)&&Date.now()-localActionAt.current>5000;
      if(target&&(allowSwitch||target.id===sessionId.current&&updates.has(activeKey))&&
        (target.id!==sessionId.current||updates.has(recordKey('game',target.id)))){
        resumeCloudGame(target);
      }
      if(pointer?.kind==='room'&&allowSwitch){
        const target=rooms.find(r=>roomKey(r)==='room/'+pointer.id);
        if(target){
          if(prefChange&&first){location.reload();return;}
          joinRoom({room:target.room,endpoint:target.endpoint});
        }
      }
    }
    if(prefChange&&first&&!connection.current&&!galleryPreview&&Date.now()-localActionAt.current>5000){location.reload();return;}
    setCloudReady(true);
  };
  useEffect(()=>{
    if(!cloudSession||galleryPreview)return;
    setCloudReady(false);
    const engine=new AccountCloud(cloudSession.account,{capture:()=>cloudCapture.current(),onUpdate:(...args)=>cloudUpdate.current(...args),status:(value,detail)=>{setCloudStatus(value);setCloudDetail(detail??'');if(value==='Sync Needs Attention'||value==='Offline — Saved On This Device')setCloudReady(true);}});
    cloud.current=engine;engine.start();
    return()=>{engine.stop();if(cloud.current===engine)cloud.current=null;};
  },[cloudSession?.id,cloudSession?.account,galleryPreview]);
  useEffect(()=>{
    const handleKey=(event:KeyboardEvent)=>{if(event.key==='Escape'){if(folioZoom){setFolioZoom(null);return;}setBook(null);setReplayAt(null);}};
    window.addEventListener('keydown',handleKey);return()=>window.removeEventListener('keydown',handleKey);
  },[folioZoom]);
  async function importLocal(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];if(!file)return;
    try{
      if(file.size>25_000_000)throw Error('Game file must be 25 MB or smaller.');
      const raw=JSON.parse(await file.text()) as {schema?:string};
      if(raw.schema==='seneternal.replay/1'||raw.schema===RECEIPT_SCHEMA){
        const loaded=parseReplayFile(raw);
        if(isConnected)disconnect();
        resetWith(loaded.game!,loaded.id||createId(),loaded.history,loaded.initial,
          loaded.receipt,loaded.redoStack);
        setSeat(loaded.seat);
        inform('Restored full replay and undo/redo history.');
      }else{
        const pack=parseGamePack(raw);
        rememberPack(pack);setPacks(getPacks());inform('Imported '+pack.name);
      }
    }catch(e){inform(String(e));}
    event.target.value='';
  }
  async function importRemote(){try{const pack=await importPackUrl(packUrl);rememberPack(pack);setPacks(getPacks());setPackUrl('');inform('Added '+pack.name);}catch(e){inform(String(e));}}
  const replayFile=()=>({
    schema:RECEIPT_SCHEMA,id:sessionId.current,exportedAt:Date.now(),
    initial,history,redoStack,receipt,seat,game:current.current
  });
  const exportReceipt=()=>downloadText('seneternal-session-'+sessionId.current+'.json',json(replayFile()));
  async function importReceipt(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];event.target.value='';
    if(!file)return;
    try{
      if(file.size>25_000_000)throw Error('Game file must be 25 MB or smaller.');
      const restored=parseReplayFile(JSON.parse(await file.text()));
      if(isConnected)disconnect();
      resetWith(restored.game!,restored.id||createId(),restored.history,
        restored.initial,restored.receipt,restored.redoStack);
      setSeat(restored.seat);
      setActionLogOpen(true);
      inform('Game receipt imported. Replay and undo/redo restored.');
    }catch(e){inform(e instanceof Error?e.message:String(e));}
  }
  function exportGame(){
    const pack:GamePack={schema:'seneternal.pack/1',id:'seneternal.'+createId().slice(0,8),name:packTitle,author:playerName,kind:game.kind,objects:game.objects,centerMerges:game.centerMerges,license:'Creator supplied'};
    downloadText(pack.id+'.json',json(pack));rememberPack(pack);setPacks(getPacks());inform('Game exported. You can host it on your own storage.');
  }
  function placeDeckBox(){
    // Spawn beside the deck (LEADERS pocket, directly above DECK) so the
    // new physical accessory does not cover the playable deck stack.
    // It stays owned by this mat when the battlefield is re-framed.
    const cell=game.kind==='tcg'
      ?tcgMatCells(seat).find(c=>c.row===0&&c.column===2):null;
    const id=createId();
    takeAction('ADD',{object:{
      id,kind:'deck-box',name:'Deck box',
      x:cell?.x??BOARD_CENTER+90,y:cell?.y??BOARD_CENTER,
      ...(cell?{matSeat:seat}:{}),
      color:'#34544a',rotation:0,faceUp:true
    }});
    if(replayAt===null){setSelected(id);setBook(null);}
  }
  function addSprite(){
    const urls=spriteUrls.split(/[\s,]+/).filter(Boolean);
    if(!urls.length){inform('Enter image URLs for your miniature.');return;}
    takeAction('ADD',{object:{id:createId(),kind:'miniature',name:assetName,x:BOARD_CENTER,y:BOARD_CENTER,frameUrls:urls,color:'#b89d78'}});
    setBook(null);
  }
  async function uploadDirect(){
    if(!uploadFile){inform('Choose a file first.');return;}
    try{await directUpload(uploadFile,signedUrl);inform('File uploaded directly to your storage, not Seneternal.');}
    catch(e){inform(String(e));}
  }
  function stepTimeline(direction:HistoryDirection){
    if(connection.current||isConnected){
      if(replayAt!==null||radialPaused||historyBusyRef.current)return;
      const c=connection.current,h=onlineHistory;
      if(!c||!h||!(direction==='Undo'?h.canUndo:h.canRedo))return;
      historyBusyRef.current=true;setHistoryBusy(true);
      void c.historyStep(direction,h.cursor,createId()).catch(e=>inform(String(e))).finally(()=>{historyBusyRef.current=false;setHistoryBusy(false);});
      return;
    }
    if(replayAt!==null){inform('Exit replay mode before '+direction.toLowerCase()+'ing.');return;}
    try{
      const stepped=stepHistory(initial,historyRef.current,redoRef.current,direction,Date.now(),createId());
      if(!stepped)return;
      current.current=stepped.game;setGame(stepped.game);setHistory(stepped.history);setRedoStack(stepped.redo);
      setSelected(null);setReplayAt(null);localActionAt.current=Date.now();
      setReceipt(rows=>[...rows,stepped.receipt]);
    }catch(error){inform(String(error));}
  }
  function undo(){stepTimeline('Undo');}
  function redo(){stepTimeline('Redo');}
  const orderedReceipt=useMemo(()=>[...receipt,...(isConnected?onlineHistory?.rows??[]:[])].sort((a,b)=>a.at-b.at),
    [receipt,isConnected,onlineHistory]);
  const latestAction=useMemo(()=>formatLatestAction(initial,history,orderedReceipt,game),[initial,history,orderedReceipt,game]);
  function botMove(){
    if(isConnected){inform('The demo bot is available offline.');return;}
    const action=choosePseudoBotAction(current.current);
    if(action)takeAction(action.type,action.payload);else inform('No available move.');
  }
  async function addDeckToLiveTable(objects:TableObject[]):Promise<void>{
    if(game.kind!=='tcg'){inform('Start or join a Trading Card Game table before adding your deck.');return;}
    if(!isConnected){inform('Join an online table first.');return;}
    const count=objects.length;
    for(let i=0;i<count;i+=24){
      const batch=objects.slice(i,i+24).map(o=>({...o,matSeat:seat,owner:actor}));
      try{connection.current?.send({id:createId(),type:'ADD_MANY',actor,payload:{objects:batch}});}
      catch(error){inform('Deck upload interrupted: '+String(error));return;}
      if(i+24<count)await new Promise(resolve=>window.setTimeout(resolve,85));
    }
    inform('Submitted '+count+' cards to your multiplayer table.');
  }
  function createDeck(){
    const next=createGame('tcg');
    let order=0;
    const objects:TableObject[]=cards.flatMap(card=>Array.from({length:card.amount},()=>({
      id:'deck-'+createId(),kind:'card' as const,name:card.name,x:tcgMatCells(seat).find(c=>c.row===1&&c.column===2)!.x,y:tcgMatCells(seat).find(c=>c.row===1&&c.column===2)!.y,rotation:0,faceUp:false,color:'#a7a0c7',zone:'DECK' as const,matSeat:seat,order:order++
    })));
    if(isConnected){void addDeckToLiveTable(objects);return;}
    resetWith({...next,objects,message:deckName+' · '+objects.length+' cards'});
  }
  async function loadStudioDeck(deck:SavedDeck){
    rememberDeckboxGame(deck.game);
    if(replayAt!==null){inform('Exit replay first.');throw Error('Exit Replay First.');}
    // Saved/imported decks may contain name-only cards or older catalogue
    // entries with blank artwork. Resolve images before building table pieces.
    const catalog=await cachedTcgCatalog(deck.game);
    if(deck.rulesLua?.trim()){
      const result=await runDeckLua(deck.rulesLua,deckLuaContext(deck,catalog,catalog.length>0,'final'));
      if(result.status!=='valid'){
        const detail=result.error||result.notices.map(n=>n.message).join(' · ')||result.status;
        const message='Deck rules prevent loading: '+detail;inform(message);throw Error(message);
      }
    }
    const byId=new Map(catalog.map(card=>[card.id,card]));
    const byName=new Map(catalog.filter(card=>!!card.image)
      .map(card=>[card.name.trim().toLowerCase(),card]));
    const imageFor=new Map<string,string>();
    for(const entry of deck.entries){
      const card=entry.card;
      let url=card.image||byId.get(card.id)?.image||
        byName.get(card.name.trim().toLowerCase())?.image||'';
      if(url)imageFor.set(card.id,url);
    }
    const next=createGame('tcg');
    const cells=tcgMatCells(seat);
    const placement=(section:string)=>{
      const position:Record<string,[number,number]>={
        Main:[1,2],Extra:[1,0],Sideboard:[1,0],Leader:[0,2],
        Commander:[0,2],Companion:[2,0],'DON!!':[3,0],
        Resource:[3,0],Rune:[3,0],Legend:[0,2],Champion:[0,2]
      };
      const [row,col]=position[section]??[0,0];
      return cells.find(c=>c.row===row&&c.column===col)!;
    };
    let order=0;
    const objects:TableObject[]=deck.entries.filter(e=>e.section!=='Maybeboard')
      .flatMap(entry=>{
        const where=placement(entry.section);
        return Array.from({length:Math.min(99,entry.quantity)},()=>({
          id:'studio-'+createId(),kind:'card' as const,name:entry.card.name,
          x:where.x,y:where.y,matSeat:seat,rotation:0,
          zone:entry.section==='Main'?'DECK' as const:'TABLE' as const,
          faceUp:entry.section!=='Main'&&entry.section!=='Sideboard',color:'#a7a0c7',
          ...(imageFor.get(entry.card.id)?{faceUrl:imageFor.get(entry.card.id)}:{}),
          ...(tcgCardBack(deck.game)?{backUrl:tcgCardBack(deck.game)}:{}),
          description:entry.card.text.slice(0,250),order:order++
        }));
      });
    if(isConnected){
      await addDeckToLiveTable(objects);
    }else resetWith({...next,objects,message:deck.name+' · '+objects.length+' cards loaded'});
    setTcgStudioOpen(false);
    inform(deck.name+' loaded onto the table');
  }
  async function executeLua(){
    try{
      setScriptOutput('Running Lua…');
      const actions=await runLua(script,{kind:game.kind,objects:game.objects.map(o=>({id:o.id,kind:o.kind,x:o.x,y:o.y}))});
      for(const action of actions){
        if(['ADD','MOVE','ROTATE','FLIP','DELETE','CLONE','ROLL','DRAW','SHUFFLE','NEXT_TURN'].includes(action.type))takeAction(action.type as Command['type'],action.payload);
      }
      setScriptOutput('Lua completed · '+actions.length+' action(s) submitted.');
    }catch(e){setScriptOutput('Lua error: '+String(e));}
  }
  return <div className="seneternal-home"><UpdateBanner/>
    {tableControlPrefs.controlMode==='radial'&&<div className="seneternal-multiplayer-dock" role="group" aria-label="Account Quick Access">
      <button type="button" className="seneternal-multiplayer-open" onClick={()=>setAccountOpen(v=>!v)} title={accountSignedIn?'Account & Friends':'Somniel Login'} aria-label={accountSignedIn?'Account & Friends':'Sign In'} aria-expanded={accountOpen}>
        <UserRound size={19}/>{accountSignedIn&&<span style={{color:'#85e3a1'}}>●</span>}
      </button>
    </div>}
    <SomnielAccount open={accountOpen} onClose={()=>setAccountOpen(false)} onSignedIn={setAccountSignedIn} onAccountSession={value=>{setCloudSession(old=>old?.id===value?.id&&old?.account===value?.account?old:value);setAuthReady(true);}} onBeforeSignOut={async()=>{await cloud.current?.flush();cloud.current?.stop();}} games={recent} rooms={onlineRoomsList} showGames={showAccountGames} cloudStatus={cloudStatus} cloudDetail={cloudDetail} onContinueGame={id=>{const saved=recent.find(s=>s.id===id);if(saved){localActionAt.current=Date.now();loadRecent(saved);}}} onContinueRoom={(room,relay)=>joinRoom({room,endpoint:relay})} onRemoveGame={removeSavedGame} onRemoveRoom={removeSavedRoom} onSync={()=>void cloud.current?.flush()} onIdentity={name=>{setPlayerName(name.slice(0,32));try{localStorage.setItem('seneternal.name',name.slice(0,32));}catch{}}} onHosting={()=>{setSettingsPage('multiplayer');setBook('settings');}} onCreateTable={createOnlineTable} room={room} relay={endpoint} connected={isConnected} onJoin={(room,relay,onConfirmed)=>joinRoom({room,endpoint:relay,onConfirmed})} onShare={shareRoom}/>
    <div className="table-world" data-startup-3d={!battleActive&&!targetingActive&&initialSeated&&cameraMode!=='flat'&&game.kind==='tcg'&&tableControlPrefs.controlMode==='card'?'true':undefined}>
      <TableCanvas onDrawerState={value=>{if(isConnected)takeAction('SET_DRAWER_STATE',value);}}
        onHandLayout={items=>{if(isConnected)takeAction('SET_HAND_LAYOUT',{items});}} onPlayerScore={payload=>takeAction('PLAYER_SCORE',payload)} tableMaterials={tableMaterials} textureQuality={textureQuality} customFloorPattern={customFloorPattern} bookDesign={bookDesign} bookCoverRevision={coverRevision} bookDock={bookDock} bookOffset={bookOffset} bookFreeScale={bookFreeScale} onBookMove={(point,dock)=>{
          writeReceipt('Move','Book · '+Math.round(bookOffset.x)+','+Math.round(bookOffset.y)+
            ' → '+Math.round(point.x)+','+Math.round(point.y),'Reposition');
          setBookOffset(point);setBookDock(dock);
        }} onBookOpen={()=>{writeReceipt('Open','Book','Seneternal');setBook('seneternal');}} state={viewedGame} labelScale={labelScale} seat={seat} playerName={playerName} actorId={actor} selected={selected}
        onSelect={setSelected} wheelMode="docked" tableControlPrefs={tableControlPrefs} viewRequest={viewRequest} onFocusChange={(kind,view)=>{setFocusKind(kind);setBattleActive(view==='versus'||view==='castle');setTargetingActive(view==='targeting');setFocusExpanded(false);}} remoteReveal={incomingReveal} onDismissReveal={()=>setIncomingReveal(null)} onRevealCards={(ids,target)=>{if(!isConnected){inform('Join an online table to reveal cards to an opponent.');return;}void connection.current?.roomAction('reveal',{ids,target}).catch(e=>inform(String(e)));}} showOpponentDrawers={showOpponentDrawers} showOpponentDrawerContents={showOpponentDrawerContents}
        onTableRadialAction={radialTableAction} radialMuted={radialMuted} radialPaused={radialPaused} radialChatOpen={chatOpen}
        autoDeselect={autoDeselect} deselectMs={deselectMs} cardViewHoldMs={cardViewHoldMs}
        handHoldView={handHoldView} heldHandPrefs={heldHandPrefs} holdSelectStacks={holdSelectStacks} handPlayMode={handPlayMode}
        onOpenReceipt={()=>setActionLogOpen(true)}
        onInterfaceAction={(type,location,description)=>writeReceipt(type,location,description)}
        latestAction={pendingDraws?'Drawing '+pendingDraws+(pendingDraws===1?' card…':' cards…'):latestAction} canUndo={replayAt===null&&!radialPaused&&!historyBusy&&(isConnected?!!onlineHistory?.canUndo:!connection.current&&canStepHistory(history,redoStack,'Undo'))}
        canRedo={replayAt===null&&!radialPaused&&!historyBusy&&(isConnected?!!onlineHistory?.canRedo:!connection.current&&canStepHistory(history,redoStack,'Redo'))}
        onUndo={undo} onRedo={redo} drawer={<PersonalDrawer activeBook={book} openBook={setBook} seat={seat} name={playerName} onLog={()=>setActionLogOpen(v=>!v)} onRecall={()=>{
        let saved:SavedSession|null=null;
        try{saved=JSON.parse(localStorage.getItem(REWIND_SESSION_KEY)||'null') as SavedSession|null;}
        catch{/* Ignore a corrupted previous session. */}
        saved??=lastSession();
        if(saved?.game&&Array.isArray(saved.game.objects)){
          loadRecent(saved);
          setSeat(saved.seat??seat);
        }else inform('No saved play session yet.');
      }}/>}
        onOpenDeckbuilder={intent=>{const tcg=currentDeckboxGame(game.objects,seat,rememberedDeckboxGame());setBook(null);if(intent==='hold'){setDeckboxGame(null);setStudioInitialGame(tcg);setTcgStudioOpen(true);setStudioDeckId(undefined);}else{setTcgStudioOpen(false);setDeckboxGame(tcg);}}}
        onOpenTcgSettings={()=>{setBook('settings');setSettingsPage('playmat');}}
        onDrawMat={anchorId=>takeAction('DRAW',{matSeat:seat,anchorId})}
        onDrawReserve={anchorId=>takeAction('DRAW',{matSeat:seat,source:'RESERVE',anchorId})}
        onCardAction={(id,action)=>{
          const card=game.objects.find(o=>o.id===id);
          if(!card)return;
          if(action==='flip')takeAction('FLIP',{id});
          else takeAction('ROTATE',{id,degrees:card.rotation%180>=90?-90:90});
        }}
        onGestureAction={(id,action)=>{
          const card=current.current.objects.find(o=>o.id===id);
          if(!card)return;
          if(action==='tap')takeAction('ROTATE',{id,degrees:card.rotation%180>=90?-90:90});
          else if(action==='flip')takeAction('FLIP',{id});
          else if(action==='rotate-cw')takeAction('ROTATE',{id,degrees:90});
          else if(action==='rotate-ccw')takeAction('ROTATE',{id,degrees:-90});
          else if(action==='rotate-180')takeAction('ROTATE',{id,degrees:180});
          else if(action==='counter-add')takeAction('ADJUST_COUNTER',{id,delta:1});
          else if(action==='counter-remove')takeAction('ADJUST_COUNTER',{id,delta:-1});
          else if(action==='duplicate')takeAction('CLONE',{id,newId:createId()});
          else if(action==='remove'){
            if(window.confirm('Remove '+card.name+' from the table?'))takeAction('DELETE',{id});
          }else if(action==='hand'||action==='deck-top'||action==='deck-bottom'||action==='discard'){
            takeAction('SET_ZONE',{id,matSeat:seat,
              zone:action==='hand'?'HAND':action==='discard'?'DISCARD':'DECK',
              bottom:action==='deck-bottom'});
          }else if(action==='draw')takeAction('DRAW',{matSeat:seat});
          else if(action==='shuffle')takeAction('SHUFFLE',{seed:Date.now()%10000000,matSeat:seat});
          else if(action==='roll')takeAction('ROLL',{id,seed:Date.now()%10000000});
        }}
        onRadialAction={(ids,action)=>{
          // Shuffling a card in a pile shuffles the whole physical pile,
          // rather than silently shuffling only the one visible card.
          if(action==='shuffle'){
            // Shuffle only the pressed physical pile on this player's mat.
            // Do not expand an unrelated multi-selection across other seats.
            const anchor=current.current.objects.find(o=>o.id===ids[0]);
            if(!anchor||anchor.matSeat!==seat)return;
            const expanded=cardStackMembers(current.current,anchor.id)
              .filter(card=>card.matSeat===seat&&card.zone===anchor.zone&&
                (!card.owner||card.owner===actor||card.owner==='local'));
            ids=(expanded.length?expanded:[anchor]).map(card=>card.id);
          }
          // One authoritative event applies to the ENTIRE selection.
          // State is validated atomically; invalid or opponent-owned
          // groups never partially mutate.
          takeAction('BATCH_CARD_ACTION',{ids,action,
            ...(action==='shuffle'?{seed:Date.now()%10000000}:{}),
});
        }}
        onReturnToDeckbox={ids=>takeAction('BATCH_CARD_ACTION',{action:'return-to-box',ids})}
        onMoveToHand={ids=>takeAction('BATCH_CARD_ACTION',{action:'send-to',destination:'HAND',matSeat:seat,ids})}
        onMoveToDeck={(ids,bottom)=>takeAction('BATCH_CARD_ACTION',{action:'send-to',destination:bottom?'DECK_BOTTOM':'DECK_TOP',matSeat:seat,ids})}
        onMoveSelection={(ids,anchorId,x,y)=>{
          takeAction('BATCH_CARD_ACTION',{action:'move',ids,anchorId,x,y,
            snapMerged:playmat.snapMerged,snapMergedSeat:seat,
            freePlacement:playmat.freePlacement,play00:handPlayMode});
        }}
        mergeOpacity={mergeOpacity} mergeHoverMs={mergeHoverMs} playmat={playmat}
        diceAppearance={diceAppearance} diceHoldMs={diceHoldMs} diceFadeMs={diceFadeMs}
        coinAppearance={coinAppearance} customCoinValue={customCoinValue}
        customCoinText={customCoinText} onCustomCoinText={setCustomCoinText}
        onCustomCoinValue={setCustomCoinValue}
        onTokenPlace={(value,sign,x,y,carrierId,color,coinText,motionId)=>takeAction('TOKEN_PLACE',
          {value,sign,x,y,seat,...(carrierId?{carrierId}:{}),
          ...(color?{color}:{}),...(coinText!==undefined?{coinText}:{}),...(motionId?{motionId}:{})})}
        onCoinModify={(id,changes)=>takeAction('COIN_MODIFY',{id,...changes})}
        onCoinDuplicate={id=>takeAction('CLONE',{id,newId:createId()})}
        onTokenAdjust={(ids,value,sign)=>takeAction('TOKEN_ADJUST',{ids,value,sign,custom:customCoinValue,seat})}
        onDicePlace={(sides,x,y)=>takeAction('ADD',{object:{id:createId(),kind:'die',name:'D'+String(sides).padStart(2,'0'),x,y,rotation:0,faceUp:true,color:'#b9c6b9',zone:'TABLE',order:game.objects.length+100,sides,value:1,matSeat:seat,description:'Placed die',throwDice:true,throwRolls:[1],throwQuantity:1,throwTotal:1,throwExpiresAt:Date.now()+THROWN_DIE_LIFETIME_MS}})}
        onLiveMotion={motion=>connection.current?.publishMotion(motion)}
        onDiceThrow={(throws,motionId)=>takeAction('THROW_TRAY',{seat,throws,motionId})}
        onDiceReroll={(id,rolls,x,y,rotation,quaternion,altitude,flight,motionId)=>takeAction('REROLL_DIE',{id,rolls,x,y,rotation,quaternion,altitude,flight,motionId})}
        onMergeCenter={(targetSeat,boundary,merged)=>takeAction('SET_CENTER_MERGE',{seat:targetSeat,boundary,merged})}
        onMoveStack={(id,x,y)=>{
          const old=game.objects.find(o=>o.id===id);
          if(old&&Math.hypot(old.x-x,old.y-y)>=2)
            takeAction('MOVE_STACK',{id,x,y,snapMerged:playmat.snapMerged,snapMergedSeat:seat,
            freePlacement:playmat.freePlacement,play00:handPlayMode});
        }}
        onMove={(id,x,y,motionId)=>{
          const old=current.current.objects.find(o=>o.id===id);
          if(old&&(old.zone==='HAND'||Math.hypot(old.x-x,old.y-y)>=2)){
            const local=tcgMatLocal(x,y,seat);
            const right=TCG_MAT_WIDTH/2+3;
            const top=-TCG_MAT_HEIGHT/2+TCG_MAT.rowHeight+TCG_MAT.gap;
            if((old.tokenCoin||old.kind==='die')&&local.x>=right&&local.x<=right+TCG_MAT.cardWidth&&
              local.y>=top&&local.y<=TCG_MAT_HEIGHT/2){
              takeAction('DELETE',{id});return;
            }
            if(old.kind==='die'){
              const left=-TCG_MAT_WIDTH/2-3;
              if(local.x<=left&&local.x>=left-TCG_MAT.cardWidth&&
                local.y>=top&&local.y<=TCG_MAT_HEIGHT/2){
                takeAction('DELETE',{id});return;
              }
            }
            takeAction('MOVE',{id,x,y,...(motionId?{motionId}:{}),snapMerged:playmat.snapMerged,snapMergedSeat:seat,
            freePlacement:playmat.freePlacement,play00:handPlayMode});
          }
        }} readonly={replayAt!==null}/>
      {game.kind==='tcg'&&battleActive&&<LockedBattleCamera equalSides={focusKind==='single'}/>}
      {!battleActive&&!targetingActive&&cameraMode!=='flat'&&game.kind==='tcg'&&tableControlPrefs.controlMode==='card'&&<CameraBoundary onExit={()=>setCameraMode('flat')}><Suspense fallback={null}><PerspectiveTable mode={cameraMode} zoomSpeed={tableControlPrefs.cameraZoomSpeed??25} seatedRequest={seatedCameraRequest} initialSeated={initialSeated}/></Suspense></CameraBoundary>}
      {radialPaused&&<div className="seneternal-radial-paused" role="status">{pauseInfo?.name||playerName} paused the game. <button onClick={()=>setGamePaused(false)}>Play</button></div>}
      {(tableControlPrefs.controlMode==='card'||chatOpen||rosterOpen)&&<section ref={chatPanel} className={'seneternal-radial-social'+(tableControlPrefs.controlMode==='card'?' seneternal-movable-chat seneternal-unified-dock'+(!chatOpen&&!rosterOpen&&!userMenu?' is-minimized':''):'')} style={{...(tableControlPrefs.controlMode==='card'&&chatPosition?{left:chatPosition.x,top:chatPosition.y,right:'auto',bottom:'auto'}:{}),'--control-idle':1-tableControlPrefs.controlTransparency/100} as CSSProperties} aria-label={tableControlPrefs.controlMode==='card'?'Table control dock':'Table communication'}>
        {tableControlPrefs.controlMode==='card'&&<div className="seneternal-card-mode-hud">
          <span className="seneternal-chat-grip" role="button" tabIndex={0} aria-label="Resize or move gold controls" aria-expanded={goldSizeOpen} title="Click to resize · drag to move controls" onPointerDown={startChatMove} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setGoldSizeOpen(o=>!o);}}}><GripHorizontal size={15} aria-hidden="true"/></span>
          <button type="button" className="seneternal-dock-account" title={accountSignedIn?'Account & Game':'Somniel Login & Game'} aria-label="Account & Game" aria-expanded={userMenu} onClick={()=>{setUserMenu(v=>!v);setChatOpen(false);setRosterOpen(false);setFocusExpanded(false);}}><UserRound size={17}/><i className={'seneternal-dock-account-dot'+(accountSignedIn?' is-online':'')} aria-hidden="true"/></button>
          <div ref={focusChoiceRef} className={'seneternal-view-choice'+(focusExpanded?' is-expanded':'')} role="group" aria-label="Player view">
            {(['me','single','multiple'] as const).map(kind=>{const current=focusKind===kind;const hidden=!current&&!focusExpanded;return <div key={kind} className={'seneternal-focus-slot'+(current?' is-current':'')}><button type="button" className={current?'focus-current':'focus-option'} aria-expanded={current?focusExpanded:undefined} aria-hidden={hidden?true:undefined} disabled={hidden} tabIndex={hidden?-1:0} title={kind==='me'?'Me':kind==='single'?'Single opponent':'Multiple opponents'} aria-label={(current?'Change focus: ':'')+(kind==='me'?'Me':kind==='single'?'Single opponent':'Multiple opponents')} onClick={()=>{if(current&&!focusExpanded){setFocusExpanded(true);return;}setViewRequest({kind,serial:Date.now()});setFocusExpanded(false);}}>{kind==='me'?<UserRound size={17}/>:kind==='single'?<Users size={17}/>:<svg width="21" height="19" viewBox="0 0 26 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="13" cy="7" r="3.2"/><circle cx="4.7" cy="9" r="2.5"/><circle cx="21.3" cy="9" r="2.5"/><path d="M7.5 20v-2.6a5.5 5.5 0 0 1 11 0V20M1 20v-2.4a4.1 4.1 0 0 1 5.1-4M25 20v-2.4a4.1 4.1 0 0 0-5.1-4"/></svg>}</button></div>;})}
          </div>
          {game.kind==='tcg'&&<button type="button" disabled={battleActive||targetingActive} title={'Camera: '+CAMERA_LABELS[cameraMode]+' · click to switch'} aria-label={'Camera: '+CAMERA_LABELS[cameraMode]+'. Switch camera view'} aria-pressed={cameraMode!=='flat'} onClick={()=>{setFocusExpanded(false);setInitialSeated(false);setCameraMode(mode=>mode==='flat'?'free':'flat');}}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{cameraMode==='flat'?<><rect x="4" y="5" width="16" height="14" rx="1.8"/><path d="M4 12h16M12 5v14"/></>:cameraMode==='tcg'?<><path d="M6 5h12l4 14H2L6 5ZM4 12h16M12 5v14"/></>:<><path d="M12 2 21 7v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10"/></>}</svg></button>}
          {game.kind==='tcg'&&<button type="button" disabled={battleActive||targetingActive||cameraMode==='flat'} title="Seated player view" aria-label="Seated player view" onClick={()=>{setFocusExpanded(false);setSeatedCameraRequest(n=>n+1);}}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3C6.8 3 3.5 6.8 3.5 12c0 5 3.8 9 8.5 9s8.5-4 8.5-9C20.5 6.8 17.2 3 12 3Z"/><ellipse cx="8.4" cy="11" rx="1.3" ry="1.7" fill="currentColor" stroke="none"/><ellipse cx="15.6" cy="11" rx="1.3" ry="1.7" fill="currentColor" stroke="none"/><path d="M9.1 16q2.9 2.1 5.8 0"/></svg></button>}
          <div className="seneternal-chat-toolstrip"><button type="button" title="Chat & Voice" aria-label="Chat and voice" aria-expanded={chatOpen} onClick={()=>{setChatOpen(v=>!v);setRosterOpen(false);setUserMenu(false);setFocusExpanded(false);}}><MessageCircle size={17}/>{!chatOpen&&chatMessages.some(m=>m.actor!==actor&&m.at>chatRead)&&<i className="seneternal-chat-unread"/>}</button></div>
          <button type="button" className="seneternal-dock-settings" title="Settings" aria-label="Settings" onClick={()=>{setSettingsPage('general');setBook('settings');}}><Settings2 size={17}/></button>
        </div>}
        
        {tableControlPrefs.controlMode==='radial'&&<header><strong>{rosterOpen?'Players':'Table Chat'}</strong><button aria-label="Close" onClick={()=>{setChatOpen(false);setRosterOpen(false);}}>×</button></header>}
        <div className="seneternal-dock-content" hidden={!chatOpen&&!rosterOpen&&!userMenu}>
          <div className="seneternal-dock-voice" hidden={tableControlPrefs.controlMode==='card'&&!chatOpen}>
<RoomVoice key={room} compact={tableControlPrefs.controlMode==='card'} actor={actor} players={isConnected?participants:game.players} connected={isConnected} extras={roomExtras} muted={tableControlPrefs.controlMode==='radial'&&radialMuted} send={async(path,body)=>{const c=connection.current;if(!c)throw Error('Join an online table first');await c.roomAction(path,body);}}/>
          </div>
          {tableControlPrefs.controlMode==='card'&&userMenu&&<div className="seneternal-card-user-menu">
            <button type="button" onClick={()=>{setUserMenu(false);setRosterOpen(false);setAccountOpen(true);}}><UserRound size={15}/> Account &amp; Friends</button>
            <button type="button" onClick={()=>{setUserMenu(false);setRosterOpen(false);setShowAccountGames(true);setAccountOpen(true);}}><Layers size={15}/> Active Games {accountSignedIn&&<small style={{marginLeft:'auto'}}>{cloudStatus}</small>}</button>
            <button type="button" aria-expanded={rosterOpen} onClick={()=>setRosterOpen(v=>!v)}><UserRoundPlus size={15}/> Add / Remove Players</button>
            <button type="button" onClick={()=>setGamePaused(!radialPaused)}>{radialPaused?<Play size={15}/>:<Pause size={15}/>} {radialPaused?'Play':'Pause'}</button>
            <button type="button" onClick={()=>{setUserMenu(false);setRosterOpen(false);radialTableAction('game-exit');}}><LogOut size={15}/> Exit Game</button>
          </div>}
        {chatOpen&&tableControlPrefs.controlMode==='card'&&<div className="seneternal-dock-section-title">Messages</div>}
        {chatOpen&&(!isConnected?<p>Join an online table to chat with players.</p>:<><div className="seneternal-chat-scroll">{chatMessages.map(m=><p key={m.id}><b>{m.name}</b> {m.text}</p>)}{!chatMessages.length&&<p>No messages yet.</p>}</div><form onSubmit={e=>{e.preventDefault();const value=chatDraft.trim();if(!value)return;void connection.current?.sendChat(value).then(()=>setChatDraft('')).catch(e=>inform(String(e)));}}><input aria-label="Chat message" maxLength={500} value={chatDraft} onChange={e=>setChatDraft(e.target.value)} placeholder="Message the table…"/><button type="submit" title="Send Message" aria-label="Send message" disabled={!chatDraft.trim()}>{tableControlPrefs.controlMode==='card'?<Send size={16}/>: 'Send'}</button></form></>)}
        {rosterOpen&&<><button className="seneternal-chat-invite" onClick={()=>{setRosterOpen(false);setUserMenu(false);setAccountOpen(true);}}><UserRoundPlus size={15}/> Invite / Manage Friends</button>{(isConnected?participants:game.players.map(p=>({...p,removed:false}))).map(p=><div className="seneternal-roster-row" key={p.id}><span>{p.name} · Player {String(p.seat+1).padStart(2,'0')}{p.removed?' · Removed':p.online?' · Online':' · Offline'}</span>{roomOwner&&p.id!==actor&&<button title={p.removed?'Restore Player':'Remove Player'} aria-label={(p.removed?'Restore ':'Remove ')+p.name} onClick={()=>{if(!p.removed&&!window.confirm('Remove '+p.name+' from this table? Their cards will be kept.'))return;void connection.current?.managePlayer(p.id,!!p.removed).catch(e=>inform(String(e)));}}>{tableControlPrefs.controlMode==='card'?(p.removed?<RotateCcw size={15}/>:<UserRoundMinus size={15}/>):p.removed?'Restore':'Remove'}</button>}</div>)}</>}
        </div>
      </section>}
      {tableControlPrefs.controlMode==='card'&&goldSizeOpen&&<div className="seneternal-gold-size-popover gold-size-floating" style={sizeAnchor} onPointerDown={e=>e.stopPropagation()}><input type="range" min={22} max={46} step={1} value={goldSize} aria-label="Gold controls size" onInput={e=>setGoldSize(Number(e.currentTarget.value))} onChange={e=>setGoldSize(Number(e.target.value))}/><small>{goldSize}px</small></div>}
      {tableControlPrefs.controlMode==='radial'&&!radialMuted&&!chatOpen&&chatMessages.some(m=>m.actor!==actor&&m.at>chatRead)&&<button className="seneternal-chat-notice" onClick={()=>setChatOpen(true)} aria-label="Open table chat">New Chat</button>}
    </div>
    {actionLogOpen&&createPortal(<div className="seneternal-receipt-backdrop"
      onPointerDown={event=>{if(event.target===event.currentTarget)setActionLogOpen(false);}}>
      <section className="seneternal-receipt" role="dialog" aria-modal="true"
        aria-label="Seneternal action log">
        <header className="seneternal-receipt-header">
          <div className="seneternal-receipt-insignia">S</div>
          <div><span className="seneternal-receipt-eyebrow">SENETERNAL · TABLE ACTIVITY</span>
            <h2>Action Log</h2><small>{orderedReceipt.length} entries · Newest first</small></div>
          <button type="button" className="seneternal-receipt-close"
            aria-label="Close receipt" onClick={()=>setActionLogOpen(false)}>×</button>
        </header>
        <div className="seneternal-receipt-scroll">
          <table className="seneternal-receipt-table">
            <colgroup><col className="seneternal-receipt-time-column"/><col className="seneternal-receipt-type-column"/>
              <col className="seneternal-receipt-location-column"/><col/></colgroup>
            <thead><tr><th scope="col">Time</th><th scope="col">Type</th>
              <th scope="col">Location</th><th scope="col">Description</th></tr></thead>
            <tbody>{orderedReceipt.slice().reverse().map(row=>{
              const date=receiptTimestamp(row.at);
              return <tr key={row.id}>
                <td className="seneternal-receipt-timestamp">
                  <span>{date.date}</span><span>{date.time}</span></td>
                <td><strong>{row.type}</strong></td>
                <td>{row.location}</td><td>{row.description}</td>
              </tr>;
            })}</tbody>
          </table>
          {!orderedReceipt.length&&<p className="seneternal-receipt-empty">
            No actions recorded yet. Table actions appear here automatically.</p>}
        </div>
        <footer className="seneternal-receipt-footer">
          <small>YYYYMMDD · HHMMSSTT · Session history saved in JSON</small>
          <div className="seneternal-receipt-actions">
            <input ref={receiptUpload} hidden type="file" accept=".json,application/json"
              onChange={importReceipt}/>
            <button type="button" onClick={()=>receiptUpload.current?.click()}>Import</button>
            <button type="button" onClick={exportReceipt}>Export game + log</button>
          </div>
        </footer>
      </section>
    </div>,document.body)}
    {deckboxGame&&<SavedDeckbox game={deckboxGame} onClose={()=>setDeckboxGame(null)} onLoad={loadStudioDeck} onManage={()=>{setStudioInitialGame(deckboxGame);setStudioDeckId(readDecks().find(d=>d.game===deckboxGame)?.id??'');setDeckboxGame(null);setTcgStudioOpen(true);}} onEdit={deck=>{setDeckboxGame(null);setStudioInitialGame(deck.game);setStudioDeckId(deck.id);setTcgStudioOpen(true);}}/>}
    {tcgStudioOpen&&<TcgDeckBuilder initialGame={studioInitialGame} initialDeckId={studioDeckId} onClose={()=>{setTcgStudioOpen(false);setStudioDeckId(undefined);}}
      onLoadOnTable={loadStudioDeck}
      snapMerged={playmat.snapMerged}
      onSnapMerged={value=>setPlaymat(p=>({...p,snapMerged:value}))}
      mergeHoverMs={mergeHoverMs} onMergeHoverMs={setMergeHoverMs}/>}
    {book&&createPortal(<div ref={settingsBackdropRef} className="reader-backdrop enlarged-book-backdrop" data-folio-focused={folioZoom??undefined} onMouseDown={event=>{if(event.target===event.currentTarget){if(folioZoom)setFolioZoom(null);else setBook(null);}}}>
      <div ref={folioShellRef} className="reader-scale-shell" style={{'--settings-book-scale':settingsScale,'--scaled-book-width':(SETTINGS_FOLIO_WIDTH*settingsScale)+'px','--scaled-book-height':(SETTINGS_FOLIO_HEIGHT*settingsScale)+'px'} as CSSProperties}>
      <section ref={folioReaderRef} className={"reader unified-tome reader-open-book tome-"+bookDesign+(book==='settings'?' settings-workspace':'')+(folioZoom?' folio-leaf-focused folio-focus-'+folioZoom:'')} style={folioZoom&&folioTransform?{transform:folioTransform,transformOrigin:'top left'}:undefined} role="dialog" aria-modal="true" aria-label={book+' book'}>
        <div className="reader-cover-board" aria-hidden="true"/>
        <div className="reader-page-stack" aria-hidden="true"><i className="folio-leaf-edge left"/><i className="folio-leaf-edge right"/><i className="folio-leaf-tail left"/><i className="folio-leaf-tail right"/></div>
        <div className="folio-metalwork" aria-hidden="true">{(['tl','tr','bl','br'] as const).map(corner=><i key={corner} className={'folio-metal-corner '+corner}/>)}</div>
        <div className="unified-tome-tabs" role="tablist" aria-label="Tome sections">{(['seneternal','games','settings'] as const).map(tab=><button key={tab} type="button" role="tab" aria-selected={book===tab} className={book===tab?'active':''} onClick={()=>setBook(tab)}>{tab==='seneternal'?'Seneternal':tab==='games'?'Games':'Settings'}</button>)}</div>
        <div className="reader-spread">
          <section className="reader-page reader-page-left" aria-label="Left page" aria-hidden={folioZoom==='right'?true:undefined}>
            <div className="folio-page-frame" aria-hidden="true">{(['tl','tr','bl','br'] as const).map(corner=><i key={corner} className={'folio-ink-corner '+corner}/>)}</div>
            <div className="reader-page-topline"><span>✦ &nbsp; SENETERNAL &nbsp; ✦</span><span>VOL. {book==='seneternal'?'I':book==='games'?'II':'III'}</span></div>
            <header className="reader-header">
              <span className="reader-mark">S</span>
              <div><span className="reader-eyebrow">THE SENETERNAL LIBRARY · VOLUME {book==='seneternal'?'01':book==='games'?'02':'03'}</span><h1>{book==='seneternal'?'Seneternal':book==='games'?'Games':'Settings'}</h1></div>
              {book==='settings'&&<label className="settings-search"><Search size={15}/><input value={settingsSearch} onChange={e=>setSettingsSearch(e.target.value)} placeholder="Find a setting…" aria-label="Find a settings category" onKeyDown={e=>{if(e.key==='Enter'&&settingsQuery){const first=SETTINGS_ITEMS.find(matchesSetting);if(first){setSettingsPage(first.id);setSettingsSearch('');}}}}/>{settingsSearch&&<button type="button" className="settings-clear-search" aria-label="Clear settings search" onClick={()=>setSettingsSearch('')}><X size={13}/></button>}</label>}
            </header>
            <div className="reader-left-content"><FolioFit>
              <div className="reader-engraving" aria-hidden="true"><span>❧</span><i/><span>❧</span></div>
              <p className="reader-left-kicker">{book==='seneternal'?'The tabletop companion':book==='games'?'The games collection':'The settings folio'}</p>
              <p className="reader-lead">{book==='seneternal'?'Your tabletop. Your rules. A living guide to the world of Seneternal.':
                book==='games'?'Every tabletop begins with a choice. Open a game, resume a session, or shape your own.':
                'The finer details of your table, carefully bound in one place.'}</p>
              <div className="reader-printed-rule" aria-hidden="true"><span>✦</span></div>
              {book==='seneternal'&&<nav className="reader-chapter-index" aria-label="Manual chapters">
                <h2>Contents</h2>
                {['Start with Games','Move & zoom','Your seat & books','Individual TCG mats','Bring your own games','Multiplayer','Eye & opponents','Castle & teams','Card actions'].map((chapter,i)=>
                  <button type="button" key={chapter} aria-current={manualChapter===i+1?'page':undefined} onClick={()=>setManualChapter(i+1)}>
                    <span>{String(i+1).padStart(2,'0')}</span><span>{chapter}</span><span className="reader-index-dots" aria-hidden="true"/></button>)}
              </nav>}
              {book==='games'&&<nav className="reader-chapter-index reader-volume-navigation" aria-label="Game chapters">
                <h2>Browse the collection</h2>
                <Tabs items={[{id:'all',label:'All Games'},{id:'recent',label:'Recent tables'},{id:'library',label:'Game library'},{id:'import',label:'Import game'},{id:'export',label:'Export game'},{id:'miniature',label:'Add miniature'},{id:'storage',label:'Upload storage'},{id:'tools',label:'Table tools'},{id:'tcg-tools',label:'TCG tools'},{id:'starter',label:'Starter deck'},{id:'history',label:'History & replay'}]} active={gamesPage} change={v=>setGamesPage(v as GamePage)}/>
              </nav>}
              {book==='settings'&&<nav className="settings-navigation" aria-label="Settings categories">
                {SETTINGS_GROUPS.map(group=>{
                  const items=group.items.filter(matchesSetting);
                  return items.length>0&&<div className={'settings-nav-group'+(settingsQuery?' has-search':'')} key={group.name}>
                    <h2>{group.name}</h2>
                    {items.map(item=><button type="button" key={item.id} aria-current={settingsPage===item.id?'page':undefined} title={item.description} onClick={()=>{setSettingsPage(item.id);setSettingsSearch('');}}>
                      <span>{item.label}<small>{item.description}</small></span><ChevronRight size={14}/>
                    </button>)}
                  </div>;
                })}
                {!SETTINGS_ITEMS.some(matchesSetting)&&<p className="settings-no-results">No matching categories. Try “dice”, “texture” or “server”.</p>}
                <label className="settings-mobile-navigation">Category
                  <select value={settingsPage} onChange={e=>setSettingsPage(e.target.value as SettingsPage)} aria-label="Settings category">
                    {SETTINGS_GROUPS.map(group=><optgroup key={group.name} label={group.name}>{group.items.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}
                  </select>
                </label>
              </nav>}
              <div className="reader-seal" aria-hidden="true"><span>✧</span><strong>S</strong><span>✧</span></div>
            </FolioFit></div>
            <footer className="reader-page-number folio-leaf-footer"><span>SENETERNAL · YOUR TABLETOP, YOUR RULES</span><FolioPageControls side="left" zoom={folioZoom} onToggle={toggleFolioZoom} onSwitch={setFolioZoom}/><span>— {book==='seneternal'?'1':book==='games'?'3':'5'} —</span></footer>
          </section>
          <div className="reader-spine-gutter" aria-hidden="true"/>
          <section className="reader-page reader-page-right" aria-label="Right page" aria-hidden={folioZoom==='left'?true:undefined}>
            <div className="folio-page-frame" aria-hidden="true">{(['tl','tr','bl','br'] as const).map(corner=><i key={corner} className={'folio-ink-corner '+corner}/>)}</div>
            <header className="reader-right-header">
              <span>{book==='seneternal'?'THE TABLETOP MANUAL':book==='games'?'GAMES & SESSIONS':'CUSTOMIZATION & CONTROLS'}</span>
              <button className="reader-close" onClick={()=>setBook(null)} aria-label="Close book"><X size={20}/></button>
            </header>
            <div className={book==='settings'?'reader-content seneternal-settings-content':'reader-content'}><FolioFit>
          {book==='seneternal'&&<div className="guide">
            <p className="intro">Your tabletop. Your rules. Your player name and seat tab contains three books.</p>
            <div className="guide-grid">
              {manualChapter===1&&<article id="seneternal-guide-1"><span>01</span><h3>Start with Games</h3><p>Open the Games book to choose a game type, resume a recent table, or load a community game from your library.</p></article>}
              {manualChapter===2&&<article id="seneternal-guide-2"><span>02</span><h3>Move &amp; zoom</h3><p>Drag pieces across the felt. Mouse-wheel scroll or two-finger touchpad scrolling zooms around the pointer. Pinch on a touchscreen to zoom. Click and drag empty table space to move the camera; grab a card to move only that card. Double-click the table (or press 0) to reset the view.</p></article>}
              {manualChapter===3&&<article id="seneternal-guide-3"><span>03</span><h3>Your seat &amp; books</h3><p>The compact gold Player ## tab tucks against the bottom of the screen. Clicking it expands the drawer upward and outward: the gold tag stays on top, with the books below. The green section and any custom display name appear only when expanded; the extra word Player is omitted from that green name label. Click the tag again to collapse it. Hovering does nothing. Choose your seat in Settings.</p></article>}
              {manualChapter===4&&<article id="seneternal-guide-4"><span>04</span><h3>Individual TCG mats</h3><p>Every seat has four rows, with 13 selectable card positions in each PLAY and HAND row (seven original slots plus six half-slots). Tap Eye to focus your mat. Hold for 0.25 seconds and choose an opponent to face them. Use + / − to merge or separate central regions. The mat includes LOCATIONS, RESERVE, WAIT, RESOURCE, LEADERS, DECK, DISCARD and REMOVE pockets.</p><div className="folio-topic-links"><button onClick={()=>setManualChapter(7)}>Eye &amp; opponents</button><button onClick={()=>setManualChapter(8)}>Castle &amp; teams</button><button onClick={()=>setManualChapter(9)}>Card actions</button></div></article>}
              {manualChapter===7&&<article id="seneternal-guide-7"><span>07</span><h3>Eye &amp; opponents</h3><p>Hold Eye for 0.25 seconds, then choose an opponent to place their mat across the battlefield divider. Left/right arrows cycle seats. Eye always shows the selected opponent across the divider, even if marked Ally. Tap Eye to return to the full table; hold it to return to your mat alone. Drag-to-pan is locked in opponent views; cards remain interactive.</p></article>}
              {manualChapter===8&&<article id="seneternal-guide-8"><span>08</span><h3>Castle &amp; teams</h3><p>Tap Castle to enter or leave the battlefield. Mark opponents using Sword (Enemy, above the divider) or Shield (Ally, alongside you). Tap an active icon to clear it; relationships are remembered individually. Castle defaults to All View. Hold Castle for 0.25 seconds to switch both groups to Single View; hold again to restore All View. Each group has independent cycling arrows. Click a mat in All View to focus that player without changing the other group. Unclassified players stay hidden; your mat stays full-size at left.</p></article>}
              {manualChapter===9&&<article id="seneternal-guide-9"><span>09</span><h3>Card actions</h3><p>Press D or the DECK arrow to draw, T to tap or untap, F to flip. Drag a card or token into REMOVE to remove it. Hold a card for 0.25 seconds to select stacks; click additional cards to add or remove them. Drag the selection together. Use the action radial for rotation, scale, shuffle, send and locking. Changes are undoable and replayable.</p></article>}
              {manualChapter===5&&<article id="seneternal-guide-5"><span>05</span><h3>Bring your own games</h3><p>Import JSON game packs and externally hosted sprite sheets. Large creator files stay on their own hosting.</p></article>}
              {manualChapter===6&&<article id="seneternal-guide-6"><span>06</span><h3>Multiplayer</h3><p>Open Account & Friends to create a table, invite friends, and resume any saved seat from the same browser. Online games use Seneternal’s secure HTTPS service, with shared progress saved in Supabase. No hosting setup is required.</p></article>}
            </div>
            <div className="folio-topic-links"><button disabled={manualChapter===1} onClick={()=>setManualChapter(n=>n-1)}>Previous chapter</button><button disabled={manualChapter===9} onClick={()=>setManualChapter(n=>n+1)}>Next chapter</button><button className="reader-primary" onClick={()=>{setBook('games');setGamesPage('all');}}>Open Games <ChevronRight size={17}/></button></div>
          </div>}
          {book==='games'&&<>
            {gamesPage==='all'&&<><div className="reader-heading"><div><h2>Choose a game</h2><p>Make the table yours. Your selection loads directly onto the felt.</p></div><label className="book-search"><Search size={15}/><input placeholder="Search games…" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
              <div className="game-choices">{KINDS.filter(k=>(k.label+k.description).toLowerCase().includes(search.toLowerCase())).map(k=><button className="game-choice" key={k.id} onClick={()=>startGame(k.id)}>
                <span className="game-symbol">{k.symbol}</span><span><strong>{k.label}</strong><small>{k.description}</small></span><ChevronRight size={18}/></button>)}</div>
            </>}
            {gamesPage==='recent'&&<><div className="reader-heading"><div><h2>Recent tables</h2><p>Continue any locally saved tabletop session.</p></div></div>
              {recent.length?<FolioList items={recent} size={5} label="Recent tables" searchText={item=>item.title} render={s=><button key={s.id} onClick={()=>loadRecent(s)}><Layers size={21}/><span><strong>{s.title}</strong><small>{s.game.objects.length} objects · {s.history.length} moves · {new Date(s.updated).toLocaleString()}</small></span><ChevronRight size={19}/></button>}/>:<p className="reader-empty">No recent games. Start one from All Games to save it here.</p>}
              <button className="reader-secondary" onClick={returnToEmpty}>Return to an empty table</button>
            </>}
            {gamesPage==='library'&&<>
              <div className="reader-heading"><div><h2>Game library</h2><p>Community game packs and your own creations.</p></div></div>
              {packs.length?<FolioList items={packs} size={5} label="Game packs" searchText={item=>item.name+" "+item.author} render={p=><button key={p.id} onClick={()=>loadPack(p)}><BookOpen size={21}/><span><strong>{p.name}</strong><small>{p.author} · {nameFor(p.kind)} · {p.objects.length} objects</small></span><ChevronRight size={19}/></button>}/>:<p className="reader-empty">Your library is empty. Import a game to add it here.</p>}
            </>}
            {gamesPage==='import'&&<div className="reader-block"><h3>Import a game</h3><p>Use a direct HTTPS link to a Seneternal JSON game pack, or select one from your device.</p>
                <div className="field-row"><input value={packUrl} onChange={e=>setPackUrl(e.target.value)} placeholder="https://your-storage/game.json"/><button onClick={importRemote}>Import URL</button></div>
                <label className="file-picker"><Upload size={18}/> Import JSON game pack <input type="file" accept=".json,application/json" onChange={importLocal}/></label>
              </div>}
            {gamesPage==='export'&&<details className="reader-details" open><summary>Export your current game</summary><div><label>Game name<input value={packTitle} onChange={e=>setPackTitle(e.target.value)}/></label><button className="reader-secondary" onClick={exportGame}><Download size={16}/> Export portable game pack</button></div></details>}
            {gamesPage==='miniature'&&<details className="reader-details" open><summary>Add a sprite-based miniature</summary><div><label>Miniature name<input value={assetName} onChange={e=>setAssetName(e.target.value)}/></label><label>Image URLs (one per line)<textarea rows={3} value={spriteUrls} onChange={e=>setSpriteUrls(e.target.value)} placeholder="https://your-storage/frame-00.webp"/></label><button className="reader-secondary" onClick={addSprite}><Plus size={16}/> Place miniature on table</button></div></details>}
            {gamesPage==='storage'&&<details className="reader-details" open><summary>Upload to your own storage</summary><div><p>Files go directly from your browser to your storage provider, not to Seneternal. Provide a short-lived presigned PUT URL.</p><label>Signed upload URL<input type="password" value={signedUrl} onChange={e=>setSignedUrl(e.target.value)}/></label><label className="file-picker"><Upload size={16}/>{uploadFile?uploadFile.name:'Choose file'}<input type="file" accept=".json,.png,.webp,.glb,.gltf,.zip" onChange={e=>setUploadFile(e.target.files?.[0]||null)}/></label><button className="reader-secondary" onClick={uploadDirect}>Upload directly</button></div></details>}
            {gamesPage==='tools'&&<><div className="reader-heading"><div><h2>Table tools</h2><p>All tabletop actions live inside your books.</p></div></div>
              <div className="tool-section"><h3>Place an object</h3><div className="tool-buttons"><button onClick={()=>takeAction('ADD',{object:{id:createId(),kind:'card',name:'New card',x:BOARD_CENTER,y:BOARD_CENTER,faceUp:true,color:'#b49acb'}})}><Plus size={17}/> Card</button><button onClick={()=>takeAction('ADD',{object:{id:createId(),kind:'token',name:'Token',x:BOARD_CENTER,y:BOARD_CENTER,color:'#b1bb8c'}})}><Plus size={17}/> Token</button><button onClick={()=>takeAction('ADD',{object:{id:createId(),kind:'die',name:'D6',x:BOARD_CENTER,y:BOARD_CENTER,color:'#dbd8c4',sides:6,value:1}})}><Dices size={17}/> Die</button><button onClick={placeDeckBox} title="Place a small top-down raised deck box on your table"><Package size={17}/> Deck box</button></div></div>
              <div className="tool-section"><h3>Game commands</h3><div className="tool-buttons"><button onClick={()=>takeAction('DRAW')}><Layers size={17}/> Draw</button><button onClick={()=>takeAction('SHUFFLE',{seed:Date.now()%10000000})}><Shuffle size={17}/> Shuffle</button><button onClick={botMove}><Zap size={17}/> Bot move</button><button onClick={()=>takeAction('NEXT_TURN')}><SkipForward size={17}/> End turn</button><button onClick={undo}><ArrowLeft size={17}/> Undo</button></div></div>
              <div className="tool-section"><h3>{activeObject?'Selected: '+activeObject.name:'Selected object'}</h3>{activeObject?<div className="tool-buttons"><button onClick={()=>takeAction('ROTATE',{id:selected,degrees:-30})}><RotateCw size={16}/> −30°</button><button onClick={()=>takeAction('ROTATE',{id:selected,degrees:30})}><RotateCw size={16}/> +30°</button><button onClick={()=>takeAction('FLIP',{id:selected})}><FlipHorizontal size={16}/> Flip</button><button onClick={()=>takeAction('CLONE',{id:selected,newId:createId()})}><Copy size={16}/> Clone</button>{activeObject.kind==='die'&&<button onClick={()=>takeAction('ROLL',{id:selected,seed:Date.now()})}><Dices size={16}/> Roll</button>}<button onClick={()=>{takeAction('DELETE',{id:selected});setSelected(null);}}><Trash2 size={16}/> Remove</button></div>:<p>Click a piece on the table to select it, then reopen this book.</p>}</div>
            </>}
            {gamesPage==='tcg-tools'&&game.kind==='tcg'&&<details className="reader-details" open><summary>TCG playmat controls</summary><div>
                <p>Hold a card to select; tap others to add/remove. Drag the selection together. Hold selected cards for the radial. <button className="reader-secondary" onClick={()=>{setBook('seneternal');setManualChapter(9);}}>Card action guide</button></p>
                <div className="tool-buttons"><button onClick={()=>takeAction('DRAW',{matSeat:seat})}>Draw from my mat</button>{activeObject?.kind==='card'&&<><button onClick={()=>takeAction('ROTATE',{id:selected,degrees:activeObject.rotation%180>=90?-90:90})}>Tap / untap</button><button onClick={()=>takeAction('FLIP',{id:selected})}>Flip selected card</button></>}</div>
                {(['Basic','Positive','Negative'] as const).map((kind,k)=><div key={kind}><h4>{kind} tokens</h4><div className="tool-buttons">{(k===0?['#FF3B30','#FF9500','#FFCC00','#4CD964','#007AFF','#5856D6','#FF2D55','#8E8E93']:k===1?['#A57C00','#FF006E','#5856D6','#007AFF','#FF3B30','#4CD964']:['#FF9500','#00FF87','#5856D6','#00F5FF','#FF006E','#8E8E93']).map((color,i)=>{const symbol=k===0?'■':k===1?['★','ϟ','↑','◆','♥','●'][i]:['△','⬡','Ⅱ','○','◇','⌛'][i];return <button key={color} aria-label={kind+' token '+(i+1)} style={{color:k===0?'#111':color,background:k===0?color:k===1?'#fff':'#0a0a0a',borderColor:color}} onClick={()=>{const cell=tcgMatCells(seat).find(c=>c.row===2&&c.column===1)!;takeAction('ADD',{object:{id:createId(),kind:'token',name:kind+' '+symbol,color,x:cell.x,y:cell.y,matSeat:seat}});}}>{symbol}</button>;})}</div></div>)}
              </div></details>}
            {gamesPage==='tcg-tools'&&game.kind!=='tcg'&&<p>Open a Trading Card Game to use these tools.</p>}
            {gamesPage==='starter'&&<details className="reader-details" open><summary>Build a starter TCG deck</summary><div><label>Deck name<input value={deckName} onChange={e=>setDeckName(e.target.value)}/></label><FolioList items={cards.map((card,i)=>({card,i}))} size={5} label="Deck cards" searchText={item=>item.card.name} render={({card,i})=><div key={i} className="card-editor-row"><span>{card.name}</span><button aria-label={'Remove '+card.name} onClick={()=>setCards(a=>a.filter((_,j)=>j!==i))}><X size={13}/></button><button onClick={()=>setCards(a=>a.map((c,j)=>i===j?{...c,amount:Math.max(1,c.amount-1)}:c))}><Minus size={13}/></button><strong>{card.amount}</strong><button onClick={()=>setCards(a=>a.map((c,j)=>i===j?{...c,amount:Math.min(60,c.amount+1)}:c))}><Plus size={13}/></button></div>}/><div className="field-row"><input value={cardName} onChange={e=>setCardName(e.target.value)} placeholder="Card name"/><button onClick={()=>{if(cardName.trim()){setCards(a=>[...a,{name:cardName.trim(),amount:1}]);setCardName('');}}}>Add</button></div><button className="reader-secondary" onClick={createDeck}>Load deck onto table</button></div></details>}
            {gamesPage==='history'&&<details className="reader-details" open><summary>Move history and replay</summary><div><p>{history.length} actions recorded in compact command format.</p><div className="history-entries"><FolioList items={history.slice().reverse()} size={6} label="Recorded moves" render={h=><button key={h.id} onClick={()=>{setReplayAt(h.seq);setBook(null);}}>{h.seq}. {h.type.toLowerCase().replaceAll('_',' ')}</button>}/></div>{replayAt!==null&&<button className="reader-secondary" onClick={()=>setReplayAt(null)}>Exit replay</button>}<button className="reader-secondary" onClick={exportReceipt}><Download size={15}/> Export moves</button></div></details>}
              <button className="reader-primary" onClick={()=>setBook(null)}>Return to table <ChevronRight size={16}/></button>
          </>}
          {book==='settings'&&<>
            <div className="settings-page-heading"><div><h2>{activeSettings.label}</h2><p>{activeSettings.description}</p></div><small>{['appearance','playmat','pieces','interface','general'].includes(settingsPage)?'Preferences save automatically':''}</small></div>
            {settingsPage==='appearance'&&<>
              <div className="seneternal-table-material-settings settings-table-on-paper">
                <div className="seneternal-settings-section-heading">
                  <h3 className="settings-visually-hidden">Table &amp; Surfaces</h3>
                <label className="seneternal-texture-quality">Texture Resolution
                  <select aria-label="Texture resolution" value={textureQuality}
                    onChange={e=>setTextureQuality(e.target.value as TextureQuality)}>
                    <option value="balanced">Balanced · up to 1024 px (Default)</option>
                    <option value="high">High · up to 2048 px</option>
                    <option value="ultra">Ultra · up to 4096 px</option>
                  </select>
                </label>
                  <button className="reader-secondary" type="button"
                    onClick={()=>{setMaterialHover(null);setTableMaterials({...DEFAULT_TABLE_MATERIALS});}}>Reset</button>
                </div>
                <div className="settings-table-preview-layout settings-material-studio">
                  <TableAppearancePreview materials={previewMaterials} customFloor={customFloorPattern}
                    activeSurface={materialPreviewSurface} onSelectSurface={chooseMaterialSurface}
                    previewLabel={materialHover?TABLE_MATERIAL_OPTIONS.find(item=>item.id===materialHover)?.label:undefined}
                    seat={seat} showMats={game.kind==='tcg'}/>
                <div className="seneternal-surface-grid settings-surface-picker" role="group" aria-label="Material destination">
                  {(['table','rim','floor'] as const).map(surface=>
                    <button type="button" key={surface}
                      aria-pressed={materialPreviewSurface===surface} className={'settings-surface-choice'+(materialPreviewSurface===surface?' is-active':'')}
                      onClick={()=>chooseMaterialSurface(surface)}>
                      <span className="seneternal-surface-preview" aria-hidden="true" style={materialSwatchStyle(tableMaterials[surface],customFloorPattern)}/>
                      <span className="settings-surface-info"><strong>{surface==='table'?'Table':surface==='rim'?'Rim':'Floor'}</strong><small>{TABLE_MATERIAL_OPTIONS.find(item=>item.id===tableMaterials[surface])?.label??'Custom'}</small></span>
                      {materialPreviewSurface===surface&&<Check size={13}/>}
                    </button>)}
                </div>
                <div className="seneternal-material-gallery">
                  <div className="seneternal-material-gallery-heading">
                    <strong>Material Gallery</strong>
                    <span className="settings-result-count" aria-live="polite">{visibleMaterials.length} finishes</span>
                  </div>
                  <div className="settings-finish-caption" aria-live="polite"><strong>{materialHover?'Preview':'Selected'}:</strong> {TABLE_MATERIAL_OPTIONS.find(item=>item.id===(materialHover??tableMaterials[materialPreviewSurface]))?.label??'Custom'}</div>
                  <div className="settings-material-filter">
                    <label className="settings-search material-search"><Search size={13}/><input value={materialSearch} onChange={e=>setMaterialSearch(e.target.value)} placeholder="Filter materials…" aria-label="Filter materials"/>{materialSearch&&<button type="button" className="settings-clear-search" aria-label="Clear material search" onClick={()=>setMaterialSearch('')}><X size={13}/></button>}</label>
                    <select aria-label="Material family" value={materialFilter} onChange={e=>setMaterialFilter(e.target.value as typeof materialFilter)}>
                      {([['all','All finishes'],['felt','Wool felt'],['wood','Wood'],['stone','Stone'],['leather','Leather'],['metal','Metal'],['glass','Glass'],...(materialPreviewSurface==='floor'?[['custom','Custom']]:[])]).map(([id,label])=><option key={id} value={id}>{label}</option>)}
                    </select>
                  </div>
                  {visibleMaterials.length===0&&<p className="settings-empty">No matching finishes. <button type="button" onClick={()=>{setMaterialSearch('');setMaterialFilter('all');}}>Clear filters</button></p>}
                  <div className="seneternal-material-options" onPointerLeave={()=>setMaterialHover(null)} role="radiogroup"
                    aria-label={'Choose '+materialPreviewSurface+' texture'}>
                    {visibleMaterials.slice(Math.min(materialPage,Math.max(0,Math.ceil(visibleMaterials.length/12)-1))*12,Math.min(materialPage,Math.max(0,Math.ceil(visibleMaterials.length/12)-1))*12+12).map(material=>{
                        const checked=tableMaterials[materialPreviewSurface]===material.id;
                        return <button type="button" role="radio"
                          key={material.id} aria-checked={checked}
                          className={'seneternal-material-choice'+(checked?' is-selected':'')}
                          title={material.label}
                          onPointerEnter={event=>{if(event.pointerType!=='touch')setMaterialHover(material.id);}}
                          onPointerLeave={()=>setMaterialHover(null)}
                          onFocus={()=>setMaterialHover(material.id)} onBlur={()=>setMaterialHover(null)}
                          onClick={()=>{setMaterialHover(null);setTableMaterials(current=>({...current,[materialPreviewSurface]:material.id}));}}>
                          <span className="seneternal-material-choice-swatch" aria-hidden="true"
                            style={materialSwatchStyle(material.id,customFloorPattern)}/>
                          <span className="seneternal-material-choice-name">{material.label}</span>
                          {checked&&<Check size={13} aria-hidden="true"/>}
                        </button>;
                      })}
                  </div><FolioPager count={visibleMaterials.length} size={12} page={materialPage} setPage={setMaterialPage} label="Material gallery"/>
                </div>
                </div>
              </div>
            </>}
            {settingsPage==='floor-image'&&<details className="seneternal-settings-fold seneternal-settings-inside" open>
                  <summary>Custom Floor Image <span className="seneternal-settings-summary-hint">Import a repeating tile</span></summary>
                  <div className="seneternal-settings-fold-body">
                    <label className="seneternal-floor-pattern-picker">
                      Image (PNG, JPG, WebP)
                      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={importFloorPattern}/>
                    </label>
                    <TableAppearancePreview materials={tableMaterials} customFloor={customFloorPattern}
                      activeSurface="floor" seat={seat} showMats={game.kind==='tcg'}/>
                    {customFloorPattern&&<div className="seneternal-floor-pattern-preview">
                      <img src={customFloorPattern} alt="Custom repeating floor material"/>
                      <button type="button" className="reader-secondary"
                        onClick={()=>setTableMaterials(current=>({...current,floor:'custom-pattern'}))}>
                        Use On Floor
                      </button>
                    </div>}
                    {floorPatternError&&<p role="alert">{floorPatternError}</p>}
                    {tableMaterials.floor==='custom-pattern'&&!customFloorPattern&&
                      <p>Choose a tile. Slate is displayed until an image is selected.</p>}
                  </div>
                </details>}
            {settingsPage==='interface'&&<>
              <details className="seneternal-settings-fold" open>
                <summary>Book <span className="seneternal-settings-summary-hint">Cover and position</span></summary>
                <div className="seneternal-settings-fold-body reader-block">
                  <label>Cover Design
                    <select value={bookDesign} onChange={e=>setBookDesign(e.target.value as typeof bookDesign)}>
                      <option value="tiny">Tiny Tome · Leather &amp; Brass</option>
                      <option value="dragon">Seneternal · Antique Teal &amp; Brass</option>
                      <option value="journal">Campaign Journal · Crimson</option>
                      <option value="arcane">Arcane Notebook · Gold Sigil</option>
                      <option value="strapped">Strapped Journal · Aged Hide</option>
                    </select>
                  </label>
                  <button type="button" className="reader-secondary"
                    onClick={()=>{setBookDock(game.kind==='tcg'?'left':'free');setBookOffset({x:0,y:0});}}>Reset Book Position</button>
                  {bookDesign==='dragon'&&<div className="folio-cover-artwork">
                    <label>Optional custom cover print
                      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={coverBusy}
                        onChange={async e=>{
                          const file=e.currentTarget.files?.[0];e.currentTarget.value='';
                          if(!file)return;setCoverBusy(true);setCoverMessage('');
                          try{
                            const saved=await installBookCoverArtwork(file);
                            setCoverRevision(bookCoverRevision());
                            setCoverMessage(saved?'Full-resolution artwork applied and saved.':'Artwork applied for this session; browser storage is full.');
                          }catch(error){setCoverMessage(error instanceof Error?error.message:String(error));}
                          finally{setCoverBusy(false);}
                        }}/>
                    </label>
                    {hasCustomBookCover()&&<button type="button" className="reader-secondary" onClick={()=>{resetBookCoverArtwork();setCoverRevision(bookCoverRevision());setCoverMessage('Native sculpted cover restored.');}}>Restore sculpted cover</button>}
                    {coverMessage&&<small role="status">{coverMessage}</small>}
                    <small>The default cover uses sculpted leather and brass. A personal image is optional and printed directly on the cover material on this device only.</small>
                  </div>}
                  <label>Book size outside drawer<select aria-label="Book size outside drawer" value={bookFreeScale} onChange={e=>setBookFreeScale(normalizeBookFreeScale(e.target.value))}>{BOOK_FREE_SCALES.map(scale=><option key={scale} value={scale}>{scale}×{scale===2?' (default)':''}</option>)}</select></label>
                  <p>Drop near the bottom of the open right drawer to dock. Lift the book out to enlarge it.</p>
                </div>
              </details>
            </>}
            {settingsPage==='general'&&<>
              <div className="reader-block"><h3>Table Controls</h3><div className="seneternal-control-style" role="radiogroup" aria-label="Control Style">{(['radial','card'] as const).map(mode=><button type="button" key={mode} role="radio" aria-checked={tableControlPrefs.controlMode===mode} className={tableControlPrefs.controlMode===mode?'highlight':''} onClick={()=>changeControlMode(mode)}>{mode==='radial'?'Radial Controls':'Card Controls'}</button>)}</div>
                <label>Startup View <select aria-label="Startup view" value={tableControlPrefs.startupCamera??'3d'} onChange={e=>{const next=e.target.value as '3d'|'overhead';setTableControlPrefs(p=>({...p,startupCamera:next,controlMode:next==='3d'?'card':p.controlMode}));setInitialSeated(next==='3d');setCameraMode(next==='3d'?'tcg':'flat');}}><option value="3d">3D Seated View</option><option value="overhead">Overhead</option></select></label>
                 <label>Camera Zoom Speed — {tableControlPrefs.cameraZoomSpeed??25}%<input aria-label="Camera zoom speed" type="range" min={5} max={100} step={5} value={tableControlPrefs.cameraZoomSpeed??25} onChange={e=>setTableControlPrefs(p=>({...p,cameraZoomSpeed:Number(e.target.value)}))}/></label>
              <label>Hold-zoom secondary image transparency — {tableControlPrefs.secondaryZoomTransparency??75}%<input aria-label="Hold-zoom secondary image transparency" type="range" min={0} max={100} value={tableControlPrefs.secondaryZoomTransparency??75} onChange={e=>setTableControlPrefs(p=>({...p,secondaryZoomTransparency:Number(e.target.value)}))}/></label>
              <label>Control Transparency — {tableControlPrefs.controlTransparency}%<input type="range" min={0} max={95} value={tableControlPrefs.controlTransparency} onChange={e=>setTableControlPrefs(p=>({...p,controlTransparency:Number(e.target.value)}))}/></label>

                {tableControlPrefs.controlMode==='radial'&&<>
                <h3>Action Radial</h3>
                <label>Lock To Screen Corner<select value={tableControlPrefs.corner} onChange={e=>setTableControlPrefs(p=>({...p,corner:e.target.value as RadialCorner}))}><option value="none">Unlocked</option><option value="top-left">Top Left</option><option value="top-right">Top Right</option><option value="bottom-left">Bottom Left</option><option value="bottom-right">Bottom Right</option></select></label>
                <label>Radial Size — <strong>{tableControlPrefs.size}%</strong><input aria-label="Radial size" type="range" min={60} max={160} step={5} value={tableControlPrefs.size} onChange={e=>setTableControlPrefs(p=>({...p,size:Number(e.target.value)}))}/></label>
                <label><input type="checkbox" checked={tableControlPrefs.lockSize} onChange={e=>setTableControlPrefs(p=>({...p,lockSize:e.target.checked}))}/> Lock Size Regardless Of Zoom</label>
                </>}
                <button className="reader-secondary" onClick={()=>{changeControlMode(DEFAULT_TABLE_CONTROL_PREFS.controlMode);setTableControlPrefs({...DEFAULT_TABLE_CONTROL_PREFS});}}>Restore Control Defaults</button>
              </div>
              <div className="reader-block"><h3>Turn orbs</h3>
                <label>Turn order<select aria-label="Turn order" disabled={isConnected&&!roomOwner} value={game.turnOrbDirection??'clockwise'} onChange={e=>takeAction('PLAYER_SCORE',{seat,action:'turn-direction',direction:e.target.value})}><option value="clockwise">Clockwise</option><option value="counterclockwise">Counter-Clockwise</option><option value="random">Random</option><option value="choice">Players’ Choice</option></select></label>
                <label>Active turn glow color<input aria-label="Turn glow color" type="color" value={turnColors.first} onChange={e=>{const next={...turnColors,first:e.target.value};writeTurnOrbColors(next);setTurnColors(next);}}/></label>
                <label>Waiting turn blink color<input aria-label="Waiting turn blink color" type="color" value={turnColors.second} onChange={e=>{const next={...turnColors,second:e.target.value};writeTurnOrbColors(next);setTurnColors(next);}}/></label>
                <label>Inactive turn color<input aria-label="Inactive turn color" type="color" value={turnColors.inactive} onChange={e=>{const next={...turnColors,inactive:e.target.value};writeTurnOrbColors(next);setTurnColors(next);}}/></label>
                <label>Pulse active turn<input aria-label="Pulse active turn" type="checkbox" checked={turnColors.pulse} onChange={e=>{const next={...turnColors,pulse:e.target.checked};writeTurnOrbColors(next);setTurnColors(next);}}/></label>
              </div>
              <div className="reader-block settings-field-grid"><h3>Player</h3><label>Display name<input value={playerName} maxLength={32} onChange={e=>setPlayerName(e.target.value)}/></label><label>My seat<select value={seat} onChange={e=>setSeat(Number(e.target.value))}>{Array.from({length:12},(_,i)=><option key={i} value={i}>Player {String(i+1).padStart(2,'0')}</option>)}</select></label></div>
              <div className="reader-block">
                <h3>Card gestures and selections</h3>
                <label><input type="checkbox" checked={handHoldView}
                  onChange={e=>{const enabled=e.target.checked;if(radialPaused||replayAt!==null){inform('Resume the game before changing Play 00.');return;}const ids=current.current.objects.filter(c=>c.kind==='card'&&c.matSeat===seat&&(!c.owner||c.owner===(isConnected?actor:'local'))&&(c.zone==='HAND'||!enabled&&c.zone==='TABLE'&&tcgDropZone(c.x,c.y,seat)?.zone==='HAND')).map(c=>c.id);if(ids.length)takeAction('BATCH_CARD_ACTION',enabled?{action:'open-play00',matSeat:seat,ids}:{action:'close-play00',matSeat:seat,ids});setHandHoldView(enabled);}}/> Hold cards in hand (Play 00 becomes a normal play area)</label>
                <div className="reader-block held-hand-settings"><h3>Held hand appearance</h3>
                  <label>Resting card depth — {heldHandPrefs.idleDepth}%<input type="range" min={0} max={100} step={1} value={heldHandPrefs.idleDepth} onChange={e=>setHeldHandPrefs(p=>({...p,idleDepth:Number(e.target.value)}))}/></label>
                  <label>Hovered card size — {heldHandPrefs.hoverSize}%<input type="range" min={100} max={300} step={10} value={heldHandPrefs.hoverSize} onChange={e=>setHeldHandPrefs(p=>({...p,hoverSize:Number(e.target.value)}))}/></label>
                  <label><input type="checkbox" checked={heldHandPrefs.microHand} onChange={e=>setHeldHandPrefs(p=>({...p,microHand:e.target.checked}))}/> Auto-minimize hand to bottom right</label>
                  <label><input type="checkbox" checked={heldHandPrefs.animateFlight!==false} disabled={!heldHandPrefs.microHand} onChange={e=>setHeldHandPrefs(p=>({...p,animateFlight:e.target.checked}))}/> Animate hand flights</label>
                  <label>Micro-hand size — {heldHandPrefs.microSize}%<input type="range" min={0} max={100} step={1} disabled={!heldHandPrefs.microHand} value={heldHandPrefs.microSize} onChange={e=>setHeldHandPrefs(p=>({...p,microSize:Number(e.target.value)}))}/></label>
                  <label>Minimize after inactivity — {(heldHandPrefs.idleMs/1000).toFixed(1)} s<input type="range" min={0} max={10000} step={500} disabled={!heldHandPrefs.microHand} value={heldHandPrefs.idleMs} onChange={e=>setHeldHandPrefs(p=>({...p,idleMs:Number(e.target.value)}))}/></label>
                </div>
                <label><input type="checkbox" checked={holdSelectStacks}
                  onChange={e=>setHoldSelectStacks(e.target.checked)}/> Hold-to-select stacks instead of hold-to-inspect cards</label>
                <label>Card-view hold time — {cardViewHoldMs} ms
                  <input type="range" min="100" max="1500" step="50"
                    value={cardViewHoldMs} onChange={e=>setCardViewHoldMs(Number(e.target.value))}/></label>
                <label><input type="checkbox" checked={autoDeselect}
                  onChange={e=>setAutoDeselect(e.target.checked)}/> Automatically deselect inactive selections</label>
                <label>Inactive selection delay — {((tableControlPrefs.controlMode==='card'?Math.max(8000,deselectMs):deselectMs)/1000).toFixed(1)} seconds
                  <input type="range" min={tableControlPrefs.controlMode==='card'?8000:500} max="30000" step="500"
                    disabled={!autoDeselect} value={tableControlPrefs.controlMode==='card'?Math.max(8000,deselectMs):deselectMs}
                    onChange={e=>setDeselectMs(Number(e.target.value))}/></label>

              </div>
              <div className="reader-block"><h3>Play mode</h3><div className="tool-buttons">{(['sandbox','turn-based','asynchronous'] as PlayMode[]).map(m=><button className={game.mode===m?'highlight':''} key={m} onClick={()=>takeAction('SET_MODE',{mode:m})}>{m==='sandbox'?'Live Sandbox':m==='turn-based'?'Turn Based':'Asynchronous'}</button>)}</div></div>
            </>}
            {settingsPage==='session'&&<details className="seneternal-settings-fold settings-session" open><summary>Current table <span className="seneternal-settings-summary-hint">{nameFor(game.kind)} · {game.objects.length} objects</span></summary><div className="seneternal-settings-fold-body"><p>{history.length} recorded moves</p><button className="reader-secondary" onClick={returnToEmpty}>Clear view and open an empty table</button></div></details>}
            {settingsPage==='dice-controls'&&<details className="seneternal-settings-fold" open><summary>Dice &amp; Coin Interactions <span className="seneternal-settings-summary-hint">Hold, throw, lifetime</span></summary>
  <div className="seneternal-settings-fold-body">              <div className="reader-block">
                <h3>Die interactions</h3>
                <p>Hold a loose die to reroll it; click to repeat its result. Hold a source die to reset its count.</p>
                <label>Hold to pick up — {(diceHoldMs/1000).toFixed(2)} seconds
                  <input type="range" min={100} max={1000} step={50} value={diceHoldMs}
                    onChange={e=>setDiceHoldMs(Number(e.target.value))}/>
                </label>
                <label>Throw Distance — {tableControlPrefs.throwDistance??100}%<input aria-label="Throw distance" type="range" min={25} max={200} step={5} value={tableControlPrefs.throwDistance??100} onChange={e=>setTableControlPrefs(p=>({...p,throwDistance:Number(e.target.value)}))}/></label>
                <button type="button" className="reader-secondary" onClick={()=>setTableControlPrefs(p=>({...p,throwDistance:100}))}>Reset Throw Distance</button>
                <label><input type="checkbox" checked={tableControlPrefs.stopThrowsAtWall!==false} onChange={e=>setTableControlPrefs(p=>({...p,stopThrowsAtWall:e.target.checked}))}/> Stop dice and coin throws at the battle wall</label>
                <p><strong>Loose die &amp; flipcoin lifetime:</strong> 10 seconds.
                  The result fades near the end, then is permanently removed.
                  Use Undo or return it to the drawer before the deadline to
                  remove or recover it. Source generators never disappear.</p>
              </div></div>
</details>}
            {settingsPage==='help'&&<>
              <details className="seneternal-settings-fold"><summary>Camera &amp; View Guide</summary><p>Wheel, touchpad or pinch zooms; drag empty felt to pan. + / − zoom, 0 resets. The Eye and Castle controls focus opponents or arrange teams; pan remains locked while facing them. Open the manual for the full controls.</p><div className="folio-topic-links"><button onClick={()=>{setBook('seneternal');setManualChapter(7);}}>Eye &amp; opponents</button><button onClick={()=>{setBook('seneternal');setManualChapter(8);}}>Castle &amp; teams</button></div></details>
              <details className="seneternal-settings-fold"><summary>Stacks &amp; Selection Guide</summary>
                <p>A stationary <strong>0.25-second hold</strong> starts selection mode. Tap more cards or stacks once to add them; tap selected cards to remove them. Drag any selected card to move the entire selection together. A small <strong>13 px</strong> breakaway threshold resists accidental motion.</p>
                <p>Use the fixed radial at the bottom center of your playmat to apply actions to selected cards. Hold its center to collapse or expand the wheel.</p>
              </details>
<details className="seneternal-settings-fold"><summary>Right Drawer Instructions</summary>
                <p>Flip Coin, D04, D06, D08, D10, D12, D20 and D100 are permanent in the right drawer alongside the two coin generators. The book stays visible on the table, independent of the drawers. Tap a die to select one, tap repeatedly to increase its count (maximum 20). Select different dice to combine them. Drag any selected die to throw the entire selection with natural motion, screen and tray wall rebounds, and collisions between the dice. Reaching 20 automatically throws the selection. All selected dice participate in one throw, and their individual rolls are calculated and logged. The centered face displays the combined result; inspect a thrown die for its individual results.</p>
              </details>

            </>}
            {settingsPage==='mat-trays'&&<>
  <details className="seneternal-settings-fold" open><summary>Playmat &amp; Trays <span className="seneternal-settings-summary-hint">Labels, wood and artwork</span></summary>
    <div className="seneternal-settings-fold-body"><div className="reader-block"><h3>Playmat label size</h3>
                <label htmlFor="playmat-label-scale">Label scale — {Math.round(labelScale*100)}%
                <input id="playmat-label-scale" type="range" min={75} max={200} step={5}
                  value={Math.round(labelScale*100)} onChange={e=>setLabelScale(Number(e.target.value)/100)}/></label>
                <button className="reader-secondary" type="button" onClick={()=>setLabelScale(1.25)}>Reset to 125%</button>
              </div><div className="reader-block"><h3>Wooden side boxes</h3><p>Two empty wooden trays, one card wide and three cards tall, follow your playmat in every view.</p>
                <label htmlFor="wood-box-finish">Wood finish</label>
                <select id="wood-box-finish" value={playmat.sideBoxStyle}
                  onChange={e=>setPlaymat(p=>({...p,sideBoxStyle:e.target.value as PlaymatAppearance['sideBoxStyle']}))}>
                  <option value="walnut">Dark walnut tray</option>
                  <option value="carved">Carved wooden chest</option>
                  <option value="maple">Light maple</option>
                  <option value="ebony">Ebony</option>
                  <option value="mahogany">Mahogany</option>
                </select>
              </div></div>
  </details>
            </>}
            {(settingsPage==='playmat'||settingsPage==='mat-artwork'||settingsPage==='mat-placement')&&<PlaymatEditor appearance={playmat} setAppearance={setPlaymat}
                section={settingsPage==='mat-artwork'?'artwork':settingsPage==='mat-placement'?'placement':'finish'}
                merges={viewedGame.centerMerges??[]} seat={seat} inform={inform}/>}
            {settingsPage==='pieces'&&<>
  <details className="seneternal-settings-fold" open><summary>Dice <span className="seneternal-settings-summary-hint">Sets and individual finishes</span></summary>
    <div className="seneternal-settings-fold-body"><div className="reader-block seneternal-dice-appearance-settings">
                <h3>Dice Appearance</h3>
                <p>Choose the finish for every die and the flip coin. Styles use lightweight, procedurally rendered materials—no texture downloads. The same finish appears in the tray, during 3D rolls, and after landing.</p>
                <div className="seneternal-dice-theme-grid" role="group" aria-label="Dice designs">
                  <FolioList items={DICE_THEMES} size={8} label="Dice themes" className="folio-dice-grid" render={theme=>
                    <button type="button" key={theme.id}
                      className={'seneternal-dice-theme-card'+(diceAppearance.all===theme.id?' selected':'')}
                      aria-pressed={diceAppearance.all===theme.id}
                      onClick={()=>setDiceAppearance(p=>({...p,all:theme.id}))}>
                      <span className="seneternal-dice-theme-preview" style={{
                        background:`radial-gradient(circle at 26% 23%, ${theme.second}, ${theme.base} 57%, #161926 100%)`,
                        borderColor:theme.edge,
                        boxShadow:`inset -5px -6px 7px #0007,inset 3px 3px 5px #fff6,0 4px 10px #0006`,
                        color:theme.ink
                      }} aria-hidden="true">20</span>
                      <span>{theme.name}</span>
                    </button>}/>
                </div><button type="button" className="reader-secondary" onClick={()=>setDiceAppearance({all:DEFAULT_DICE_APPEARANCE.all,overrides:{}})}>Reset dice designs</button></div></div></details></>}
            {settingsPage==='dice-individual'&&<>
                <details className="seneternal-settings-fold settings-nested" open><summary>Individual die designs <span className="seneternal-settings-summary-hint">Optional overrides</span></summary><div className="seneternal-settings-fold-body">
                <p>“Use set” follows the selected theme above.</p>
                <div className="seneternal-dice-per-die">
                  {DICE_SIDES.map(sides=><label key={sides}>
                    <span>{diceLabel(sides)}</span>
                    <select aria-label={diceLabel(sides)+' appearance'}
                      value={diceAppearance.overrides[String(sides)]??''}
                      onChange={e=>setDiceAppearance(p=>{
                        const overrides={...p.overrides};
                        if(!e.target.value)delete overrides[String(sides)];
                        else overrides[String(sides)]=e.target.value as DiceThemeId;
                        return {...p,overrides};
                      })}>
                      <option value="">Use set</option>
                      {DICE_THEMES.map(theme=><option value={theme.id} key={theme.id}>{theme.name}</option>)}
                    </select>
                  </label>)}
                </div>
                </div></details>
                <button type="button" className="reader-secondary"
                  onClick={()=>setDiceAppearance({all:DEFAULT_DICE_APPEARANCE.all,overrides:{}})}>
                  Reset dice designs
                </button>
            </>}
            {settingsPage==='coins'&&<>
  <details className="seneternal-settings-fold" open><summary>Coins <span className="seneternal-settings-summary-hint">Finish, shine and size</span></summary>
    <div className="seneternal-settings-fold-body"><div className="reader-block"><h3>Token coins</h3>
                <p>The upper 1 coin is an editable inscription: click its number and type digits, commas, + or −. It has no radial. The lower 10 coin retains the radial for duplication, arithmetic and color. Drag either to place a matching coin. Small cabinet handles retract each drawer.</p>
                <label>Editable coin inscription
                  <input type="text" inputMode="text" maxLength={20}
                    aria-label="Editable 1 coin inscription"
                    value={customCoinText}
                    onChange={e=>{
                      const value=e.target.value;
                      if(/^[0-9,+-]{0,20}$/.test(value)){
                        setCustomCoinText(value);
                        const n=Math.abs(Number(value.replaceAll(',','')));
                        if(Number.isInteger(n)&&n>=1&&n<=9999)setCustomCoinValue(n);
                      }
                    }}/>
                </label>
                <label>Finish<select value={coinAppearance.finish}
                  onChange={e=>setCoinAppearance(p=>({...p,finish:e.target.value as CoinFinish}))}>
                  <option value="polished">Polished metal</option><option value="brushed">Brushed metal</option>
                  <option value="matte">Antique matte</option><option value="enamel">Lacquered enamel</option>
                </select></label>
                <label>Shine — {coinAppearance.shine}%<input type="range" min={0} max={100} step={5}
                  value={coinAppearance.shine} onChange={e=>setCoinAppearance(p=>({...p,shine:Number(e.target.value)}))}/></label>
                <label>Rim depth — {coinAppearance.bevel}%<input type="range" min={0} max={100} step={5}
                  value={coinAppearance.bevel} onChange={e=>setCoinAppearance(p=>({...p,bevel:Number(e.target.value)}))}/></label>
                <label>Coin size — {Math.round(coinAppearance.size*100)}%<input type="range" min={.55} max={1.3} step={.05}
                  value={coinAppearance.size} onChange={e=>setCoinAppearance(p=>({...p,size:Number(e.target.value)}))}/></label>
                <button className="reader-secondary" onClick={()=>setCoinAppearance(DEFAULT_COIN_APPEARANCE)}>Restore coin appearance</button>
              </div></div>
  </details>
            </>}
            {settingsPage==='interface'&&<>
  <details className="seneternal-settings-fold" open><summary>Button Appearance <span className="seneternal-settings-summary-hint">Opacity and hover</span></summary>
    <div className="seneternal-settings-fold-body"><div className="reader-block">
                <h3>Playmat Centering</h3>
                <label>Centering Assist — <strong>{tableControlPrefs.centering}%</strong><input aria-label="Centering assist" type="range" min={0} max={100} step={1} value={tableControlPrefs.centering} onChange={e=>setTableControlPrefs(p=>({...p,centering:Number(e.target.value)}))}/></label>
                <label><input type="checkbox" checked={tableControlPrefs.hoverZoom} onChange={e=>setTableControlPrefs(p=>({...p,hoverZoom:e.target.checked}))}/> Hover Zoom On Objects</label>
                <h3>Opponent Drawers</h3>
                <label><input type="checkbox" checked={showOpponentDrawers} onChange={e=>setShowOpponentDrawers(e.target.checked)}/> Show opponent drawers</label>
                <label><input type="checkbox" disabled={!showOpponentDrawers} checked={showOpponentDrawers&&showOpponentDrawerContents} onChange={e=>setShowOpponentDrawerContents(e.target.checked)}/> Show opponent drawer contents</label>
                <p>Both are hidden by default. These preferences affect your own view only.</p>
                <h3>TCG center-section controls</h3>
                <p>On your playmat, hover over a small circular + button between the four middle sections. After the hover delay, click to combine neighboring sections into a larger, freely usable area. Use Playmat → Card placement to switch between precise snap slots and boundary-contained free placement. Hover and click − to separate the sections again.</p>
                <label htmlFor="merge-control-opacity">Button transparency — <strong>{Math.round((1-mergeOpacity)*100)}% transparent</strong>
                  <input id="merge-control-opacity" aria-label="Center merge button transparency" type="range"
                    min={.05} max={.5} step={.01} value={mergeOpacity}
                    onChange={e=>setMergeOpacity(Number(e.target.value))}/>
                </label>
                <label htmlFor="merge-hover-delay">Hover to activate — <strong>{(mergeHoverMs/1000).toFixed(2)} seconds</strong>
                  <input id="merge-hover-delay" aria-label="Center merge hover duration" type="range"
                    min={100} max={2500} step={50} value={mergeHoverMs}
                    onChange={e=>setMergeHoverMs(Number(e.target.value))}/>
                </label>
                <div className="tool-buttons"><button onClick={()=>{setMergeOpacity(MERGE_OPACITY_DEFAULT);setMergeHoverMs(MERGE_DELAY_DEFAULT);}}>Restore default appearance</button></div>
                <p>Both preferences are saved in this browser. Merges themselves belong to the table and appear in saved games and replays.</p>
              </div></div>
  </details>
</>}
            {settingsPage==='deckbuilder'&&<div className="reader-block"><h3>Deck workspace</h3><p>Build, import, and load decks directly onto the table.</p><button className="reader-primary" onClick={()=>{setBook(null);setDeckboxGame(null);setStudioInitialGame(currentDeckboxGame(game.objects,seat,rememberedDeckboxGame()));setTcgStudioOpen(true);}}>Open Deckbuilder</button></div>}
            {settingsPage==='multiplayer'&&<div className="seneternal-play-together">
              <p className="settings-inline-note">Create or join a table using an invitation link. Invited friends do not need accounts.</p>
              {legacyInvite&&<section className="seneternal-online-card" role="alert"><strong>Old invitation: {legacyInvite}</strong><p>This table belongs to the retired server. Its save has not been deleted or replaced. Ask the host to start a new table, then send a new invitation.</p><button type="button" className="reader-primary" onClick={createOnlineTable}>Start a new table</button></section>}
              <section className="seneternal-multi-status" aria-live="polite">
                <span className={'seneternal-multi-status-led '+(isConnected?'online':endpoint?'waiting':'missing')}/>
                <div><strong>{isConnected?'Connected to '+room:endpoint?'Ready for multiplayer':'Online hosting not connected'}</strong>
                  <small>{onlineStatus}{isConnected?' · Your table autosaves on the server':''}</small></div>
              </section>
              <div className="seneternal-online-cards">
                <section className="seneternal-online-card">
                  <div className="seneternal-online-card-mark"><Plus size={19}/></div>
                  <strong>Start a table</strong>
                  <p>Make a new shared room. Friends join using one invitation link.</p>
                  <button type="button" className="reader-primary" onClick={createOnlineTable}>Create online table <ChevronRight size={17}/></button>
                </section>
                <section className="seneternal-online-card">
                  <div className="seneternal-online-card-mark"><Users size={19}/></div>
                  <strong>Join a friend</strong>
                  <p>Paste the invitation link or room code.</p>
                  <input value={joinInput} onChange={e=>setJoinInput(e.target.value)}
                    placeholder="Paste invite link or room code" aria-label="Invite link or room code"
                    onKeyDown={e=>{if(e.key==='Enter')joinEnteredTable();}}/>
                  <button type="button" className="reader-secondary" onClick={joinEnteredTable}>Join table <ChevronRight size={17}/></button>
                </section>
              </div>
              {isConnected&&<section className="seneternal-online-current">
                <div className="seneternal-online-current-header"><strong>Current table</strong><span>{room}</span></div>
                <div className="tool-buttons">
                  <button type="button" className="reader-primary" onClick={shareRoom}><Link2 size={16}/> Copy / share invitation</button>
                  <button type="button" onClick={disconnect}><WifiOff size={16}/> Leave table</button>
                </div>
                <div className="seneternal-online-players" aria-label="Saved players">
                  {game.players.map(player=><span key={player.id} className={player.online?'online':'away'}>
                    <i/>{player.name} · seat {player.seat+1}{player.id===actor?' (you)':''}{!player.online?' · away':''}
                  </span>)}
                </div>
                <small>Shared pieces and seats are saved automatically. Leaving does not erase your place.</small>
              </section>}
            </div>}
            {settingsPage==='rooms'&&<section className="seneternal-saved-rooms">
                <h3>Continue a saved game</h3>
                <FolioList items={onlineRoomsList} size={6} label="Saved rooms" searchText={item=>item.room} render={previous=><button type="button" key={previous.endpoint+'|'+previous.room}
                  onClick={()=>joinRoom({room:previous.room,endpoint:previous.endpoint})}>
                  <RotateCw size={15}/><span>{previous.room}</span><small>{previous.seat===null?'Spectator':'Seat '+((previous.seat??0)+1)}</small>
                </button>}/>
              </section>}
              {settingsPage==='hosting'&&<details className="seneternal-hosting-panel" open
                >
                <summary><Settings2 size={15}/><span>{endpoint?'Multiplayer connection settings':'Set up online hosting once'}</span>
                  <small>{endpoint?'Edit or test server':'Required to create online rooms'}</small></summary>
                <div className="seneternal-hosting-body">
                  <p>Seneternal includes secure online hosting. Standard HTTPS works without WebSocket upgrades or inbound ports. Custom relays are optional.</p>
                  <button type="button" className="reader-secondary" onClick={()=>{setEndpoint(DEFAULT_RELAY);setHostingHealth('untested');try{localStorage.setItem('seneternal.ws',DEFAULT_RELAY);}catch{}}}>Use Seneternal hosting</button>
                  <label>Multiplayer server address
                    <input value={endpoint} onChange={e=>{setEndpoint(e.target.value);setHostingHealth('untested');}}
                      placeholder="https://your-service.onrender.com"/>
                  </label>
                  <button type="button" className="reader-primary" disabled={hostingBusy||!endpoint.trim()}
                    onClick={testRelay}>{hostingBusy?'Checking connection…':'Save & test connection'} <Wifi size={16}/></button>
                  {hostingHealth==='ready'&&<small className="seneternal-hosting-ok"><Check size={14}/> Server is reachable.</small>}
                  {hostingHealth==='error'&&<small className="seneternal-hosting-error">Unable to connect. Check the server's /health page and deployment status.</small>}
                  <small>Seneternal hosting uses HTTPS directly. No VPN changes or separate server setup are needed.</small>
                </div>
              </details>}
            {settingsPage==='scripting'&&<>
              <div className="reader-block"><label>Lua script<textarea rows={12} className="code-edit" spellCheck={false} value={script} onChange={e=>setScript(e.target.value)}/></label><button className="reader-secondary" onClick={executeLua}><Play size={16}/> Run script</button><p>{scriptOutput||'Ready to execute.'}</p></div>
              <p className="reader-footnote"><ShieldCheck size={15}/> Untrusted public scripts need stricter per-game limits before production multiplayer.</p>
            </>}
            {settingsPage==='updates'&&<details className="seneternal-settings-fold seneternal-updates-fold" open>
                <summary>Updates &amp; Version</summary>
                <div className="seneternal-settings-fold-body"><UpdatesSection/></div>
              </details>}
          </>}
            </FolioFit></div>
            <footer className="reader-footer folio-leaf-footer"><span>✧ &nbsp; SENETERNAL LIBRARY &nbsp; ✧</span><FolioPageControls side="right" zoom={folioZoom} onToggle={toggleFolioZoom} onSwitch={setFolioZoom}/><span>— {book==='seneternal'?'2':book==='games'?'4':'6'} —</span></footer>
          </section>
        </div>
      </section>
      </div>
    </div>,document.body)}
    {replayAt!==null&&!book&&<button className="replay-return" onClick={()=>setReplayAt(null)}>Replay · Return to live table <X size={16}/></button>}
    {notice&&<div className="table-toast" role="status">{notice}<button aria-label="Dismiss" onClick={()=>setNotice('')}><X size={14}/></button></div>}
  </div>;
}
