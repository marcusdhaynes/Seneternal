import {ownerConsent} from '../lib/ownerConsent.mjs';
import {bindAccountScope} from '../lib/accountStorage';
import type {CloudStatus} from '../lib/accountCloud';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Check,LogOut,Plus,Search,Settings2,UserRound,Users,X,Gamepad2,Send,Link2} from 'lucide-react';
import {loadSomnielPanel} from '../lib/somnielLive.mjs';
import {createAccount,restoreAccount,beginOAuth,CALLBACK,validNickname,checkNickname,readSomnielUsername,validRoom,validRelay,type Account,type IdentityUser} from '../lib/seneternalAccount.mjs';
import './SomnielAccount.css';
type Profile={username:string|null;nickname:string;display_name:string;discoverable:boolean};
type Person={user_id:string;username:string|null;nickname:string;display_name:string};
type Friend=Person&{id:string;state:'pending'|'accepted';incoming:boolean};
type Invite={id:string;nickname:string;room:string;relay:string};
type Props={open:boolean;onClose:()=>void;onIdentity:(name:string)=>void;onHosting:()=>void;onCreateTable:()=>void;room:string;relay:string;connected:boolean;onJoin:(room:string,relay:string,onConfirmed?:()=>void)=>void;onShare:()=>void;onSignedIn:(signedIn:boolean)=>void;onAccountSession:(session:{account:Account;id:string}|null)=>void;onBeforeSignOut:()=>Promise<void>;games:readonly {id:string;title:string;updated:number;game:{objects:unknown[]};history:unknown[]}[];rooms:readonly {room:string;endpoint:string;seat:number|null;updated:number}[];cloudStatus:CloudStatus;cloudDetail:string;onContinueGame:(id:string)=>void;onContinueRoom:(room:string,relay:string)=>void;onRemoveGame:(id:string)=>void;onRemoveRoom:(room:string,relay:string)=>void;onSync:()=>void;showGames:boolean};
const row=<T,>(v:unknown):T[]=>Array.isArray(v)?v as T[]:[];
const err=(e:unknown)=>e instanceof Error?e.message:String(e);
function safeStorage():Storage{try{return localStorage;}catch{const values=new Map<string,string>();return {length:0,clear:()=>values.clear(),getItem:k=>values.get(k)??null,key:()=>null,removeItem:k=>{values.delete(k);},setItem:(k,v)=>{values.set(k,v);}};}}
export function SomnielAccount(p:Props){
 const [account]=useState<Account>(()=>createAccount(safeStorage()));
 const [user,setUser]=useState<IdentityUser|null>(null),[boot,setBoot]=useState(true),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [profile,setProfile]=useState<Profile|null>(null),[nickname,setNickname]=useState(''),[displayName,setDisplayName]=useState(''),[discoverable,setDiscoverable]=useState(true);
 const [friends,setFriends]=useState<Friend[]>([]),[invites,setInvites]=useState<Invite[]>([]),[query,setQuery]=useState(''),[results,setResults]=useState<Person[]>([]);
 const [tab,setTab]=useState<'profile'|'friends'|'settings'|'games'>('games');
 useEffect(()=>{if(p.open&&p.showGames)setTab('games');},[p.open,p.showGames]);
 const memberRoot=useRef<HTMLDivElement>(null),loginRoot=useRef<HTMLDivElement>(null),busyRef=useRef(false),latest=useRef(p);latest.current=p;
 const sessionEpoch=useRef(0),inviteRequest=useRef(0),invitePolling=useRef(false);
 const [sharedName,setSharedName]=useState<{userId:string;status:'loading'|'ready'|'missing'|'error';value:string}>({userId:'',status:'loading',value:''});
 const [sharedNameRetry,setSharedNameRetry]=useState(0);
 const usernameState=sharedName.userId===user?.id?sharedName.status:'loading';
 const actualUsername=usernameState==='ready'?sharedName.value:'';
 useEffect(()=>{
  if(!user||!p.open)return;
  let active=true;let revision=0;
  const refresh=()=>{
   const request=++revision;
   setSharedName({userId:user.id,status:'loading',value:''});
   readSomnielUsername(account).then(value=>{
    if(active&&request===revision)setSharedName({userId:user.id,status:value?'ready':'missing',value:value??''});
   }).catch(()=>{if(active&&request===revision)setSharedName({userId:user.id,status:'error',value:''});});
  };
  refresh();window.addEventListener('focus',refresh);
  return()=>{active=false;window.removeEventListener('focus',refresh);};
 },[account,user?.id,p.open,sharedNameRetry]);
 useEffect(()=>{
  if(!p.open||!user||!memberRoot.current||!(tab==='profile'||(!profile&&tab==='friends'))||!(usernameState==='ready'||usernameState==='missing'))return;
  const root=memberRoot.current;let alive=true;let panel:Awaited<ReturnType<typeof loadSomnielPanel>>|null=null;
  void loadSomnielPanel().then(loaded=>{if(!alive)return;panel=loaded;loaded.mountSomnielLogin(root,{appName:'Seneternal',compact:true,theme:'host',inlineAccount:true});loaded.showSomnielAccount(root,{identity:account,user,username:actualUsername,onSaved:(value:string)=>{setSharedName({userId:user.id,status:'ready',value});}});}).catch(()=>{if(alive)root.textContent='Somniel Login could not be loaded.';});
  return()=>{alive=false;panel?.showSomnielSignIn(root);root.replaceChildren();};
 },[account,user?.id,p.open,tab,profile===null,usernameState,actualUsername]);
 const [nameCheck,setNameCheck]=useState<{value:string;status:'checking'|'available'|'taken'|'error'}>({value:'',status:'checking'});
 const [nameRetry,setNameRetry]=useState(0);
 const candidate=nickname.trim();
 const nameStatus=!candidate?'empty':!validNickname(nickname)?'invalid':nameCheck.value!==candidate?'checking':nameCheck.status;
 const canSave=!!user&&usernameState==='ready'&&nameStatus==='available'&&!!displayName.trim()&&!busy;
 useEffect(()=>{
  if(!user||!p.open||!validNickname(nickname))return;
  let active=true;
  setNameCheck({value:candidate,status:'checking'});
  const timer=window.setTimeout(()=>{
   checkNickname(account,candidate).then(status=>{
    if(active)setNameCheck({value:candidate,status:status==='invalid'?'error':status});
   }).catch(()=>{if(active)setNameCheck({value:candidate,status:'error'});});
  },220);
  return()=>{active=false;window.clearTimeout(timer);};
 },[account,user?.id,p.open,candidate,nameRetry]);
 const nameFeedback={empty:'Choose A Unique Nickname',invalid:'3–32 Characters: Letters, Numbers, Spaces, _ Or -',checking:'Checking Availability…',available:'Valid & Available',taken:'Nickname Already Taken',error:'Could Not Verify Availability'}[nameStatus];
 const restoration=useRef<Promise<IdentityUser|null>|null>(null);
 const [pendingInvite,setPendingInvite]=useState<{user:string;expires:number}|null>(null);
 const applyIdentity=(u:IdentityUser|null)=>{if(bindAccountScope(u?.id??null)){window.location.reload();return;}setUser(u);latest.current.onSignedIn(!!u);latest.current.onAccountSession(u?{account,id:u.id}:null);const name=u?String(u.user_metadata?.display_name??u.user_metadata?.full_name??u.user_metadata?.name??'Player'):'Player';latest.current.onIdentity(name);};
 const sync=async()=>{
  const epoch=sessionEpoch.current;
  const request=++inviteRequest.current;
  const [f,i]=await Promise.all([account.rpc('seneternal_friends_list'),account.rpc('seneternal_invite_list')]);
  if(epoch===sessionEpoch.current){setFriends(row<Friend>(f));if(request===inviteRequest.current)setInvites(old=>JSON.stringify(old)===JSON.stringify(i)?old:row<Invite>(i));}
 };
 const loadProfile=async(u:IdentityUser)=>{
  const epoch=sessionEpoch.current;
  const data=row<Profile>(await account.rpc('seneternal_profile'))[0]??null;
  if(epoch!==sessionEpoch.current)return;
  setProfile(data);setNickname(data?.nickname??'');setDisplayName(data?.display_name??String(u.user_metadata?.display_name??u.user_metadata?.full_name??'Player').slice(0,60));setDiscoverable(data?.discoverable??true);
  if(data){latest.current.onIdentity(data.display_name||data.nickname||data.username||'Player');await sync();}else setTab('profile');
 };
 const signedIn=async()=>{const u=await account.getUser();applyIdentity(u);latest.current.onClose();setNotice('');try{await loadProfile(u);}catch(e){setNotice(err(e));}};
 const run=async(fn:()=>Promise<void>)=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);setNotice('');try{await fn();}catch(e){setNotice(err(e));}finally{busyRef.current=false;setBusy(false);}};
 useEffect(()=>{let alive=true;
  const restored=restoration.current??(restoration.current=restoreAccount(account));
  restored.then(async u=>{if(!alive)return;if(!u){latest.current.onAccountSession(null);return;}applyIdentity(u);try{await loadProfile(u);}catch(e){if(alive)setNotice(err(e));}}).catch(e=>{if(alive){latest.current.onAccountSession(null);setNotice(err(e));}}).finally(()=>{if(alive)setBoot(false);});
  return()=>{alive=false;};
 },[account]);
 // Invite notifications remain functional while the account dialog is shut.
 // Only fetch the recipient's authenticated, RLS-scoped invitation list.
 useEffect(()=>{if(!user||!profile)return;let alive=true;
  const refresh=async()=>{if(!alive||invitePolling.current||busyRef.current||document.visibilityState!=='visible')return;
   invitePolling.current=true;const epoch=sessionEpoch.current,request=++inviteRequest.current;
   try{const i=await account.rpc('seneternal_invite_list');if(alive&&epoch===sessionEpoch.current&&request===inviteRequest.current)setInvites(old=>JSON.stringify(old)===JSON.stringify(i)?old:row<Invite>(i));}catch{}finally{invitePolling.current=false;}
  };
  void refresh();const timer=window.setInterval(refresh,3500);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
  return()=>{alive=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[user?.id,profile?.username,account]);
 useEffect(()=>{if(!user||!profile||!p.open)return;let alive=true;const refresh=()=>{if(alive&&!busyRef.current&&document.visibilityState==='visible'){const epoch=sessionEpoch.current;void account.rpc('seneternal_friends_list').then(f=>{if(alive&&epoch===sessionEpoch.current)setFriends(old=>JSON.stringify(old)===JSON.stringify(f)?old:row<Friend>(f));}).catch(()=>{});}};refresh();const timer=window.setInterval(refresh,8000);return()=>{alive=false;window.clearInterval(timer);};},[user?.id,profile?.username,p.open]);
 useEffect(()=>{if(!p.open||user||boot||!loginRoot.current)return;
  const root=loginRoot.current;let alive=true;
  void (async()=>{
  const {mountSomnielLogin,applyProviderAvailability}=await loadSomnielPanel();
  const consent=await ownerConsent(account);
  if(!alive)return;
  const mounted=mountSomnielLogin(root,{appName:'Seneternal',compact:true,theme:'host',shellagramConsent:consent?{officialOwnerApprovalReady:true,startOfficialOwnerApproval:args=>consent.afterPkce(args)}:null});
  const get=(id:string)=>root.querySelector<HTMLElement>('#'+id)!;
  const field=(id:string)=>get(id) as HTMLInputElement;
  let mode='login',enabled:Record<string,boolean>={},running=false,pendingEmail='';
  const message=(s:string)=>{if(alive)get('accountInlineStatus').textContent=s;};
  const availability=()=>{applyProviderAvailability(root,enabled,running);for(const id of ['accountLogin','accountSignup','showLogin','showSignup','backToLogin','resendEmail'])(get(id) as HTMLButtonElement).disabled=running;};
  const screen=(next:string)=>{mode=next;const signup=next==='signup',verify=next==='verify';get('authForm').hidden=verify;get('verificationPanel').hidden=!verify;for(const id of ['signupNameRow','signupEmailRow','signupPasswordRow','accountSignup'])get(id).hidden=!signup;get('accountLogin').hidden=signup;for(const id of ['confirmEmail','confirmPassword','signupName'])field(id).required=signup;field('accountPassword').autocomplete=signup?'new-password':'current-password';get('showLogin').setAttribute('aria-pressed',String(next==='login'));get('showSignup').setAttribute('aria-pressed',String(next!=='login'));get('authTitle').textContent=verify?'Verify Your Email':signup?'Create Account':'Welcome Back';get('authSubtitle').textContent=verify?'Confirm your email, then return to sign in.':'Sign in with your Somniel account to continue.';field('accountPassword').value='';field('confirmPassword').value='';};
  const perform=async(fn:()=>Promise<void>)=>{if(running)return;running=true;availability();message('');try{await fn();}catch(e){message(err(e));}finally{running=false;if(alive)availability();}};
  get('showLogin').textContent='Sign In';get('showSignup').textContent='Create Account';
  root.querySelectorAll('label').forEach(el=>{if(el.querySelector('input'))return;el.textContent=(el.textContent??'').replace(/\b\w/g,c=>c.toUpperCase());});
  get('showLogin').onclick=()=>screen('login');get('showSignup').onclick=()=>screen('signup');get('backToLogin').onclick=()=>screen('login');
  get('togglePassword').onclick=()=>{const el=field('accountPassword');el.type=el.type==='password'?'text':'password';get('togglePassword').textContent=el.type==='password'?'Show':'Hide';};
  get('authForm').onsubmit=e=>{e.preventDefault();void perform(async()=>{const email=field('accountEmail').value.trim(),password=field('accountPassword').value;
   if(mode==='signup'){if(email.toLowerCase()!==field('confirmEmail').value.trim().toLowerCase())throw Error('Email addresses do not match.');if(password!==field('confirmPassword').value)throw Error('Passwords do not match.');pendingEmail=email;const ok=await account.signUp(email,password,{name:field('signupName').value.trim(),redirectTo:CALLBACK});if(!ok){screen('verify');message('Check your email to verify your Somniel account.');return;}}
   else await account.signIn(email,password);
   if(alive)await signedIn();
  });};
  get('resendEmail').onclick=()=>void perform(async()=>{if(!pendingEmail)throw Error('Enter your email first.');await account.request('/auth/v1/resend?redirect_to='+encodeURIComponent(CALLBACK),{type:'signup',email:pendingEmail});message('Verification email requested.');});
  root.querySelectorAll<HTMLButtonElement>('[data-provider]').forEach(b=>{b.onclick=(event)=>{const requested=mounted?.shellagramConsent?.takeIntent(b.dataset.provider||'',event)===true;void perform(async()=>{const provider=b.dataset.provider;if(!provider||enabled[provider]!==true)throw Error('This sign-in method is not configured.');message('Opening secure sign-in…');await beginOAuth(provider,window,consent,requested);});};});
  screen('login');message(notice||'Signed Out.');availability();
  account.providers().then(value=>{if(alive){enabled=value;availability();}}).catch(e=>message(err(e)));
  })().catch(()=>{if(alive)root.textContent='Somniel Login could not be loaded.';});
  return()=>{alive=false;root.replaceChildren();};
 },[p.open,user,boot,account]);
 useEffect(()=>{if(!p.open)return;const listener=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();latest.current.onClose();}};document.addEventListener('keydown',listener);return()=>document.removeEventListener('keydown',listener);},[p.open]);
 useEffect(()=>{if(!pendingInvite)return;const cancel=window.setTimeout(()=>{setPendingInvite(null);setNotice('Table connection timed out. Try inviting again.');},Math.max(0,pendingInvite.expires-Date.now()));return()=>window.clearTimeout(cancel);},[pendingInvite]);
 useEffect(()=>{if(!pendingInvite||!user||!p.connected||!validRoom(p.room)||!validRelay(p.relay)||busyRef.current)return;const target=pendingInvite;setPendingInvite(null);void run(async()=>{await account.rpc('seneternal_invite_send',{p_user:target.user,p_room:p.room,p_relay:p.relay});await sync();setNotice('Game Invitation Sent.');});},[pendingInvite,user,p.connected,p.room,p.relay,busy]);

 const signout=()=>void run(async()=>{await latest.current.onBeforeSignOut();sessionEpoch.current++;setPendingInvite(null);try{await account.signOut();}finally{applyIdentity(null);setProfile(null);setSharedName({userId:'',status:'loading',value:''});setFriends([]);setInvites([]);setResults([]);setNotice('Signed Out.');}});
 const save=()=>void run(async()=>{
  if(!canSave)throw Error('Choose a valid, available nickname and display name.');
  const current=nickname.trim();
  const checked=await checkNickname(account,current);
  if(checked!=='available'){setNameCheck({value:current,status:'taken'});throw Error('That nickname is no longer available.');}
  try{await account.rpc('seneternal_save_profile',{p_nickname:current,p_name:displayName.trim(),p_discoverable:discoverable});}
  catch(e){setNameRetry(n=>n+1);throw e;}
  if(user)await loadProfile(user);setTab('friends');setNotice('Account Saved.');
 });
 const search=()=>void run(async()=>{if(query.trim().length<3)throw Error('Enter the exact username or nickname.');setResults(row<Person>(await account.rpc('seneternal_search',{p_query:query.trim()})));});
 const action=(name:string,args:Record<string,unknown>,message:string)=>void run(async()=>{const result=await account.rpc(name,args);if(name==='seneternal_friend_accept'&&result!==true)throw Error('This friend request is no longer available.');await sync();setNotice(message);});
 const invite=(f:Friend)=>{if(!validRelay(p.relay)){setNotice('Configure a secure multiplayer relay first.');return;}if(p.connected&&validRoom(p.room)){action('seneternal_invite_send',{p_user:f.user_id,p_room:p.room,p_relay:p.relay},'Game Invitation Sent.');return;}setPendingInvite({user:f.user_id,expires:Date.now()+45000});setNotice('Creating Table…');p.onCreateTable();};
 const joiningInvite=useRef<string|null>(null);
 const joinInvitation=(i:Invite)=>{
  if(!user||!invites.some(v=>v.id===i.id)||!validRoom(i.room)||!validRelay(i.relay)){setNotice('Invalid Table Invitation.');return;}
  if(joiningInvite.current===i.id)return;
  joiningInvite.current=i.id;
  const epoch=sessionEpoch.current;
  window.setTimeout(()=>{if(joiningInvite.current===i.id)joiningInvite.current=null;},15000);
  p.onJoin(i.room,i.relay,()=>{
   if(epoch!==sessionEpoch.current)return;
   joiningInvite.current=null;
   // Dismiss ONLY after the relay confirms the seat; do not lose a failed invite.
   void account.rpc('seneternal_invite_dismiss',{p_id:i.id}).then(()=>{if(epoch===sessionEpoch.current){inviteRequest.current++;setInvites(old=>old.filter(v=>v.id!==i.id));setNotice('Joined Table.');}}).catch(()=>{});
  });p.onClose();
 };
 const notificationList=user&&profile&&invites.length>0&&<aside className="sen-invite-notifications" aria-label="Game invitation notifications">
  {invites.filter(i=>validRoom(i.room)&&validRelay(i.relay)).map(i=><div className="sen-invite-notification" key={i.id}>
    <button type="button" className="sen-invite-join" aria-label={'Join game invitation from '+i.nickname} onClick={()=>joinInvitation(i)}><Gamepad2 size={18}/><span><strong>{i.nickname} invited you to play</strong><small>Click to join · {i.room}</small></span></button>
    <button type="button" title="Decline invitation" aria-label={'Decline invitation from '+i.nickname} disabled={busy} onClick={()=>action('seneternal_invite_dismiss',{p_id:i.id},'Invitation Declined.')}><X size={14}/></button>
  </div>)}</aside>;
 const notifications=notificationList&&createPortal(notificationList,document.body);
 if(!p.open)return notifications||null;
 return <>{createPortal(<div className="sen-account-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)p.onClose();}}>
  <section className="sen-account-panel" role="dialog" aria-modal="true" aria-label={user?'Somniel Account · Seneternal':'Somniel Login'}>
   <button type="button" className="sen-account-close" aria-label="Close Account" onClick={p.onClose}><X size={16}/></button>
   {boot?<div className="sen-account-loading">Checking Somniel Session…</div>:!user?<div ref={loginRoot} className="sen-somniel-login"/>:<>
    <header className="sen-account-heading"><UserRound size={28}/><div><strong>{profile?.display_name||'Your Account'}</strong><small>{profile?.nickname||'Customize Your Profile'}</small></div></header>
    <nav className="sen-account-tabs"><button type="button" aria-pressed={tab==='games'} onClick={()=>setTab('games')}><Gamepad2 size={14}/> Games</button><button type="button" aria-pressed={tab==='profile'} onClick={()=>setTab('profile')}><UserRound size={14}/> Account</button><button type="button" aria-pressed={tab==='friends'} onClick={()=>setTab('friends')}><Users size={14}/> Friends</button><button type="button" aria-pressed={tab==='settings'} onClick={()=>setTab('settings')}><Settings2 size={14}/> Settings</button></nav>
    <main className="sen-account-content">{tab!=='friends'&&notificationList}
    {(tab==='profile'||(!profile&&tab==='friends'))&&<div className="sen-account-fields"><div ref={memberRoot} className="sen-somniel-login sen-global-account"/>{usernameState==='loading'&&<p role="status">Loading Somniel Username…</p>}{usernameState==='error'&&<span className="sen-shared-name-help" role="status">Could Not Load Somniel Username. <button type="button" onClick={()=>setSharedNameRetry(n=>n+1)}>Retry</button></span>}<label>Unique Nickname<input value={nickname} maxLength={32} disabled={busy} onChange={e=>{setNameCheck({value:'',status:'checking'});setNickname(e.target.value);}} placeholder="Choose A Nickname" aria-describedby="sen-nickname-status" aria-invalid={nameStatus==='invalid'||nameStatus==='taken'} data-name-status={nameStatus}/><span id="sen-nickname-status" className="sen-nickname-status" data-state={nameStatus} role="status">{nameStatus==='available'?<Check size={12}/>:nameStatus==='taken'||nameStatus==='invalid'?<X size={12}/>:null}{nameFeedback}{nameStatus==='error'&&<button type="button" onClick={()=>setNameRetry(n=>n+1)}>Retry</button>}</span></label><label>Display Name<input value={displayName} maxLength={60} onChange={e=>setDisplayName(e.target.value)}/></label><label className="sen-account-check"><input type="checkbox" checked={discoverable} onChange={e=>setDiscoverable(e.target.checked)}/> Discoverable By Username Or Nickname</label><button disabled={!canSave} onClick={save}><Check size={14}/> Save Account</button></div>}
    {profile&&tab==='friends'&&<>
     <form className="sen-account-search" onSubmit={e=>{e.preventDefault();search();}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Username Or Nickname" aria-label="Find A Friend"/><button disabled={busy} type="submit" aria-label="Search"><Search size={16}/></button></form>
     {results.map(person=><div className="sen-friend" key={person.user_id}><div><strong>{person.nickname}</strong><small>@{person.username}</small></div><button disabled={busy||friends.some(f=>f.user_id===person.user_id)} title="Request Friend" aria-label={'Request '+person.nickname} onClick={()=>action('seneternal_friend_request',{p_user:person.user_id},'Friend Request Sent.')}><Plus size={16}/></button></div>)}
     {!!invites.length&&<h3>Game Invitations</h3>}
     {invites.map(i=><div key={i.id} className="sen-friend"><div><strong>{i.nickname}</strong><small>Table {i.room}</small></div><button disabled={busy} title="Join Table" onClick={()=>joinInvitation(i)}><Gamepad2 size={16}/></button><button title="Decline" onClick={()=>action('seneternal_invite_dismiss',{p_id:i.id},'Invitation Declined.')}><X size={14}/></button></div>)}
     <h3>Friends & Requests</h3>
     {friends.map(f=><div className="sen-friend" key={f.id}><div><strong>{f.nickname}</strong><small>{f.state==='accepted'?(f.username?'@'+f.username:'Friend'):f.incoming?'Incoming Request':'Request Sent'}</small></div>{f.state==='accepted'?<button disabled={busy||!!pendingInvite} title={p.connected?'Invite To Current Table':'Create Table And Invite'} aria-label={'Invite '+f.nickname} onClick={()=>invite(f)}><Send size={15}/></button>:f.incoming?<button disabled={busy} title="Accept Request" onClick={()=>action('seneternal_friend_accept',{p_id:f.id},'Friend Added.')}><Check size={16}/></button>:null}<button disabled={busy} title="Remove" onClick={()=>action('seneternal_friend_remove',{p_id:f.id},'Removed.')}><X size={14}/></button></div>)}
     {!friends.length&&<p>Find Friends By Their Unique Username Or Nickname.</p>}
     <button className="sen-account-host" onClick={()=>{p.onClose();p.onHosting();}}><Gamepad2 size={15}/> {p.connected?'Table Settings':'Create Or Join A Table'}</button>
     {p.connected&&<button className="sen-account-host" onClick={p.onShare}><Link2 size={14}/> Share Table Link</button>}
    </>}
    {tab==='games'&&<div className="sen-account-games">
      <div className="sen-account-sync"><span role="status" title={p.cloudDetail}>{p.cloudStatus}</span><button type="button" onClick={p.onSync}>Sync Now</button></div>
      {p.cloudDetail&&<p className="sen-account-sync-detail">{p.cloudDetail}</p>}
      <h3>Active Games</h3>
      {p.rooms.map(r=><div className="sen-friend" key={r.endpoint+'|'+r.room}><div><strong>{r.room}</strong><small>Multiplayer · {r.seat===null?'Spectator':'Seat '+(r.seat+1)}</small></div><button title="Continue Online Game" onClick={()=>{p.onContinueRoom(r.room,r.endpoint);p.onClose();}}>Continue</button><button type="button" title="Leave and remove saved room" aria-label={'Leave and remove '+r.room} onClick={()=>{if(window.confirm('Leave and remove this room from your active games? The shared table and other players’ data will remain.'))p.onRemoveRoom(r.room,r.endpoint);}}><LogOut size={15}/></button></div>)}
      {p.games.map(g=><div className="sen-friend" key={g.id}><div><strong>{g.title}</strong><small>{g.game.objects.length} objects · {g.history.length} moves</small><small>{new Date(g.updated).toLocaleString()}</small></div><button title="Continue Saved Game" onClick={()=>{p.onContinueGame(g.id);p.onClose();}}>Continue</button><button type="button" title="Delete saved game" aria-label={'Delete saved game '+g.title} onClick={()=>{if(window.confirm('Permanently delete this saved game from your account and this device?'))p.onRemoveGame(g.id);}}><X size={15}/></button></div>)}
      {!p.games.length&&!p.rooms.length&&<p>No Saved Games Yet. Start A Game And It Will Be Saved To Your Account.</p>}
      <button className="sen-account-host" onClick={()=>{p.onClose();p.onCreateTable();}}><Plus size={15}/> Create Online Game</button>
     </div>}
    {tab==='settings'&&<div className="sen-account-fields"><label>Account Email<input readOnly value={user.email||''}/></label><button onClick={()=>setTab('profile')}><Settings2 size={15}/> Account & Privacy</button><button onClick={()=>{p.onClose();p.onHosting();}}><Gamepad2 size={15}/> Multiplayer Settings</button><button disabled={busy} onClick={signout}><LogOut size={15}/> Sign Out</button></div>}
    </main><p className="sen-account-status" role="status">{notice||'Somniel Shared Account'}</p>
   </>}
  </section>
 </div>,document.body)}</>;
}
