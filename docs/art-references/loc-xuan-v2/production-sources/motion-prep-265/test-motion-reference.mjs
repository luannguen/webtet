import assert from 'node:assert/strict';
import {TAU,phaseIntegral,hermite,orbit,flightPath,dragonSpine,birdWing,wingStroke,swallowPose,atmosphereAllowed,sub,len,wrap} from './motion-reference.mjs';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,JSON.stringify({a,b,e}));
const vec=(a,b,e=1e-6)=>near(len(sub(a,b)),0,e);
let samples=0;
const knots=[[0,.4],[1.85,.6],[2.3,1.4],[5.5,1.1],[8,.72]];
near(phaseIntegral([[0,1],[2,3]],2),4);
near(phaseIntegral([[0,1],[2,3]],3),7);
for(let t=.001;t<70;t+=.019){const d=(phaseIntegral(knots,t+.00001)-phaseIntegral(knots,t-.00001))/.00002;assert.ok(d>0&&d<1.401);samples++}
for(const t of [1.85,2.3,5.5,8,30,60]){const eps=1e-6;near(phaseIntegral(knots,t-eps),phaseIntegral(knots,t+eps),3e-6)}
const center=[.40,.76,.08],radii=[.045,.033,.04],period=13;
const path=t=>flightPath(t,[.27,.13,-.6],[.015,.02,0],center,radii,period);
vec(path(8).p,path(8-1e-7).p,1e-6);vec(path(8).v,path(8-1e-7).v,1e-6);
for(let t=8;t<70;t+=.043){vec(path(t).p,path(t+period).p);vec(path(t).v,path(t+period).v);samples++}
const lengths=Array.from({length:18},(_,i)=>.035-i*.0007);
for(let t=0;t<70;t+=.037){const a=dragonSpine({time:t,path,restLengths:lengths,phase:t*.8});vec(a.joints[0],path(t).p);for(let j=0;j<lengths.length;j++)near(len(sub(a.joints[j+1],a.joints[j])),lengths[j]);samples++}
for(const side of [-1,1]){
 const a=birdWing(0,side,1),b=birdWing(1,side,1);a.joints.forEach((p,i)=>vec(p,b.joints[i]));
 let min=Infinity,max=-Infinity;
 for(let i=0;i<=720;i++){const p=i/720;const w=birdWing(p,side,1,.1,.0);for(let j=0;j<3;j++)near(len(sub(w.joints[j+1],w.joints[j])),w.lengths[j]);const y=w.joints.at(-1)[1];min=Math.min(min,y);max=Math.max(max,y);samples++}
 assert.ok(max-min>.55,'wingtip vertical travel');
 const fold=birdWing(.3,side,1,0,1),spread=birdWing(.3,side,1,0,0);assert.ok(Math.abs(fold.joints.at(-1)[2])<Math.abs(spread.joints.at(-1)[2]));
}
for(let i=0;i<5;i++){let prev=swallowPose(0,i);for(let t=.02;t<70;t+=.02){const q=swallowPose(t,i);assert.ok(q.flap>prev.flap);assert.ok(len(sub(q.p,prev.p))<.003);assert.ok(Math.abs(q.amplitude-prev.amplitude)<.09);near(len(q.heading),1);prev=q;samples++}}
const common={screen:[.5,.7],worldY:.2,waterY:0,waterPolygon:[[.2,.5],[.8,.5],[.8,.9],[.2,.9]]};
assert.equal(atmosphereAllowed('ornamental',common),false);
assert.equal(atmosphereAllowed('riverMist',common),true);
assert.equal(atmosphereAllowed('riverMist',{...common,worldY:-.2}),false);
assert.equal(atmosphereAllowed('foreground',common),false);
assert.equal(atmosphereAllowed('foreground',{...common,foregroundMask:true}),true);
assert.equal(atmosphereAllowed('ornamental',{...common,screen:[.1,.4]}),true);
console.log(JSON.stringify({status:'MATH_REFERENCE_PASS',sampledStates:samples,scope:'numeric only, no render or fitted rig'}));
