import {applyCommand,type Command,type EventRecord,type GameKind,type GameState,type Player,type SharedAppearance,type RoomHistorySummary} from '@seneternal/core';
import {MOTION_EVENT,type LiveMotion,type RemoteMotion} from './liveMotion.ts';
import type {RoomChatMessage,RoomParticipant,RoomExtras} from './roomSocial.ts';

export interface RoomCallbacks {
  onState:(state:GameState)=>void;
  onEvent:(event:EventRecord)=>void;
  onPlayers:(players:Player[])=>void;
  onHistory?:(history:RoomHistorySummary)=>void;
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
  state?:GameState;history?:RoomHistorySummary;event?:EventRecord;players?:Player[];revision?:number;accepted?:string[];motions?:RemoteMotion[];wakeTopic?:string;wakeKey?:string;chat?:RoomChatMessage[];participants?:RoomParticipant[];owner?:boolean;extras?:RoomExtras;
};
const LOOP=125;
const IDLE_LOOP=750;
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
    if(this.managed)this.startHttp();else this.startWebSocket(address);
  }
  private announce(joined:RoomMessage,viaHttp=false){
    this.joined=true;this.failures=0;
    if(this.managed&&joined.wakeTopic&&joined.wakeKey)this.startWake(joined.wakeTopic,joined.wakeKey);
    if(this.appearance)this.publishAppearance(this.appearance);
    this.handlers.onJoined?.(joined.seat??null,joined.room||this.payload.room);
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
            if(this.polling){this.wakePending=true;this.scheduleUrgentSync();return;}
            if(this.tick!==undefined)window.clearTimeout(this.tick);
            this.tick=window.setTimeout(()=>this.poll(false),0);
          }
        }catch{/* HTTPS remains authoritative. */}
      };
      const reset=()=>{if(this.wakeSocket!==socket)return;const wasReady=this.wakeReady;this.wakeSocket=null;this.wakeReady=false;if(this.wakeHeartbeat!==undefined)window.clearInterval(this.wakeHeartbeat);this.wakeHeartbeat=undefined;if(wasReady&&this.joined&&!this.stopped){if(this.polling){this.wakePending=true;this.scheduleUrgentSync();}else{if(this.tick!==undefined)window.clearTimeout(this.tick);this.tick=window.setTimeout(()=>this.poll(false),0);}}retry();};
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
      try{state=applyCommand(state,command);}catch{/* Wait for authoritative rejection. */}
    }
    const signature=JSON.stringify(state);
    if(signature!==this.lastView){this.lastView=signature;this.handlers.onState(state);}
  }
  private receiveSnapshot(state:GameState,revision?:number,accepted:string[]=[]){
    for(const id of accepted)this.pending.delete(id);
    if(state.seq<this.lastSeq||typeof revision==='number'&&revision<this.lastRevision){this.renderPrediction();return;}
    if(typeof revision==='number')this.lastRevision=revision;
    this.lastSeq=state.seq;
    this.authoritative=state;
    this.renderPrediction();
  }
  private receiveResponse(msg:RoomMessage,syncOrder?:number){
    if(msg.history&&(msg.revision===undefined||msg.revision>=this.lastRevision)){this.historyCursor=msg.history.cursor;if(msg.history.epoch!==this.historyEpoch){this.historyEpoch=msg.history.epoch;this.latestMotion=null;}this.handlers.onHistory?.(msg.history);}
    if(msg.chat&&msg.participants&&(msg.revision??0)>=this.lastRevision)this.handlers.onSocial?.(msg.chat,msg.participants,msg.owner===true,msg.extras);
    if(msg.motions&&(syncOrder===undefined||syncOrder>=this.lastMotionSync)&&typeof window.dispatchEvent==='function'){if(syncOrder!==undefined)this.lastMotionSync=syncOrder;window.dispatchEvent(new CustomEvent(MOTION_EVENT,{detail:{room:this.payload.room,motions:msg.motions}}));}
    if(msg.state)this.receiveSnapshot(msg.state,msg.revision,msg.accepted);
    else if(msg.accepted?.length){for(const id of msg.accepted)this.pending.delete(id);this.renderPrediction();}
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
    const timer=window.setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch(this.httpRoot+(this.managed?'/':'/api/room/')+path,{
        method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...this.payload,...(this.managed?{historyCursor:this.historyCursor,historyEpoch:this.historyEpoch}:{}),...body,pending:[...this.pending.keys()].slice(0,128)}),
        signal:controller.signal
      });
      const result=await response.json() as RoomMessage;
      if(!response.ok){const error=new Error(result.error||'Relay responded with '+response.status);Object.assign(error,{status:response.status});throw error;}
      return result;
    }finally{window.clearTimeout(timer);}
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
      this.receiveResponse(msg,order);
      this.failures=0;
    }catch(error){
      if(this.stopped){this.polling=false;return;}
      const message=error instanceof Error?error.message:String(error);
      if((error as {status?:number})?.status===400&&!this.joined){this.handlers.onStatus('Unable to join this table');this.handlers.onError(message);this.stopped=true;this.polling=false;return;}
      // A later wake read already proved this same session is healthy.
      if(this.lastSyncSuccessOrder<=order){
      this.failures++;
      this.handlers.onStatus(this.failures===1?'Reconnecting over HTTPS…':'Cannot reach multiplayer server · retrying…');
      if(this.failures===1||this.failures%5===0)this.handlers.onError(
        message.includes('Failed to fetch')?'The multiplayer service is unreachable. Retrying automatically.':message);
      this.joined=false;
      }
    }
    this.polling=false;this.pollAbort=null;
    if(this.urgentTimer!==undefined){window.clearTimeout(this.urgentTimer);this.urgentTimer=undefined;}
    const immediate=this.wakePending;this.wakePending=false;
    const delay=this.failures?Math.min(12000,1200*Math.pow(1.6,Math.min(5,this.failures))):immediate?0:(this.authoritative&&this.authoritative.players.filter(p=>p.online).length<=1?IDLE_LOOP:this.wakeReady?250:LOOP);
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
  send(command:Command){
    if(!this.joined)throw new Error('Still connecting. Please retry your move.');
    if(this.mode==='websocket'&&this.ws?.readyState===WebSocket.OPEN){
      this.ws.send(JSON.stringify({type:'command',command}));return;
    }
    if(this.mode==='http'){
      // Predict every accepted action immediately, not only movement.
      if(this.managed){this.pending.set(command.id,command);this.renderPrediction();}
      // Serialize moves; a lost response may be retried with the SAME command ID.
      this.commandQueue=this.commandQueue.then(async()=>{
        if(this.stopped)return;
        for(let attempt=0;attempt<3;attempt++){
          if(this.stopped)return;
          try{const msg=await this.post('command',{command});if(!this.stopped)this.receiveResponse(msg);return;}
          catch(error){const status=(error as {status?:number})?.status;
            if(attempt===2||status!==undefined&&status<500){if(!this.stopped){this.pending.delete(command.id);this.renderPrediction();this.handlers.onError('Move was not confirmed: '+String(error));this.requestSnapshot();}return;}
            await new Promise(resolve=>window.setTimeout(resolve,250*(attempt+1)));
          }
        }
      });
      return;
    }
    throw new Error('Room is reconnecting. Please retry your move.');
  }
  close(){
    if(this.stopped)return;
    const wasHttp=this.mode==='http'&&this.joined;
    this.stopped=true;this.clearTimer();this.pollAbort?.abort();this.urgentAbort?.abort();this.pollAbort=null;this.urgentAbort=null;
    if(this.urgentTimer!==undefined)window.clearTimeout(this.urgentTimer);if(this.wakeRetry!==undefined)window.clearTimeout(this.wakeRetry);
    this.pending.clear();this.latestMotion=null;if(this.motionTimer!==undefined)window.clearTimeout(this.motionTimer);
    if(this.tick!==undefined)window.clearTimeout(this.tick);
    this.ws?.close();this.ws=null;this.wakeSocket?.close();this.wakeSocket=null;if(this.wakeHeartbeat!==undefined)window.clearInterval(this.wakeHeartbeat);
    if(wasHttp)void this.post('leave',{}).catch(()=>{});
  }
}
