import {canonicalDragonAt,bankRegistration} from './dragon-flight.mjs';
function verify(){
 const launch={x:-4.4,y:-3.85,z:-11.4},dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const fail=x=>{throw Error(x)},reg=bankRegistration(launch);
 if(reg.waterMask!==0)fail('wet launch');
 const begin=canonicalDragonAt(0,launch);
 if(begin.opacity!==0||dist(begin.v,[0,0,0])!==0||dist(begin.a,[0,0,0])!==0)fail('initial state');
 const seams=[3.1,8].map(t=>{
  const e=1e-5,l=canonicalDragonAt(t-e,launch),r=canonicalDragonAt(t+e,launch);
  return {t,positionGap:dist(l.p,r.p),velocityGap:dist(l.v,r.v),accelerationGap:dist(l.a,r.a)};
 });
 for(const s of seams)if(s.positionGap>1e-4||s.velocityGap>1e-4||s.accelerationGap>1e-4)fail('handoff discontinuity');
 let prev=null,minClimb=Infinity,maxSpeed=0,maxAcceleration=0,maxPitch=0;
 for(let i=0;i<=2880;i++){
  const t=i/240,d=canonicalDragonAt(t,launch);
  if(![...d.p,...d.v,...d.a,d.headingPitch,d.phase,d.amplitude].every(Number.isFinite)||d.width!==7.6||d.worldRevealY!==reg.ground[1])fail('invalid frame');
  if(prev&&d.phase<=prev.phase)fail('phase regression');
  if(t<=8)minClimb=Math.min(minClimb,d.v[1]);
  maxSpeed=Math.max(maxSpeed,Math.hypot(...d.v));maxAcceleration=Math.max(maxAcceleration,Math.hypot(...d.a));maxPitch=Math.max(maxPitch,Math.abs(d.headingPitch));prev=d;
 }
 if(minClimb< -1e-8||maxPitch>.24)fail('flight bounds');
 return {samples:2881,bank:reg,seams,minClimb,maxSpeed,maxAcceleration,maxPitch,constantWidth:7.6};
}
console.log(JSON.stringify(verify(),null,2));
