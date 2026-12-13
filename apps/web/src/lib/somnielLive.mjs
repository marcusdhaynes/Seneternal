// Somniel Login live loader. The shared canonical modules are the primary
// source so login changes propagate automatically; the copies in ./somniel/
// are a recovery fallback only, used if the live import fails or its
// contract is incompatible. The app must keep working either way.
const LIVE='https://marcusdhaynes.github.io/Somniel/somniel-login/v1/';
let panelPromise=null,identityPromise=null;
export function loadSomnielPanel(){
 return panelPromise??=(async()=>{
  try{
   const panel=await import(/* @vite-ignore */LIVE+'panel.mjs?load='+Date.now());
   if(typeof panel.mountSomnielLogin!=='function'||typeof panel.applyProviderAvailability!=='function'||typeof panel.showSomnielAccount!=='function'||typeof panel.showSomnielSignIn!=='function')throw Error('Incompatible Somniel Login contract');
   return panel;
  }catch{return import('./somniel/panel.mjs');}
 })();
}
export function loadSomnielIdentity(){
 return identityPromise??=(async()=>{
  try{
   const identity=await import(/* @vite-ignore */LIVE+'identity.mjs?load='+Date.now());
   if(typeof identity.SomnielIdentity!=='function'||typeof identity.oauthURL!=='function')throw Error('Incompatible Somniel Identity contract');
   return identity;
  }catch{return import('./somniel/identity.mjs');}
 })();
}
