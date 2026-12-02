// Run: node test-takeoff.mjs
import {takeoffAt,rootAt,RELEASE,TUCK_END,INTRO_END} from './takeoff-reference.mjs';
const check=(v,msg)=>{if(!v)throw Error(msg);};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let samples=0,maxLegError=0,maxWingError=0,maxContactDrift=0,minFootHeight=Infinity,maxPhaseJump=0,prevPhase=null;
for(let i=0;i<=2400;i++){
 const t=i/120,q=takeoffAt(t);samples++;
 for(const [j,l] of q.legs.entries()){
  maxLegError=Math.max(maxLegError,Math.abs(dist(l.hip,l.knee)-.34),Math.abs(dist(l.knee,l.foot)-.36));
  if(t<=RELEASE)maxContactDrift=Math.max(maxContactDrift,dist(l.foot,[0,0,j? .12:-.12]));
  minFootHeight=Math.min(minFootHeight,l.foot[1]);
 }
 for(const w of q.wings)for(let j=0;j<3;j++)maxWingError=Math.max(maxWingError,Math.abs(dist(w.joints[j],w.joints[j+1])-w.lengths[j]));
 if(prevPhase!==null){check(q.phase>prevPhase,'phase monotonic');maxPhaseJump=Math.max(maxPhaseJump,q.phase-prevPhase);}
 prevPhase=q.phase;
}
const eps=1e-5;
let maxRootVelocityJump=0,maxFootVelocityJump=0;
for(const t of [.65,RELEASE,TUCK_END,4.5,INTRO_END]){
 const a=takeoffAt(t-eps),b=takeoffAt(t),c=takeoffAt(t+eps);
 const jump=(p,q,r)=>Math.hypot(...p.map((v,i)=>(r[i]-2*q[i]+v)/eps));
 maxRootVelocityJump=Math.max(maxRootVelocityJump,jump(a.root.p,b.root.p,c.root.p));
 for(let j=0;j<2;j++)maxFootVelocityJump=Math.max(maxFootVelocityJump,jump(a.legs[j].foot,b.legs[j].foot,c.legs[j].foot));
}
check(maxLegError<1e-9,'leg lengths');check(maxWingError<1e-9,'wing lengths');
check(maxContactDrift<1e-9,'contact slide');check(minFootHeight>=-1e-8,'foot through roof plane');
check(maxRootVelocityJump<.001,'root C1');check(maxFootVelocityJump<.001,'foot C1');check(maxPhaseJump<.02,'phase jump');
check(takeoffAt(0).fold===1&&takeoffAt(RELEASE).fold===0,'wing opening');
const report={status:'NUMERICAL_REFERENCE_PASS',samples,maxLegError,maxWingError,maxContactDrift,minFootHeight,maxRootVelocityJump,maxFootVelocityJump,maxPhaseJump,scope:'Synthetic coordinates; no textured collision, real roof projection or runtime claim.'};
console.log(JSON.stringify(report,null,2));
