import {applyCommand,drawPileFor,drawCandidates,type DrawPile,type Command,type EventRecord,type GameKind,type GameState,type Player,type SharedAppearance,type RoomHistorySummary} from '@seneternal/core';
import {MOTION_EVENT,type LiveMotion,type RemoteMotion} from './liveMotion.ts';
import type {RoomChatMessage,RoomParticipant,RoomExtras} from './roomSocial.ts';

export interface RoomCallbacks {
  onState:(state:GameState)=>void;
  onEvent:(event:EventRecord)=>void;
  onPlayers:(players:Player[])=>void;
  onHistory?:(history:RoomHistorySummary)=>void;
  onPendingDraws?:(count:number)=>void;
  onStatus:(status:string)=>void;
  onError:(message:string)=>void;
  onJoined?:(seat:number|null,room:string)=>void;
  onSocial?:(chat:RoomChatMessage[],participants:RoomParticipant[],owner:boolean,extras?:RoomExtras)=>void;
}
export const DEFAULT_RELAY='wss://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer';
export const LEGACY_RELAY='wss://seneternal-multiplayer.onrender.com';
export function isManagedRelay(address:string){try{const u=new URL(address);return u.host==='tbrqqjrzknhdnwcpkqro.supabase.co'&&u.pathname.replace(/\/$/,'')==='/functions/v1/seneternal-multiplayer';}catch{return false;}}
export function isLegacyRelay(address?:string|null){try{return new URL(address||'').hostname==='seneternal-multiplayer.onrender.com';}catch{return false;}}
export function defaultRelay(address?:string|null){return !address||isLegacyRelay(address)?DEFAULT_RELAY:address;}

type JoinMessage={
  type:'join';room:string;kind:GameKind;actor:string;seat:number;name:string;token:string;create:boolean;
};
type RoomMessage={
  type:string;message?:string;error?:string;seat?:number|null;room?:string;
  state?:GameState;capabilities?:{orderedCommands?:number};rejected?:{id:string;error:string}[];history?:RoomHistorySummary;event?:EventRecord;players?:Player[];revision?:number;accepted?:string[];motions?:RemoteMotion[];wakeTopic?:string;wakeKey?:string;chat?:RoomChatMessage[];participants?:RoomParticipant[];owner?:boolean;extras?:RoomExtras;
};
const LOOP=125;
const WAKE_LOOP=650;
const IDLE_LOOP=750;
const COMMAND_BATCH_MS=12;
const MAX_PENDING=128;
const WAKE_STALL_MS=200; // A wake must not queue behind a multi-second HTTPS request.
const WAKE_RETRY_MAX=15000;
/** Image data is uploaded as tiny preview textures, never unbounded originals.
 * The owner's full-resolution local playmat remains untouched. */
async function compactAppearance(appearance:SharedAppearance):Promise<SharedAppearance>{
  if(!appearance.playmat)return appearance;
  const images:Record<string,string>={};
  for(const [id,url] of Object.entries(appearance.playmat.images??{})){
    if(!url.startsWith('data:image/')||url.length<24000){images[id]=url;continue;}
    try{
      const image=new Image();
      image.src=url;
      await image.decode();
      const aspect=image.naturalWidth/Math.max(1,image.naturalHeight);
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(aspect>=1?320:320*aspect));
      canvas.height=Math.max(1,Math.round(aspect>=1?320/aspect:320));
      canvas.getContext('2d')?.drawImage(image,0,0,canvas.width,canvas.height);
      const preview=canvas.toDataURL('image/webp',.66);
      if(preview.length<60000)images[id]=preview;
    }catch{/* Preserve other image settings even if this source cannot decode. */}
  }
  return {...appearance,playmat:{...appearance.playmat,images}};
}


/** WSS preferred; same-origin HTTPS requests are the VPN-friendly fallback.
 * Server authority is identical for both paths. Player secrets travel in POST
 * bodies, never in shared invite links or URLs. */
export class RoomConnection {
  private ws:WebSocket|null=null;
  private stopped=false;
  private joined=false;
  private mode:'websocket'|'http'|'opening'='opening';
  private tick:number|undefined;
  private timeout:number|undefined;
  private lastSeq=-1;
  private authoritative:GameState|null=null;
  private pending=new Map<string,Command>();
  private lastView='';
  private lastHeartbeat=0;
  private latestMotion:LiveMotion|null=null;
  private latestMotionEpoch='';
  private motionSending=false;
  private lastMotion=0;
  private motionTimer:number|undefined;
  private wakeSocket:WebSocket|null=null;
  private wakeHeartbeat:number|undefined;
  private wakeReady=false;
  private lastWakeAt=0;
  private wakeRetry:number|undefined;
  private wakeRetryDelay=1000;
  private polling=false;
  private pollStarted=0;
  private pollAbort:AbortController|null=null;
  private urgentAbort:AbortController|null=null;
  private urgentTimer:number|undefined;
  private lastUrgent=0;
  private syncOrder=0;
  private lastSyncSuccessOrder=0;
  private lastMotionSync=0;
  private wakePending=false;
  private lastRevision=-1;
  private historyCursor:string|undefined;
  private historyEpoch='';
  private commandQueue:Promise<void>=Promise.resolve();
  private completeQueue:(()=>void)|null=null;
  private outgoing:Command[]=[];
  private commitTimer:number|undefined;
  private draining=false;
  private orderedCommands=false;
  private announced=false;
  private drawPiles=new Map<string,DrawPile>();
  private queueKey='';
  private reportedEmpty='';
  private pendingDrawCount=-1;

  private readonly managed:boolean;
  private lastPresence='';
  private failures=0;
  private appearance:SharedAppearance|null=null;
  private lastCosmetics='';
  private appearanceRevision=0;
  private readonly httpRoot:string;
  private readonly payload:JoinMessage;
  private readonly handlers:RoomCallbacks;
  constructor(address:string,room:string,kind:GameKind,actor:string,seat:number,name:string,token:string,handlers:RoomCallbacks,create=false){
    const url=new URL(address);
    if(url.protocol!=='ws:'&&url.protocol!=='wss:')throw Error('A ws:// or wss:// server URL is required');
    this.managed=isManagedRelay(address);
    this.httpRoot=(url.protocol==='wss:'?'https://':'http://')+url.host+(this.managed?url.pathname.replace(/\/$/,''):'');
    this.payload={type:'join',room,kind,actor,seat,name,token,create};
    this.handlers=handlers;
    // Tab-scoped storage survives an ordinary refresh, but never contains
    // player secrets or another room's actions. Explicit leave discards it.
    this.queueKey='seneternal.pending.v1:'+address+':'+room+':'+actor;
    if(this.managed)try{
      const stored=JSON.parse(sessionStorage.getItem(this.queueKey)||'[]');
      if(Array.isArray(stored))for(const command of stored.slice(0,MAX_PENDING))if(command&&typeof command.id==='string'&&command.actor===actor&&typeof command.type==='string'&&command.payload&&typeof command.payload==='object'&&!this.pending.has(command.id)){this.pending.set(command.id,command);this.outgoing.push(command);}
    }catch{/* Session storage may be unavailable. Live retry still works. */}

    if(this.managed)this.startHttp();else this.startWebSocket(address);
  }
  private announce(joined:RoomMessage,viaHttp=false){
    this.joined=true;this.failures=0;this.orderedCommands=joined.capabilities?.orderedCommands===1;
    if(this.managed&&joined.wakeTopic&&joined.wakeKey)this.startWake(joined.wakeTopic,joined.wakeKey);
    if(!this.announced){this.announced=true;if(this.appearance)this.publishAppearance(this.appearance);this.handlers.onJoined?.(joined.seat??null,joined.room||this.payload.room);}
    this.handlers.onStatus(joined.seat==null?'Watching table · all seats occupied':
      'Online · seat '+(joined.seat+1)+(viaHttp?' · VPN-compatible mode':''));
  }
  private startWake(topic:string,key:string){
    if(this.stopped||this.wakeSocket)return;
    if(this.wakeRetry!==undefined){window.clearTimeout(this.wakeRetry);this.wakeRetry=undefined;}
    const retry=()=>{if(this.stopped||this.wakeRetry!==undefined)return;const delay=this.wakeRetryDelay;this.wakeRetryDelay=Math.min(WAKE_RETRY_MAX,delay*2);this.wakeRetry=window.setTimeout(()=>{this.wakeRetry=undefined;this.startWake(topic,key);},delay);};
    try{
      const socket=new WebSocket('wss://'+new URL(this.httpRoot).host+'/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0');
      this.wakeSocket=socket;
      const channel='realtime:'+topic;let ref=1;
      const send=(message:unknown)=>{if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(message));};
      socket.onopen=()=>{
        if(this.stopped||this.wakeSocket!==socket)return;
        send({topic:channel,event:'phx_join',payload:{config:{broadcast:{ack:false,self:false},presence:{enabled:false},private:false}},ref:'1',join_ref:'1'});
        this.wakeHeartbeat=window.setInterval(()=>send({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++ref)}),25000);
      };
      socket.onmessage=event=>{
        if(this.stopped||this.wakeSocket!==socket)return;
        try{
          const message=JSON.parse(String(event.data));
          if(message.topic!==channel)return;
          if(message.event==='phx_reply'&&message.ref==='1'){if(message.payload?.status==='ok'){this.wakeReady=true;this.wakeRetryDelay=1000;}else socket.close();return;}
          if(message.event==='broadcast'&&message.payload?.event==='wake'){
            if(!this.joined)return;
            this.lastWakeAt=Date.now();
            if(this.polling){this.wakePending=true;this.scheduleUrgentSync();return;}
            if(this.tick!==undefined)window.clearTimeout(this.tick);
            this.tick=window.setTimeout(()=>this.poll(false),0);
          }
        }catch{/* HTTPS remains authoritative. */}
      };
      const reset=()=>{if(this.wakeSocket!==socket)return;const wasReady=this.wakeReady;this.wakeSocket=null;this.wakeReady=false;this.lastWakeAt=0;if(this.wakeHeartbeat!==undefined)window.clearInterval(this.wakeHeartbeat);this.wakeHeartbeat=undefined;if(wasReady&&this.joined&&!this.stopped){if(this.polling){this.wakePending=true;this.scheduleUrgentSync();}else{if(this.tick!==undefined)window.clearTimeout(this.tick);this.tick=window.setTimeout(()=>this.poll(false),0);}}retry();};
      socket.onclose=reset;socket.onerror=()=>{socket.close();reset();};
    }catch{retry();/* VPNs and restricted browsers always retain HTTPS. */}
  }
  private scheduleUrgentSync(){
    if(this.stopped||!this.joined||!this.managed||!this.polling||this.urgentAbort||this.urgentTimer!==undefined)return;
    const run=()=>{
      this.urgentTimer=undefined;
      if(this.stopped||!this.joined||!this.polling||this.urgentAbort)return;
      this.lastUrgent=Date.now();
      const stalledPoll=this.pollAbort;
      const controller=new AbortController();this.urgentAbort=controller;
      const order=++this.syncOrder;
      // This is only a read; leave heartbeat writes to the regular poll.
      // At most one extra read is in flight, even during a fast drag.
      void this.post('sync',{since:this.lastRevision,heartbeat:false},controller)
        .then(msg=>{if(!this.stopped){
          this.lastSyncSuccessOrder=Math.max(this.lastSyncSuccessOrder,order);
          this.receiveResponse(msg,order);
          // The newer authenticated read supersedes this stalled poll. Abort
          // only the exact request it overtook; a later poll must stay alive.
          if(stalledPoll&&this.pollAbort===stalledPoll)stalledPoll.abort();
        }})
        .catch(()=>{/* The normal poll owns connection health and retries. */})
        .finally(()=>{if(this.urgentAbort===controller)this.urgentAbort=null;});
    };
    const delay=WAKE_STALL_MS-(Date.now()-Math.max(this.pollStarted,this.lastUrgent));
    if(delay<=0)run();else this.urgentTimer=window.setTimeout(run,delay);
  }
  private renderPrediction(){
    if(!this.authoritative)return;
    let state=this.authoritative;
    for(const command of this.pending.values()){
      // Turn ownership depends on live presence, which may have changed
      // since this client's last snapshot. Never light a predicted seat.
      // Keep immediate movement/score prediction; wait only for turn state.
      if(command.type==='PLAYER_SCORE'&&['turn','turn-reset','turn-direction'].includes(String(command.payload.action)))continue;
      // Private deck permutation is deliberately hidden by projectForActor.
      // Never invent which card was drawn (or its hand anchor) or the result
      // of a server-randomized shuffle/roll. Wait for authentic card state.
      if(['DRAW','SHUFFLE','ROLL'].includes(command.type)||command.type==='BATCH_CARD_ACTION'&&command.payload.action==='shuffle')continue;
      try{state=applyCommand(state,command);}catch{/* Wait for authoritative rejection. */}
    }
    const signature=JSON.stringify(state);
    if(signature!==this.lastView){this.lastView=signature;this.handlers.onState(state);}
  }
  private rememberPending(){
    const count=[...this.pending.values()].filter(command=>command.type==='DRAW').length;
    if(count!==this.pendingDrawCount){this.pendingDrawCount=count;this.handlers.onPendingDraws?.(count);}
    if(!this.managed)return;
    try{if(this.pending.size)sessionStorage.setItem(this.queueKey,JSON.stringify([...this.pending.values()]));else sessionStorage.removeItem(this.queueKey);}catch{/* storage quota is optional */}
  }
  private accept(ids:string[]){
    let changed=false;for(const id of ids)if(this.pending.delete(id))changed=true;
    if(changed)this.rememberPending();
  }
  private receiveSnapshot(state:GameState,revision?:number,accepted:string[]=[]){
    this.accept(accepted);
    if(state.seq<this.lastSeq||typeof revision==='number'&&revision<this.lastRevision){this.renderPrediction();return;}
    if(typeof revision==='number')this.lastRevision=revision;
    this.lastSeq=state.seq;
    this.authoritative=state;
    this.renderPrediction();
  }
  private receiveResponse(msg:RoomMessage,syncOrder?:number){
    const errors=new Set<string>();
    for(const rejection of msg.rejected??[]){if(this.pending.delete(rejection.id))errors.add(rejection.error);}
    if(errors.size)this.rememberPending();
    if(errors.size&&!this.stopped)this.handlers.onError([...errors].join(' · '));
    if(msg.history&&(msg.revision===undefined||msg.revision>=this.lastRevision)){this.historyCursor=msg.history.cursor;if(msg.history.epoch!==this.historyEpoch){this.historyEpoch=msg.history.epoch;this.latestMotion=null;}this.handlers.onHistory?.(msg.history);}
    if(msg.chat&&msg.participants&&(msg.revision??0)>=this.lastRevision)this.handlers.onSocial?.(msg.chat,msg.participants,msg.owner===true,msg.extras);
    if(msg.motions&&(syncOrder===undefined||syncOrder>=this.lastMotionSync)&&typeof window.dispatchEvent==='function'){if(syncOrder!==undefined)this.lastMotionSync=syncOrder;window.dispatchEvent(new CustomEvent(MOTION_EVENT,{detail:{room:this.payload.room,motions:msg.motions}}));}
    if(msg.state)this.receiveSnapshot(msg.state,msg.revision,msg.accepted);
    else if(msg.accepted?.length||msg.rejected?.length){this.accept(msg.accepted??[]);this.renderPrediction();}
  }
  setPlayerName(name:string){const clean=name.trim().slice(0,32)||'Player';if(this.payload.name===clean)return;this.payload.name=clean;if(this.joined&&this.managed)void this.post('identity',{name:clean}).then(msg=>{if(!this.stopped)this.receiveResponse(msg);}).catch(()=>{});}
  async roomAction(path:'pause'|'reveal'|'voice'|'signal',body:Record<string,unknown>){if(!this.joined||!this.managed)throw Error('Join a Seneternal hosted table first.');const msg=await this.post(path,body);if(!this.stopped)this.receiveResponse(msg);}
  async sendChat(message:string){if(!this.joined||!this.managed)throw Error('Join a Seneternal hosted table to chat.');const text=message.trim().slice(0,500);if(!text)return;const msg=await this.post('chat',{text,id:crypto.randomUUID()});if(!this.stopped)this.receiveResponse(msg);}
  async historyStep(direction:'Undo'|'Redo',expected:string,id:string){
    if(!this.joined||this.stopped)throw Error('Connect to the table first.');
    if(this.mode==='websocket'&&this.ws?.readyState===WebSocket.OPEN){this.ws.send(JSON.stringify({type:'history',direction,expected,id}));return;}
    if(this.mode!=='http')throw Error('Wait for the table connection.');
    await this.commandQueue;
    if(!this.joined||this.stopped)throw Error('Connect to the table first.');
    const msg=await this.post('history',{direction,expected,id});
    if(!this.stopped)this.receiveResponse(msg);
  }
  async managePlayer(target:string,restore=false){if(!this.joined||!this.managed)throw Error('Join a Seneternal hosted table first.');const msg=await this.post('participant',{target,restore});if(!this.stopped)this.receiveResponse(msg);}
  publishMotion(motion:LiveMotion){
    if(!this.managed||!this.joined||this.stopped)return;
    this.latestMotion=motion;this.latestMotionEpoch=this.historyEpoch;
    this.flushMotion();
  }
  private flushMotion(){
    if(this.stopped||this.motionSending||!this.latestMotion)return;
    const delay=70-(Date.now()-this.lastMotion);
    if(delay>0){if(this.motionTimer===undefined)this.motionTimer=window.setTimeout(()=>{this.motionTimer=undefined;this.flushMotion();},delay);return;}
    const motion=this.latestMotion,historyEpoch=this.latestMotionEpoch;this.latestMotion=null;this.motionSending=true;this.lastMotion=Date.now();
    void this.post('motion',{motion,historyEpoch}).catch(()=>{}).finally(()=>{this.motionSending=false;this.flushMotion();});
  }
  private startWebSocket(address:string){
    this.mode='opening';
    this.handlers.onStatus('Connecting securely…');
    try{
      const socket=new WebSocket(address);
      this.ws=socket;
      this.timeout=window.setTimeout(()=>this.startHttp(),5000);
      socket.onopen=()=>{
        if(this.stopped||this.ws!==socket){socket.close();return;}
        socket.send(JSON.stringify(this.payload));
        this.handlers.onStatus('Joining saved table…');
      };
      socket.onmessage=event=>{
        if(this.stopped||this.ws!==socket)return;
        try{
          const msg=JSON.parse(String(event.data)) as RoomMessage;
          if(msg.type==='joined'){
            this.mode='websocket';this.clearTimer();this.announce(msg);return;
          }
          if(msg.type==='snapshot'&&msg.state){this.receiveResponse(msg);return;}
          if(msg.type==='event'&&msg.event){this.lastSeq=msg.event.seq;this.handlers.onEvent(msg.event);return;}
          if(msg.type==='presence'&&msg.players){
            this.lastPresence=JSON.stringify(msg.players);this.handlers.onPlayers(msg.players);return;
          }
          if(msg.type==='error'){
            this.handlers.onError(msg.message||'Room request was rejected');
            if(!this.joined){this.stopped=true;this.clearTimer();socket.close();}
          }
        }catch(error){this.handlers.onError(String(error));}
      };
      socket.onerror=()=>{if(!this.stopped&&this.mode!=='http')this.handlers.onStatus('Trying compatible connection…');};
      socket.onclose=()=>{if(!this.stopped&&this.mode!=='http')this.startHttp();};
    }catch{this.startHttp();}
  }
  private clearTimer(){
    if(this.timeout!==undefined){window.clearTimeout(this.timeout);this.timeout=undefined;}
  }
  private async post(path:string,body:Record<string,unknown>,controller=new AbortController()):Promise<RoomMessage>{
    const timer=window.setTimeout(()=>controller.abort(),path==='join'?20000:15000);
    try{
      const response=await fetch(this.httpRoot+(this.managed?'/':'/api/room/')+path,{
        method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...this.payload,...(this.managed?{historyCursor:this.historyCursor,historyEpoch:this.historyEpoch}:{}),...body,pending:path==='motion'?[]:[...this.pending.keys()].slice(0,128)}),
        signal:controller.signal
      });
      const result=await response.json() as RoomMessage;
      if(!response.ok){const error=new Error(result.error||'Relay responded with '+response.status);Object.assign(error,{status:response.status});throw error;}
      return result;
    }catch(error){if(controller.signal.aborted)throw new Error('Connection interrupted. Retrying may be needed.');throw error;}finally{window.clearTimeout(timer);}
  }
  private startHttp(){
    if(this.stopped||this.mode==='http')return;
    this.mode='http';this.clearTimer();
    this.ws?.close();this.ws=null;this.joined=false;
    this.handlers.onStatus('Connecting through secure HTTPS…');
    void this.poll(true);
  }
  private async poll(join:boolean){
    if(this.stopped||this.mode!=='http'||this.polling)return;
    this.polling=true;this.pollStarted=Date.now();
    const controller=new AbortController();this.pollAbort=controller;
    const order=++this.syncOrder;
    try{
      const heartbeat=Date.now()-this.lastHeartbeat>4000;
      if(heartbeat)this.lastHeartbeat=Date.now();
      const msg=await this.post(join?'join':'sync',join?{}:{since:this.lastRevision,heartbeat},controller);
      if(this.stopped||this.mode!=='http'){this.polling=false;return;}
      if(join){this.announce(msg,true);this.lastSeq=-1;}
      this.lastSyncSuccessOrder=Math.max(this.lastSyncSuccessOrder,order);
      // A successful subscription alone does not prove actual wake delivery.
      if(!join&&typeof msg.revision==='number'&&msg.revision>this.lastRevision&&Date.now()-this.lastWakeAt>500)this.lastWakeAt=0;
      this.receiveResponse(msg,order);
      if(join){this.rememberPending();this.scheduleCommit(0);}
      this.failures=0;
    }catch(error){
      if(this.stopped){this.polling=false;return;}
      const message=error instanceof Error?error.message:String(error);
      if((error as {status?:number})?.status===400&&!this.joined){this.handlers.onStatus('Unable to join this table');this.handlers.onError(message);this.stopped=true;this.polling=false;return;}
      // A later wake read already proved this same session is healthy.
      if(this.lastSyncSuccessOrder<=order){
      this.failures++;
      this.handlers.onStatus(this.failures===1?'Reconnecting over HTTPS…':'Cannot reach multiplayer server · retrying…');
      // AbortError is a normal timeout or superseded read; never surface
      // browser-specific "Signal aborted" messages. Persistent retries are
      // visible in the connection status, not repeated error toast spam.
      this.joined=false;
      if(this.failures>=5&&this.failures%5===0)this.handlers.onError('The multiplayer connection is taking longer than expected. Reconnecting automatically.');
      }
    }
    this.polling=false;this.pollAbort=null;
    if(this.urgentTimer!==undefined){window.clearTimeout(this.urgentTimer);this.urgentTimer=undefined;}
    const immediate=this.wakePending;this.wakePending=false;
    const busy=this.pending.size>0||!!this.latestMotion||this.motionSending;
    const hidden=typeof document!=='undefined'&&document.visibilityState==='hidden';
    const alone=this.authoritative&&this.authoritative.players.filter(p=>p.online).length<=1;
    const provenWake=this.wakeReady&&this.lastWakeAt>0&&Date.now()-this.lastWakeAt<10000;
    const delay=this.failures?Math.min(12000,1200*Math.pow(1.6,Math.min(5,this.failures))):immediate?0:busy?LOOP:hidden?1500:alone?IDLE_LOOP:provenWake?WAKE_LOOP:LOOP;
    this.tick=window.setTimeout(()=>this.poll(!this.joined),delay);
  }
  publishAppearance(appearance:SharedAppearance){
    this.appearance=appearance;
    if(!this.joined)return;
    const revision=++this.appearanceRevision;
    void compactAppearance(appearance).then(compact=>{
      if(this.stopped||!this.joined||revision!==this.appearanceRevision)return;
      if(this.mode==='websocket'&&this.ws?.readyState===WebSocket.OPEN){
        this.ws.send(JSON.stringify({type:'appearance',appearance:compact}));
      }else if(this.mode==='http'){
        void this.post('appearance',{appearance:compact}).then(msg=>{
          if(!this.stopped)this.receiveResponse(msg);
        }).catch(error=>this.handlers.onError('Could not sync appearance: '+String(error)));
      }
    }).catch(error=>this.handlers.onError('Unable to prepare shared artwork: '+String(error)));
  }
  requestSnapshot(){
    if(this.mode==='websocket'&&this.ws?.readyState===WebSocket.OPEN)
      this.ws.send(JSON.stringify({type:'resync'}));
    else if(this.mode==='http'&&this.joined){const order=++this.syncOrder;
      void this.post('sync',{}).then(msg=>{if(!this.stopped)this.receiveResponse(msg,order);}).catch(()=>{});}
  }
  private scheduleCommit(delay=COMMAND_BATCH_MS){
    if(this.stopped||this.commitTimer!==undefined||this.draining||!this.outgoing.length)return;
    if(!this.completeQueue)this.commandQueue=new Promise<void>(resolve=>{this.completeQueue=resolve;});
    this.commitTimer=window.setTimeout(()=>{this.commitTimer=undefined;void this.flushCommands();},delay);
  }
  private async flushCommands(){
    if(this.stopped||this.draining)return;
    this.draining=true;
    let retryDelay=0;
    try{
      while(!this.stopped&&this.outgoing.length){
        // An authenticated sync may already acknowledge a request whose
        // HTTP response timed out. Never send a fresh ID or repeat its draw.
        while(this.outgoing.length&&!this.pending.has(this.outgoing[0].id))this.outgoing.shift();
        if(!this.outgoing.length)break;
        if(!this.joined){retryDelay=350;break;}
        const chunk:Command[]=[];
        for(const command of this.outgoing){
          if(!this.pending.has(command.id))continue;
          if(chunk.length>=(this.orderedCommands?16:1))break;
          if(chunk.length&&new TextEncoder().encode(JSON.stringify([...chunk,command])).length>850000)break;
          chunk.push(command);
        }
        if(!chunk.length)break;
        let completed=false;
        for(let attempt=0;attempt<3&&!this.stopped;attempt++){
          if(chunk.every(command=>!this.pending.has(command.id))){completed=true;break;}
          try{
            const useBatch=this.orderedCommands&&chunk.length>1;
            const msg=await this.post(useBatch?'commands':'command',useBatch?{commands:chunk}:{command:chunk[0]});
            if(!this.stopped){
              // Old custom HTTP relays do not return accepted IDs, but a
              // successful single-command response still proves commit.
              if(!this.managed&&!msg.accepted)msg.accepted=chunk.map(c=>c.id);
              this.receiveResponse(msg);
            }
            completed=true;break;
          }catch(error){
            const status=(error as {status?:number})?.status;
            if(status!==undefined&&status<500&&status!==429){
              // Capability can change across a rolling deploy. Fall back
              // with the SAME IDs, never submit a different draw.
              if(this.orderedCommands&&chunk.length>1&&status===404){this.orderedCommands=false;break;}
              if(chunk.length===1){
                const command=chunk[0];this.pending.delete(command.id);this.rememberPending();this.renderPrediction();
                const message=error instanceof Error?error.message:String(error);
                if(message==='Deck is empty'||message==='Reserve is empty'||message==='No cards in that deck')this.handlers.onError(message==='Reserve is empty'?message:'Deck is empty');
                else this.handlers.onError('Action rejected: '+message);
                completed=true;this.requestSnapshot();break;
              }
              // A malformed whole batch cannot contain partial commits.
              // Replay single actions to report each rejection accurately.
              this.orderedCommands=false;break;
            }
            if(attempt<2)await new Promise<void>(resolve=>window.setTimeout(resolve,150*(attempt+1)));
          }
        }
        if(this.stopped)break;
        if(!completed){if(!this.orderedCommands&&chunk.length>1)continue;retryDelay=500;break;}
        const done=new Set(chunk.map(c=>c.id));
        // A batch response must explicitly resolve every action; if the
        // server did not, retain the unresolved IDs for safe retry.
        this.outgoing=this.outgoing.filter(c=>!done.has(c.id)||this.pending.has(c.id));
        if(chunk.some(c=>this.pending.has(c.id))){retryDelay=350;break;}
      }
    }finally{
      this.draining=false;
      if(this.stopped||!this.outgoing.length){this.completeQueue?.();this.completeQueue=null;}
      else this.scheduleCommit(retryDelay);
    }
  }
  send(command:Command){
    if(this.stopped||!this.joined&&!this.authoritative)throw new Error('Still connecting. Please retry your move.');
    if(command.type==='DRAW'&&this.authoritative){
        const anchor=typeof command.payload.anchorId==='string'?command.payload.anchorId:undefined;
        if(anchor){
          const current=this.authoritative.objects.find(o=>o.id===anchor);
          const usable=current?.zone===(command.payload.source==='RESERVE'?'TABLE':'DECK');
          const fresh=usable?drawPileFor(this.authoritative,anchor):undefined;
          const spot=fresh&&drawCandidates(this.authoritative,{...command,payload:{...command.payload,pile:fresh}}).length?fresh:this.drawPiles.get(anchor)??fresh;
          if(spot){this.drawPiles.set(anchor,spot);command={...command,payload:{...command.payload,pile:spot}};}
          if(this.drawPiles.size>MAX_PENDING*4)this.drawPiles.delete(this.drawPiles.keys().next().value!);
        }
    }
    if(this.mode==='websocket'&&this.ws?.readyState===WebSocket.OPEN){
      this.ws.send(JSON.stringify({type:'command',command}));return;
    }
    if(this.mode==='http'){
      if(this.pending.size>=MAX_PENDING)throw Error('Waiting for queued table actions to sync.');
      if(command.type==='DRAW'&&this.authoritative){
        const candidates=drawCandidates(this.authoritative,command),key=JSON.stringify([command.payload.matSeat,command.payload.source??'DECK',command.payload.pile??command.payload.anchorId??null,command.payload.prefix??null]);
        const draws=[...this.pending.values()].filter(c=>c.type==='DRAW'&&JSON.stringify([c.payload.matSeat,c.payload.source??'DECK',c.payload.pile??c.payload.anchorId??null,c.payload.prefix??null])===key).length;
        const possiblePendingRefill=[...this.pending.values()].some(c=>['ADD','ADD_MANY','SET_ZONE','MOVE','MOVE_STACK','BATCH_CARD_ACTION'].includes(c.type));
        if(candidates.length<=draws&&!possiblePendingRefill){
          if(this.reportedEmpty!==key){this.reportedEmpty=key;this.handlers.onError(command.payload.source==='RESERVE'?'Reserve is empty':'Deck is empty');}
          return;
        }
        this.reportedEmpty='';
      }
      if(command.type==='SET_HAND_LAYOUT'&&Array.isArray(command.payload.items)){
        // Ignore stale local anchors for cards not in this authoritative
        // ownership scope or a preceding known local import.
        const own=new Set(this.authoritative?.objects.filter(o=>o.kind==='card'&&o.owner===this.payload.actor).map(o=>o.id));
        for(const queued of this.pending.values()){
          if(queued.type==='ADD_MANY'&&Array.isArray(queued.payload.objects))for(const o of queued.payload.objects)if(o&&typeof o.id==='string'&&o.kind==='card')own.add(o.id);
          if(queued.type==='ADD'&&queued.payload.object&&typeof queued.payload.object==='object'){const o=queued.payload.object as {id?:string;kind?:string};if(o.kind==='card'&&typeof o.id==='string')own.add(o.id);}
        }
        const items=command.payload.items.filter(item=>item&&typeof item.id==='string'&&own.has(item.id));
        if(!items.length)return;
        command={...command,payload:{...command.payload,items}};
        // Combine only unsent, adjacent layout messages. No gameplay action
        // is reordered, and every actual committed command keeps its ID.
        const previous=this.outgoing.at(-1);
        if(previous?.type==='SET_HAND_LAYOUT'&&!this.draining&&Array.isArray(previous.payload.items)){
          const map=new Map<string,unknown>();
          for(const item of [...previous.payload.items,...(command.payload.items as {id:string;anchor:number}[])])if(item&&typeof item.id==='string')map.set(item.id,item);
          if(map.size<=100){this.outgoing.pop();this.pending.delete(previous.id);command={...command,payload:{...command.payload,items:[...map.values()]}};}
        }
      }
      this.pending.set(command.id,command);this.outgoing.push(command);this.rememberPending();if(!['DRAW','SHUFFLE','ROLL'].includes(command.type))this.renderPrediction();
      this.scheduleCommit(this.orderedCommands?COMMAND_BATCH_MS:0);return;
    }
    throw new Error('Room is reconnecting. Please retry your move.');
  }
  close(preservePending=false){
    if(this.stopped)return;
    const wasHttp=this.mode==='http'&&this.joined;
    this.stopped=true;this.clearTimer();this.pollAbort?.abort();this.urgentAbort?.abort();this.pollAbort=null;this.urgentAbort=null;
    if(this.urgentTimer!==undefined)window.clearTimeout(this.urgentTimer);if(this.wakeRetry!==undefined)window.clearTimeout(this.wakeRetry);
    if(!preservePending){this.pending.clear();this.rememberPending();}this.outgoing=[];if(this.commitTimer!==undefined)window.clearTimeout(this.commitTimer);this.completeQueue?.();this.completeQueue=null;this.latestMotion=null;if(this.motionTimer!==undefined)window.clearTimeout(this.motionTimer);
    if(this.tick!==undefined)window.clearTimeout(this.tick);
    this.ws?.close();this.ws=null;this.wakeSocket?.close();this.wakeSocket=null;if(this.wakeHeartbeat!==undefined)window.clearInterval(this.wakeHeartbeat);
    if(wasHttp&&!preservePending)void this.post('leave',{}).catch(()=>{});
  }
}
