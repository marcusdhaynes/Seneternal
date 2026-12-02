import type {DiceFlightFrame} from '@seneternal/core';
type Quaternion=[number,number,number,number];
/** Z-axis composition; screen Y is inverted relative to the physics camera. */
export function rotateFlightQuaternion(q:Quaternion,angle:number):Quaternion{
 const s=Math.sin(angle/2),c=Math.cos(angle/2);
 return [c*q[0]-s*q[1],s*q[0]+c*q[1],c*q[2]+s*q[3],c*q[3]-s*q[2]];
}
export function sampleSharedFlight(frames:readonly DiceFlightFrame[],time:number):DiceFlightFrame{
 if(time<=frames[0][0])return frames[0];
 const last=frames[frames.length-1];if(time>=last[0]||!Number.isFinite(time))return last;
 const end=frames.findIndex(f=>f[0]>=time),a=frames[end-1],b=frames[end];
 const f=(time-a[0])/(b[0]-a[0]);
 const dot=a[4]*b[4]+a[5]*b[5]+a[6]*b[6]+a[7]*b[7];
 const sign=dot<0?-1:1;
 const q=[4,5,6,7].map(i=>a[i]+(sign*b[i]-a[i])*f);
 const norm=Math.hypot(...q)||1;
 return [time,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f,q[0]/norm,q[1]/norm,q[2]/norm,q[3]/norm];
}
