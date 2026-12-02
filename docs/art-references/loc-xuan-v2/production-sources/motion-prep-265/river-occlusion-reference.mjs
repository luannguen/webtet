// PREP-10. CPU reference only; use canonical existing scene camera and river mesh in the runtime adapter.
// Reproduces the actual river grid and shoreline shader at baseline 6ecb647, including its UV direction.
// Coordinates: world XYZ, y up; uv.y=0 at the near bank, uv.y=1 at the far bank.
export const RIVER={center:[1.3,-2.65,-18.6],width:25,length:22,segmentsZ:24};
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export function smooth(a,b,x){if(!(b>a))throw Error('smoothstep edges must ascend');const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function riverRow(v){
 const t=1-v;
 return {centerX:RIVER.center[0]+Math.sin(t*Math.PI*1.18-.3)*2.3+2.2,halfWidth:RIVER.width*.5*(.46+t*.62),z:RIVER.center[2]+(t-.5)*RIVER.length};
}
// Match piecewise-linear grid row interpolation, not analytic bend between grid rows.
export function interpolatedRow(v){
 v=clamp(v);const n=RIVER.segmentsZ,j=Math.min(n-1,Math.floor(v*n)),s=v*n-j,a=riverRow(j/n),b=riverRow((j+1)/n);
 return {centerX:mix(a.centerX,b.centerX,s),halfWidth:mix(a.halfWidth,b.halfWidth,s),z:mix(a.z,b.z,s)};
}
export function worldAtUV(u,v){const r=interpolatedRow(v);return [r.centerX+(2*u-1)*r.halfWidth,RIVER.center[1],r.z]}
export function uvAtWorld(x,z){
 const v=.5-(z-RIVER.center[2])/RIVER.length;if(v<0||v>1)return null;
 const r=interpolatedRow(v),u=.5+(x-r.centerX)/(2*r.halfWidth);if(u<0||u>1)return null;return [u,v]
}
export function shorelineMask(u,v){
 const ux=u+Math.sin(v*5.2-.6)*.028;
 return smooth(.04,.24,ux)*(1-smooth(.74,.95,ux))*smooth(.01,.14,v)*(1-smooth(.72,.98,v));
}
// Renderer adapter supplies the actual screen ray (camera unproject), same projection for DOM fallback.
// Plane approximation: water micro-swell is <=.022 world units; reserve a conservative shore margin.
export function intersectWater(origin,direction){
 if(Math.abs(direction[1])<1e-9)return null;
 const t=(RIVER.center[1]-origin[1])/direction[1];if(t<=0)return null;
 const world=origin.map((x,i)=>x+t*direction[i]),uv=uvAtWorld(world[0],world[2]);if(!uv)return null;
 return {t,world,uv,mask:shorelineMask(...uv)};
}
export function atmosphereAlpha(kind,{waterHit=null,plateDistance=Infinity,worldY=Infinity,foregroundCoverage=0,baseAlpha=1}={}){
 const m=waterHit?.mask??0,wet=m>=.01?1:0;
 // Sculptural clouds belong to sky/ground, never the exposed river surface.
 // Foreground curtain may occlude river only inside explicit framing coverage and in front of it.
 const waterY=RIVER.center[1];
 switch(kind){
 case 'ornamentalSky':case 'groundLaunch':case 'mountainFog':return clamp(baseAlpha)*(1-wet);
 case 'riverMist':return clamp(baseAlpha)*Math.min(.32,smooth(.025,.08,worldY-waterY)*(1-smooth(.25,.50,worldY-waterY)))*smooth(.05,.22,m);
 case 'foregroundFrame':return clamp(baseAlpha)*clamp(foregroundCoverage)*(waterHit&&plateDistance>=waterHit.t?1-wet:1);
 default:throw Error('Unknown atmosphere semantic kind');
 }
}
// Physical distance direction: correct the reversed vUv.y nearFactor in existing shader.
// Test visual output after change; shader artistic calibration is separate.
export function nearFactor(v){return smooth(.12,.92,1-v)}
