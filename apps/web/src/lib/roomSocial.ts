export type RoomChatMessage={id:string;actor:string;name:string;text:string;at:number};
export type RoomParticipant={id:string;name:string;seat:number;online:boolean;removed?:boolean};

export type SharedCardPreview={id:string;name:string;faceUrl?:string;backUrl?:string;faceUp:boolean};
export type RoomReveal={id:string;from:string;name:string;cards:SharedCardPreview[];at:number};
export type RoomPause={actor:string;name:string;at:number}|null;
export type VoiceSignal={id:string;from:string;to:string;description:RTCSessionDescriptionInit;at:number};
export type RoomExtras={pause:RoomPause;reveals:RoomReveal[];voicePeers:string[];signals:VoiceSignal[]};
