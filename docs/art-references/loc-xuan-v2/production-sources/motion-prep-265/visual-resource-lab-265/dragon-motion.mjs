import {solveRestSpine} from '../dragon-fitted-reference.mjs';

// ART-08C5 — delayed head-to-tail wave, fixed segment lengths, shared lab clock.
export function travelingWave(u,phase,amp){
 const lag=0.62*u+0.46*u*u;
 const envelope=0.14+0.86*Math.pow(u,0.85)+0.55*Math.pow(u,4);
 return amp*envelope*(Math.sin(2*Math.PI*(phase-lag)) + 0.12*u*u*Math.sin(4*Math.PI*(phase-lag-0.12)));
}

const TAU=2*Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

function sampleChain(c,u){
 u=Math.max(0,Math.min(1,u));
 let j=0;
 while(j<c.lengths.length-1&&u>c.arc[j+1])j++;
 const s=(u-c.arc[j])/(c.arc[j+1]-c.arc[j]),a=c.points[j],b=c.points[j+1];
 const left=j===0?c.angles[j]:c.angles[j-1]+0.5*angleDiff(c.angles[j-1],c.angles[j]);
 const right=j===c.angles.length-1?c.angles[j]:c.angles[j]+0.5*angleDiff(c.angles[j],c.angles[j+1]);
 return {p:[lerp(a[0],b[0],s),lerp(a[1],b[1],s)],angle:left+angleDiff(left,right)*s};
}

function xform(q,a,b){
 const d=angleDiff(a.angle,b.angle),co=Math.cos(d),si=Math.sin(d),x=q[0]-a.p[0],y=q[1]-a.p[1];
 return [b.p[0]+x*co-y*si,b.p[1]+x*si+y*co];
}

// Secondary lag parameters for the 6 calibrated anchors:
// [headCore, rearManeSoft, frontLeftLimb, frontRightLimb, hindLeftLimb, hindRightLimb]
// Calibrated baseline angles; sampled triangle checks are reported separately.
const SECONDARY_SWAY=[
 {amp:0.015,lag:0.02}, // headCore: subtle head lead counter-bob
 {amp:0.085,lag:0.12}, // rearManeSoft: trailing mane wave
 {amp:0.105,lag:0.20}, // frontLeftLimb: forelimb trail
 {amp:0.095,lag:0.27}, // frontRightLimb: opposite-phase forelimb
 {amp:0.115,lag:0.48}, // hindLeftLimb: hindlimb trail
 {amp:0.105,lag:0.56}, // hindRightLimb: opposite-phase hindlimb
];

export function deformDragonWithSecondary(mesh,spine,phase,amplitudeRad,variant='inertial266'){
 const candidate=variant==='inertial266';
 const {rest,moved}=solveRestSpine(spine,phase,amplitudeRad,candidate?travelingWave:null);
 const ampScale=amplitudeRad/0.16;
 const rigid=mesh.anchors.map((a,idx)=>{
  const r=sampleChain(rest,a.u),m=sampleChain(moved,a.u),pivot=[a.x,a.y];
  const sw=SECONDARY_SWAY[idx];
  const lag=candidate?0.62*a.u+0.46*a.u*a.u+0.06+idx*0.027:sw.lag;
  const extra=sw.amp*ampScale*Math.sin(TAU*(phase-lag));
  return {r:{p:pivot,angle:r.angle},m:{p:xform(pivot,r,m),angle:m.angle+extra}};
 });
 const out=[];
 for(let i=0;i<mesh.verts.length;i+=12){
  const v=mesh.verts.slice(i,i+12),q=[v[0]*1200,v[1]*645],ws=v.slice(5,11),sum=ws.reduce((a,b)=>a+b,0),wsp=Math.max(0,1-sum),den=wsp+sum;
  const sp=xform(q,sampleChain(rest,v[3]),sampleChain(moved,v[3]));
  let x=wsp*sp[0],y=wsp*sp[1];
  ws.forEach((w,j)=>{if(w){const z=xform(q,rigid[j].r,rigid[j].m);x+=w*z[0];y+=w*z[1];}});
  let px=x/den,py=y/den;
  // Gentle wind flutter on forward whiskers/antlers past headCore (nx > 0.85, wHead > 0.5).
  if(v[0]>0.85&&ws[0]>0.5){
   const tip=Math.min(1,(v[0]-0.85)/0.14);
   const flutter=4.8*tip*tip*ampScale*Math.sin(TAU*((candidate?phase*2:phase*1.5)-0.08-0.18*tip)+v[1]*4.0);
   py+=flutter;
   px-=Math.abs(flutter)*0.18;
  }
  out.push([px,py]);
 }
 return {vertices:out,spine:moved.points};
}

