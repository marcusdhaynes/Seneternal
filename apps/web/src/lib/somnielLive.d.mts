export function loadSomnielPanel():Promise<typeof import('./somniel/panel.mjs')>;
export function loadSomnielIdentity():Promise<{SomnielIdentity:unknown;oauthURL:(provider:string,redirectTo:string,challenge:string)=>string}>;
