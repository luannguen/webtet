// Pure mathematical reference, not a production rig or a physical flight simulator.
export const TAU=2*Math.PI;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const mul=(a,s)=>a.map(x=>x*s);
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const len=a=>Math.hypot(...a);
export const norm=(a,f=[1,0,0])=>len(a)>1e-10?mul(a,1/len(a)):f.slice();
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const smoother=t=>{t=clamp(t);return t*t*t*(t*(6*t-15)+10)};
export const wrap=(x,p=1)=>((x%p)+p)%p;
// Frequency schedule knots [seconds, cycles/second], linear interpolation.
// Integrate exactly, not time*instantaneous frequency. Clock is unwrapped active elapsed time.
export function phaseIntegral(knots,t,phase0=0){
 if(knots.length===0||knots[0][0]!==0||!Number.isFinite(t)||t<0)throw Error('bad time/frequency schedule');
 let total=phase0;
 for(let i=0;i<knots.length;i++){
  const [a,fa]=knots[i]; if(!Number.isFinite(fa)||fa<0)throw Error('bad frequency');
  if(i===knots.length-1){return total+Math.max(0,t-a)*fa}
  const [b,fb]=knots[i+1]; if(!(b>a)||!Number.isFinite(fb)||fb<0)throw Error('bad knot');
  const dt=clamp(t-a,0,b-a);
  total+=fa*dt+0.5*(fb-fa)/(b-a)*dt*dt;
  if(t<b)return total;
 }
 return total;
}
// cubic Hermite, positions in common scene units, endpoint velocities per second.
export function hermite(p0,p1,v0,v1,duration,t){
 if(!(duration>0))throw Error('duration');
 const u=clamp(t/duration),u2=u*u,u3=u2*u;
 const p=p0.map((x,i)=>(2*u3-3*u2+1)*x+(u3-2*u2+u)*duration*v0[i]+(-2*u3+3*u2)*p1[i]+(u3-u2)*duration*v1[i]);
 const v=p0.map((x,i)=>((6*u2-6*u)*x+(3*u2-4*u+1)*duration*v0[i]+(-6*u2+6*u)*p1[i]+(3*u2-2*u)*duration*v1[i])/duration);
 return {p,v};
}
// Closed curve with analytic velocity and acceleration, no modulo discontinuity.
export function orbit(t,center,radii,period,phase=0){
 const w=TAU/period, a=w*t+phase, c=Math.cos(a),s=Math.sin(a);
 return {p:add(center,[radii[0]*c,radii[1]*s,radii[2]*Math.sin(a+0.65)]),
 v:[-radii[0]*w*s,radii[1]*w*c,radii[2]*w*Math.cos(a+0.65)],
 a:[-radii[0]*w*w*c,-radii[1]*w*w*s,-radii[2]*w*w*Math.sin(a+0.65)]};
}
// Entrance ends exactly on the ambient path with matched velocity.
export function flightPath(t,start,launchVelocity,center,radii,period,duration=8,phase=0){
 if(t>=duration)return orbit(t-duration,center,radii,period,phase);
 const end=orbit(0,center,radii,period,phase);
 return hermite(start,end.p,launchVelocity,end.v,duration,t);
}
// dragon: reconstruct an inextensible chain from head backward, using moving head trajectory
// sampled at delayed times as guide, plus a traveling bend. This is a reference solver,
// not fitted to existing artwork. Head and body bone orientations must be bound to real UV/skin data.
export function dragonSpine({time,path,restLengths,phase,amplitude=0.20,lagPerBone=0.12,up=[0,1,0]}){
 const head=path(time); let prev=norm(head.v,[1,0,0]); const joints=[head.p.slice()],tangents=[];
 const total=restLengths.reduce((s,x)=>s+x,0); if(!(total>0))throw Error('lengths');
 let distance=0;
 for(let i=0;i<restLengths.length;i++){
  const length=restLengths[i]; if(!(length>0))throw Error('bone length');
  distance+=length;const u=distance/total;
  const sample=path(Math.max(0,time-lagPerBone*(i+1)));
  const guide=norm(sample.v,prev);
  const side=norm(cross(up,guide),[0,0,1]);
  const normal=norm(cross(guide,side),up);
  const wave=amplitude*(0.35+0.65*u)*Math.sin(TAU*(phase-1.35*u));
  const dir=norm(add(add(mul(guide,0.8),mul(prev,0.2)),add(mul(normal,wave),mul(side,0.32*wave))),prev);
  joints.push(sub(joints.at(-1),mul(dir,length)));tangents.push(dir);prev=dir;
 }
 return {joints,tangents};
}
// Bird reference coordinate system: x forward, y up, z to bird's right.
// A smooth asymmetric wing cycle: quick power stroke, slower recovery, no angle jump at seam.
export function wingStroke(phase){
 const p=wrap(phase),knots=[[0,1],[.16,.82],[.43,-1],[.61,-.72],[.83,.35],[1,1]];
 for(let i=0;i<knots.length-1;i++){const [a,x]=knots[i],[b,y]=knots[i+1];if(p<=b)return mix(x,y,smooth((p-a)/(b-a)))}
 return 1;
}
export function birdWing(phase,side,span,bank=0,fold=0){
 if(side!==1&&side!==-1)throw Error('side');
 const p=phase+(side===-1?-.035:0), stroke=wingStroke(p),recovery=(1+Math.sin(TAU*(p-.68)))/2;
 const f=clamp(fold);
 const shoulder=[0,0,side*span*.075],joints=[shoulder];
 // Cumulative angle on each span segment, independently swept during recovery.
 const elev=[.95*stroke+bank*side,.95*stroke+.37*wingStroke(p-.07)+bank*side,.95*stroke+.37*wingStroke(p-.07)+.25*wingStroke(p-.13)+bank*side];
 const sweep=[.10+.28*recovery,.20+.45*recovery,.28+.52*recovery];
 const lengths=[.36,.34,.30].map(x=>span*.5*x);
 for(let i=0;i<3;i++){
  const angle=mix(elev[i],-.58,f),sw=mix(sweep[i],1.42,f);
  const dir=[-Math.sin(sw)*Math.cos(angle),Math.sin(angle),side*Math.cos(sw)*Math.cos(angle)];
  joints.push(add(joints.at(-1),mul(dir,lengths[i])));
 }
 return {joints,lengths,stroke,bodyLift:.024*span*Math.sin(TAU*(phase-.43)),tailFlex:.18*Math.sin(TAU*(phase-.22))};
}
// deterministic closed flock path; distinct phase and continuous bank. Actual camera projection
// and safe-area avoidance must be handled by adapter, not visibility popping.
export function swallowPose(t,index,center=[.72,.32,0]){
 const period=11+index*1.7,phase=index*1.93;
 const q=orbit(t,center,[.12+index*.008,.065,.10],period,phase);
 const speed=len(q.v);
 const curvature=norm(cross(q.v,q.a),[0,0,1]);
 const bank=clamp(Math.atan2(len(cross(q.v,q.a)),Math.max(1e-8,speed*speed))*Math.sign(curvature[2]),-.30,.30);
 // Phase integral of smooth varying frequency f=base+0.28*cos(wt+offset).
 const w=TAU/period,base=3.1+index*.17;
 const flap=t*base+.28*(Math.sin(w*t+phase)-Math.sin(phase))/w+index*.23;
 const glide=.5+.5*Math.sin(TAU*t/(3.7+index*.4)+phase);
 const envelope=1-.92*smoother((glide-.67)/.28);
 return {...q,heading:norm(q.v),bank,flap,amplitude:envelope};
}
export function pointInPolygon(p,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
 }
 return inside;
}
// Semantic depth decision; projected mask must come from real renderer/scene, not this toy test polygon.
export function atmosphereAllowed(kind,{screen,worldY,waterY,waterPolygon,foregroundMask=false}){
 const onWater=pointInPolygon(screen,waterPolygon);
 switch(kind){
 case 'ornamental':return !onWater&&worldY>waterY;
 case 'riverMist':return worldY>waterY+.02&&worldY<waterY+.35;
 case 'mountainFog':return worldY>waterY+.35&&!onWater;
 case 'foreground':return foregroundMask===true;
 default:return false;
 }
}
