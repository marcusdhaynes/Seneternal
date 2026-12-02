export function mountSomnielLogin(root:Element,options?:{appName?:string;compact?:boolean;theme?:string;inlineAccount?:boolean}):unknown;
export function applyProviderAvailability(root:Element,enabled?:Record<string,boolean>,busy?:boolean):void;
export function showSomnielSignIn(root:Element):void;
export function showSomnielAccount(root:Element,options:{identity:unknown;user:{id:string;email?:string;identities?:{provider:string}[]};username?:string;providers?:Record<string,boolean>;onSaved?:(value:string)=>void|Promise<void>;onLink?:(provider:string)=>void|Promise<void>;onSignOut?:()=>void;onAppAction?:()=>void;appActionLabel?:string}):unknown;
