import {useEffect,useRef,useState} from 'react';
import {Headphones,PhoneOff,Mic,MicOff,Volume2,VolumeX} from 'lucide-react';
import type {RoomExtras} from '../lib/roomSocial';
type Send=(path:'voice'|'signal',body:Record<string,unknown>)=>Promise<void>;
type Peer={pc:RTCPeerConnection;audio:HTMLAudioElement;offered:boolean;chain:Promise<void>};
async function completeIce(pc:RTCPeerConnection){
 if(pc.iceGatheringState==='complete')return;
 await new Promise<void>(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve();};const change=()=>{if(pc.iceGatheringState==='complete')done();};const timer=window.setTimeout(done,3500);pc.addEventListener('icegatheringstatechange',change);});
}
export default function RoomVoice({actor,connected,extras,send,muted,players=[]}:{actor:string;connected:boolean;extras:RoomExtras;send:Send;muted:boolean;compact?:boolean;players?:readonly {id:string;name:string}[]}){
 const [enabled,setEnabled]=useState(false),[micMuted,setMicMuted]=useState(false),[status,setStatus]=useState(''),[count,setCount]=useState(0);
 const [joining,setJoining]=useState(false),[monitoring,setMonitoring]=useState(false);
 const monitor=useRef<{audio:HTMLAudioElement;stream:MediaStream}|null>(null);
 const joiningRef=useRef(false);
 const stopMonitor=()=>{const current=monitor.current;monitor.current=null;if(current){current.audio.pause();current.audio.srcObject=null;current.stream.getTracks().forEach(t=>t.stop());}};
 const stream=useRef<MediaStream|null>(null),peers=useRef(new Map<string,Peer>()),seen=useRef(new Set<string>()),active=useRef(false),generation=useRef(0);
 const latest=useRef({send,muted});latest.current={send,muted};
 const mutedPeers=useRef(new Set<string>());
 const [localMutes,setLocalMutes]=useState<ReadonlySet<string>>(()=>new Set());
 const togglePeerMute=(id:string)=>{
  const next=new Set(mutedPeers.current);if(next.has(id))next.delete(id);else next.add(id);
  mutedPeers.current=next;setLocalMutes(next);
  const peer=peers.current.get(id);if(peer)peer.audio.muted=latest.current.muted||next.has(id);
  if(peer&&!next.has(id))void peer.audio.play().catch(()=>{});
 };
 const voiceIds=[...new Set(extras.voicePeers)].filter(id=>id!==actor);

 const recount=()=>setCount([...peers.current.values()].filter(q=>q.pc.connectionState==='connected').length);
 const dispose=(id:string)=>{const p=peers.current.get(id);if(p){peers.current.delete(id);p.pc.onconnectionstatechange=null;p.pc.close();p.audio.pause();p.audio.srcObject=null;recount();}};
 const stop=()=>{generation.current++;active.current=false;joiningRef.current=false;setJoining(false);stopMonitor();setMonitoring(false);for(const id of peers.current.keys())dispose(id);stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;seen.current.clear();setEnabled(false);setCount(0);};
 useEffect(()=>{if(!connected)stop();},[connected]);
 useEffect(()=>()=>{generation.current++;active.current=false;joiningRef.current=false;stopMonitor();for(const id of peers.current.keys())dispose(id);stream.current?.getTracks().forEach(t=>t.stop());},[]);
 useEffect(()=>{for(const [id,p] of peers.current)p.audio.muted=muted||mutedPeers.current.has(id);},[muted]);
 useEffect(()=>{for(const t of stream.current?.getAudioTracks()??[])t.enabled=!micMuted;},[micMuted]);
 useEffect(()=>{if(!enabled)return;const timer=window.setInterval(()=>void latest.current.send('voice',{enabled:true}).catch(e=>setStatus(String(e))),10000);return()=>clearInterval(timer);},[enabled]);
 const leave=async()=>{stop();await latest.current.send('voice',{enabled:false}).catch(()=>{});setStatus('');};
 const toggleMic=async()=>{
  if(joiningRef.current||!connected)return;
  // One microphone button joins when disconnected and toggles transmission
  // once joined. Retry browser playback from this trusted user gesture.
  for(const p of peers.current.values())void p.audio.play().catch(()=>{});
  if(active.current){setMicMuted(v=>!v);return;}
  joiningRef.current=true;setJoining(true);const token=++generation.current;try{
  const local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  if(token!==generation.current){local.getTracks().forEach(t=>t.stop());return;}
  stream.current=local;active.current=true;setMicMuted(false);await latest.current.send('voice',{enabled:true});if(token!==generation.current)return;setEnabled(true);setStatus('Voice joined');
 }catch(e){if(token===generation.current){stop();setStatus(e instanceof Error?e.message:String(e));}}finally{if(token===generation.current){joiningRef.current=false;setJoining(false);}}};
 const toggleMonitor=async()=>{
  if(monitor.current){stopMonitor();setMonitoring(false);return;}
  if(!active.current||!stream.current)return;
  // Clone the captured audio for local-only monitoring, independent of
  // the outgoing microphone mute. Never add these tracks to any peer.
  const tracks=stream.current.getAudioTracks().filter(t=>t.readyState==='live').map(t=>{const clone=t.clone();clone.enabled=true;return clone;});
  if(!tracks.length)return;
  const local=new MediaStream(tracks),audio=new Audio();
  audio.srcObject=local;audio.volume=.65;
  const session={audio,stream:local};monitor.current=session;setMonitoring(true);
  try{await audio.play();}catch(e){if(monitor.current===session){stopMonitor();setMonitoring(false);setStatus(e instanceof Error?e.message:String(e));}}
 };
 useEffect(()=>{
  if(!enabled||!active.current||!stream.current)return;
  const ids=extras.voicePeers.filter(id=>id!==actor);
  for(const id of peers.current.keys())if(!ids.includes(id))dispose(id);
  const get=(id:string)=>{
   let p=peers.current.get(id);if(p)return p;
   const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
   const audio=new Audio();audio.autoplay=true;audio.muted=latest.current.muted||mutedPeers.current.has(id);
   p={pc,audio,offered:false,chain:Promise.resolve()};peers.current.set(id,p);
   for(const t of stream.current!.getAudioTracks())pc.addTrack(t,stream.current!);
   pc.ontrack=e=>{audio.muted=latest.current.muted||mutedPeers.current.has(id);audio.srcObject=e.streams[0]??new MediaStream([e.track]);void audio.play().catch(()=>setStatus('Click the microphone button or a player speaker to resume audio'));};
   pc.onconnectionstatechange=()=>{recount();if(pc.connectionState==='failed')setStatus('A voice peer could not connect (network/NAT restrictions).');};
   return p;
  };
  const transmit=async(id:string,p:Peer)=>{await completeIce(p.pc);if(active.current&&peers.current.get(id)===p&&p.pc.localDescription)await latest.current.send('signal',{target:id,description:p.pc.localDescription.toJSON()});};
  for(const id of ids){const p=get(id);if(actor.localeCompare(id)<0&&!p.offered){p.offered=true;p.chain=p.chain.then(async()=>{if(!active.current)return;await p.pc.setLocalDescription(await p.pc.createOffer());await transmit(id,p);}).catch(e=>setStatus(String(e)));}}
  for(const s of extras.signals){if(seen.current.has(s.id)||!ids.includes(s.from))continue;seen.current.add(s.id);const p=get(s.from);p.chain=p.chain.then(async()=>{if(!active.current||peers.current.get(s.from)!==p)return;if(s.description.type==='offer'&&p.pc.signalingState==='stable'){await p.pc.setRemoteDescription(s.description);await p.pc.setLocalDescription(await p.pc.createAnswer());await transmit(s.from,p);}else if(s.description.type==='answer'&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(s.description);}).catch(e=>setStatus(String(e)));}
 },[actor,enabled,extras]);
 return <div className="seneternal-voice-panel">
  <div className="seneternal-voice-heading"><span className="seneternal-dock-section-title">Voice Chat</span><small className="seneternal-voice-count" aria-live="polite">{enabled?count+1:0} Connected</small></div>
  <div className="seneternal-voice-controls">
    <button type="button" className={'seneternal-mic-toggle'+(enabled&&!micMuted?' mic-on':' mic-off')} disabled={!connected||joining} title={!enabled?'Enable Voice':micMuted?'Unmute Microphone':'Mute Microphone'} aria-label={!enabled?'Enable Voice':micMuted?'Unmute Microphone':'Mute Microphone'} aria-pressed={enabled&&!micMuted} onClick={()=>void toggleMic()}>{enabled&&!micMuted?<Mic size={16}/>:<MicOff size={16}/>}</button>
    {enabled&&<button type="button" className="seneternal-voice-leave" title="Disconnect Voice" aria-label="Disconnect Voice" onClick={()=>void leave()}><PhoneOff size={15}/></button>}
    <button type="button" className="seneternal-self-monitor" title="Hear My Own Voice (headphones recommended)" aria-label="Hear My Own Voice" role="switch" aria-checked={monitoring} disabled={!enabled} onClick={()=>void toggleMonitor()}><Headphones size={15}/><span className="seneternal-monitor-switch" aria-hidden="true"/></button>
  </div>
  {voiceIds.length>0&&<div className="seneternal-voice-roster" aria-label="Voice chat players">{voiceIds.map(id=>{
    const name=players.find(p=>p.id===id)?.name||'Player '+id.slice(0,6);
    const isMuted=localMutes.has(id);
    return <div key={id} className="seneternal-voice-player"><span>{name}</span><button type="button" aria-label={(isMuted?'Unmute ':'Mute ')+name} title={(isMuted?'Unmute ':'Mute ')+name} aria-pressed={isMuted} onClick={()=>togglePeerMute(id)}>{isMuted?<VolumeX size={15}/>:<Volume2 size={15}/>}</button></div>;
  })}</div>}
  {status&&status!=='Voice joined'&&<small className="seneternal-voice-status" role="status">{status}</small>}
 </div>;
}
