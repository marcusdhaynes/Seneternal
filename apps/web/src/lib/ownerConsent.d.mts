import type {Account} from './seneternalAccount.mjs';
export interface OwnerConsent{capture(args:{requested:boolean;provider:string;challenge:string}):boolean;afterPkce(args:{provider:string;verifier:string;verifiedSignIn:boolean}):Promise<unknown>;completeOwnerReturn(url:string):Promise<unknown>;}
export function ownerConsent(account:Account,win?:Window):Promise<OwnerConsent|null>;
