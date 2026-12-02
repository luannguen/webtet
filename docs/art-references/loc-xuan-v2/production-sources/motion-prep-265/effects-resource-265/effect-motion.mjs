// Pure, deterministic effect evaluation. Existing scene frame owns time and camera.
// These values are artistic starting values, not a second physics or rendering engine.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const wrap=x=>((x%1)+1)%1;
export const FX={cloud:{speed:.012,opacity:.64},mist:{speed:.021,opacity:.28},wake:{duration:.46,opacity:.26},shadow:{opacity:.32},mote:{maxDesktop:24,maxMobile:8}};
export function atmosphereAt(t,{intro=true,reducedMotion=false}={}){
 if(!Number.isFinite(t)||t<0)throw Error('invalid active time');
 const time=reducedMotion?0:t;
 return {cloudOffset:wrap(time*FX.cloud.speed),mistOffset:wrap(time*FX.mist.speed),cloudOpacity:FX.cloud.opacity,mistOpacity:FX.mist.opacity,
  launchAccent:reducedMotion||!intro?0:smooth(.75,1.45,time)*(1-smooth(1.65,2.7,time))};
}
// Input from actual posed feet/roof or dragon emergence anchor, in world units.
export function contactShadow(height,visibility=1){const h=Math.max(0,height),f=smooth(0,.65,h);return {opacity:FX.shadow.opacity*(1-f)*clamp(visibility),scale:lerp(1,1.9,f)};}
export function wakeAt(age,{strength=1,reducedMotion=false}={}){if(reducedMotion||age<0||age>=FX.wake.duration)return {opacity:0,scale:1};const u=age/FX.wake.duration;return {opacity:FX.wake.opacity*clamp(strength)*smooth(0,.15,u)*(1-smooth(.30,1,u)),scale:lerp(.7,1.8,u)};}
// Mask values come from the existing river ray/shoreline and foreground coverage adapter.
export function maskedOpacity(kind,base,{waterMask=0,foregroundCoverage=0,inFrontOfWater=false,riverMistBand=0}={}){
 const a=clamp(base),wet=waterMask>=.01;
 if(kind==='cloud'||kind==='launch'||kind==='valley')return wet?0:a;
 if(kind==='foreground')return a*clamp(foregroundCoverage)*(wet&&!inFrontOfWater?0:1);
 if(kind==='riverMist')return a*clamp(riverMistBand)*clamp(waterMask)*.32;
 throw Error('unknown effect kind');
}
// Stable particle seeds: caller uses analytic age and supplied event origin, never Math.random per frame.
export function moteAt(index,age,{mobile=false,reducedMotion=false}={}){
 const cap=mobile?FX.mote.maxMobile:FX.mote.maxDesktop;
 if(reducedMotion||!Number.isInteger(index)||index<0||index>=cap||age<0||age>=1.2)return {visible:false,opacity:0,x:0,y:0};
 const q=wrap(index*.6180339887498949),a=2*Math.PI*q,v=.18+.22*wrap(index*.41421356237),u=age/1.2;
 return {visible:true,opacity:.34*smooth(0,.10,u)*(1-smooth(.25,1,u)),x:Math.cos(a)*v*age,y:Math.sin(a)*v*.32*age+.28*age-.10*age*age};
}
