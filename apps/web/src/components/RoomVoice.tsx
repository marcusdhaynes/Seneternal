import {useEffect,useRef,useState} from 'react';
import {Headphones,PhoneOff,Mic,MicOff,Volume2} from 'lucide-react';
import type {RoomExtras} from '../lib/roomSocial';
type Send=(path:'voice'|'signal',body:Record<string,unknown>)=>Promise<void>;
type Peer={pc:RTCPeerConnection;audio:HTMLAudioElement;offered:boolean;chain:Promise<void>};
async function completeIce(pc:RTCPeerConnection){
 if(pc.iceGatheringState==='complete')return;
 await new Promise<void>(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve();};const change=()=>{if(pc.iceGatheringState==='complete')done();};const timer=window.setTimeout(done,3500);pc.addEventListener('icegatheringstatechange',change);});
}
export default function RoomVoice({actor,connected,extras,send,muted,compact=false}:{actor:string;connected:boolean;extras:RoomExtras;send:Send;muted:boolean;compact?:boolean}){
 const [enabled,setEnabled]=useState(false),[micMuted,setMicMuted]=useState(false),[status,setStatus]=useState(''),[count,setCount]=useState(0);
 const stream=useRef<MediaStream|null>(null),peers=useRef(new Map<string,Peer>()),seen=useRef(new Set<string>()),active=useRef(false),generation=useRef(0);
 const latest=useRef({send,muted});latest.current={send,muted};
 const dispose=(id:string)=>{const p=peers.current.get(id);if(p){p.pc.close();p.audio.srcObject=null;peers.current.delete(id);}};
 const stop=()=>{generation.current++;active.current=false;for(const id of peers.current.keys())dispose(id);stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;seen.current.clear();setEnabled(false);setCount(0);};
 useEffect(()=>{if(!connected)stop();},[connected]);
 useEffect(()=>()=>{generation.current++;active.current=false;for(const id of peers.current.keys())dispose(id);stream.current?.getTracks().forEach(t=>t.stop());},[]);
 useEffect(()=>{for(const p of peers.current.values())p.audio.muted=muted;},[muted]);
 useEffect(()=>{for(const t of stream.current?.getAudioTracks()??[])t.enabled=!micMuted;},[micMuted]);
 useEffect(()=>{if(!enabled)return;const timer=window.setInterval(()=>void latest.current.send('voice',{enabled:true}).catch(e=>setStatus(String(e))),10000);return()=>clearInterval(timer);},[enabled]);
 const toggle=async()=>{if(active.current){stop();await latest.current.send('voice',{enabled:false}).catch(()=>{});setStatus('');return;}const token=++generation.current;try{
  const local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  if(token!==generation.current){local.getTracks().forEach(t=>t.stop());return;}
  stream.current=local;active.current=true;setMicMuted(false);await latest.current.send('voice',{enabled:true});if(token!==generation.current)return;setEnabled(true);setStatus('Voice joined');
 }catch(e){if(token===generation.current){stop();setStatus(e instanceof Error?e.message:String(e));}}};
 useEffect(()=>{
  if(!enabled||!active.current||!stream.current)return;
  const ids=extras.voicePeers.filter(id=>id!==actor);
  for(const id of peers.current.keys())if(!ids.includes(id))dispose(id);
  const get=(id:string)=>{
   let p=peers.current.get(id);if(p)return p;
   const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
   const audio=new Audio();audio.autoplay=true;audio.muted=latest.current.muted;
   p={pc,audio,offered:false,chain:Promise.resolve()};peers.current.set(id,p);
   for(const t of stream.current!.getAudioTracks())pc.addTrack(t,stream.current!);
   pc.ontrack=e=>{audio.srcObject=e.streams[0]??new MediaStream([e.track]);void audio.play().catch(()=>setStatus('Click Enable Audio to hear players'));};
   pc.onconnectionstatechange=()=>{setCount([...peers.current.values()].filter(q=>q.pc.connectionState==='connected').length);if(pc.connectionState==='failed')setStatus('A voice peer could not connect (network/NAT restrictions).');};
   return p;
  };
  const transmit=async(id:string,p:Peer)=>{await completeIce(p.pc);if(active.current&&peers.current.get(id)===p&&p.pc.localDescription)await latest.current.send('signal',{target:id,description:p.pc.localDescription.toJSON()});};
  for(const id of ids){const p=get(id);if(actor.localeCompare(id)<0&&!p.offered){p.offered=true;p.chain=p.chain.then(async()=>{if(!active.current)return;await p.pc.setLocalDescription(await p.pc.createOffer());await transmit(id,p);}).catch(e=>setStatus(String(e)));}}
  for(const s of extras.signals){if(seen.current.has(s.id)||!ids.includes(s.from))continue;seen.current.add(s.id);const p=get(s.from);p.chain=p.chain.then(async()=>{if(!active.current||peers.current.get(s.from)!==p)return;if(s.description.type==='offer'&&p.pc.signalingState==='stable'){await p.pc.setRemoteDescription(s.description);await p.pc.setLocalDescription(await p.pc.createAnswer());await transmit(s.from,p);}else if(s.description.type==='answer'&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(s.description);}).catch(e=>setStatus(String(e)));}
 },[actor,enabled,extras]);
 return <div className="seneternal-voice-controls"><button type="button" disabled={!connected} title={connected?(enabled?'Leave Voice':'Join Voice'):'Join an online table to use voice'} aria-label={enabled?'Leave Voice':'Join Voice'} aria-pressed={enabled} onClick={()=>void toggle()}>{compact?(enabled?<PhoneOff size={16}/>:<Headphones size={16}/>):enabled?'Leave Voice':'Join Voice'}</button>{enabled&&<><button type="button" title={micMuted?'Unmute Mic':'Mute Mic'} aria-label={micMuted?'Unmute Mic':'Mute Mic'} aria-pressed={micMuted} onClick={()=>setMicMuted(v=>!v)}>{compact?(micMuted?<MicOff size={16}/>:<Mic size={16}/>):micMuted?'Unmute Mic':'Mute Mic'}</button><button type="button" title="Enable Audio" aria-label="Enable Audio" onClick={()=>{for(const p of peers.current.values())void p.audio.play().catch(()=>{});}}>{compact?<Volume2 size={16}/>: 'Enable Audio'}</button><small className="seneternal-voice-count" title={count+' connected'}>{compact?count:count+' connected'}</small></>}{status&&status!=='Voice joined'&&<small className="seneternal-voice-status" role="status">{status}</small>}</div>;
}
