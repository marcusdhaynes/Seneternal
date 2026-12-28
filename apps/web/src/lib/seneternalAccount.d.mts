export interface IdentityUser{id:string;email?:string;user_metadata?:Record<string,unknown>;identities?:{provider:string}[]}
export interface Account{signedIn:boolean;restore():Promise<boolean>;getUser():Promise<IdentityUser>;signIn(email:string,password:string):Promise<void>;signUp(email:string,password:string,options?:{name?:string;redirectTo?:string}):Promise<boolean>;signOut(options?:{everywhere?:boolean}):Promise<void>;providers():Promise<Record<string,boolean>>;authenticatedToken():Promise<string>;request(path:string,body:unknown,token?:string|null):Promise<unknown>;rpc(name:string,args?:Record<string,unknown>):Promise<unknown>;clear():void}
export const CALLBACK:string;export const RPC_NAMES:string[];
export function validRelay(relay:string):boolean;export function validRoom(room:string):boolean;export function validNickname(value:string):boolean;
export function beginOAuth(provider:string,win?:Window,consent?:import('./ownerConsent.mjs').OwnerConsent|null,requested?:boolean):Promise<void>;
export function createAccount(storage:Storage):Account;
export function restoreAccount(account:Account,win?:Window):Promise<IdentityUser|null>;

export function checkNickname(account:Account,value:string):Promise<'invalid'|'available'|'taken'>;

export function readSomnielUsername(account:Account):Promise<string|null>;
