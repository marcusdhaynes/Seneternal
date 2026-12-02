// Six traveling surface waves refract vertical light through water onto a plane.
export const WATER_WAVES=[
 [.970,.243,.43,.010,2.18,.25],
 [-.342,.940,.32,.008,2.51,1.7],
 [.707,-.707,.24,.0048,2.92,4],
 [.196,.981,.18,.0026,3.41,2.2],
 [-.866,-.5,.55,.010,1.94,5.1],
 [.906,.423,.13,.0014,4.03,3.4]
] as const;
export const WATER_DEPTH=.41;
export const REFRACTION_INDEX=1/1.333;
export function refractWaterSlope(x:number,y:number,height:number,sx:number,sy:number){
 const nz=1/Math.sqrt(1+sx*sx+sy*sy),eta=REFRACTION_INDEX;
 const f=-eta*nz+Math.sqrt(1-eta*eta*(1-nz*nz));
 const travel=(WATER_DEPTH+height)/(eta+f*nz);
 return [x+f*sx*nz*travel,y+f*sy*nz*travel] as const;
}
export function waterRay(x:number,y:number,t:number){
 let height=0,sx=0,sy=0;
 for(const [dx,dy,wavelength,amp,speed,phase] of WATER_WAVES){
  const kx=dx*Math.PI*2/wavelength,ky=dy*Math.PI*2/wavelength;
  const a=kx*x+ky*y-speed*t+phase,c=amp*Math.cos(a);
  height+=amp*Math.sin(a);sx+=kx*c;sy+=ky*c;
 }
 return refractWaterSlope(x,y,height,sx,sy);
}
export function waterColor(density:number){
 const d=Math.min(1,Math.max(0,density)),glow=1-Math.exp(-d*2);
 const u=Math.min(1,Math.max(0,(d-.13)/.60)),ridge=Math.pow(u*u*(3-2*u),1.6);
 return [(.009+glow*.075+ridge*.20)*255,(.004+glow*.021+ridge*.075)*255,(.018+glow*.17+ridge*.32)*255] as const;
}
// Advance simulation time continuously; background-tab time cannot jump the surface.
export function waterDelta(ms:number){return Math.max(0,Math.min(.05,ms/1000));}
