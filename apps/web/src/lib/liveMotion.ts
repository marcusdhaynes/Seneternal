import type {DiceFlightFrame} from '@seneternal/core';
export type LiveMotion={id:string;seq:number;kind:'dice';dice:{sides:number;frame:DiceFlightFrame}[]}|{id:string;seq:number;kind:'drag';items:{id:string;x:number;y:number}[]}|{id:string;seq:number;kind:'stop'};
export type RemoteMotion=LiveMotion&{actor:string;seat:number;receivedAt:number};
export const MOTION_EVENT='seneternal:live-motion';
