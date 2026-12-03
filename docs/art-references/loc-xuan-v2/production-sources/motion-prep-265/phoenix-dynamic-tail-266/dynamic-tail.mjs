// ART-03D: seven ribbon shape and deterministic delayed tail response.
// Preserve the selected ART-03C legs and all non-tail tracks.
import {mul,dot,norm,smoother,phaseIntegral} from '../motion-reference.mjs';
import {rootAt,RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {remodelTail} from '../phoenix-tail-art-266/remodel-tail.mjs';
import {makeSilhouetteAudit,modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const Z=a=>[0,0,Math.sin(a/2),Math.cos(a/2)],Y=a=>[0,Math.sin(a/2),0,Math.cos(a/2)];
const schedule=[[0,.30],[.65,.45],[1.15,1.45],[2.3,1.25],[4.5,.72],[8,.52]];
export const OPTIONS=Object.freeze([
 {lengthGain:.18,spread:.12,widthGain:.82,perchBias:.14,flex:.10},
 {lengthGain:.28,spread:.16,widthGain:.74,perchBias:.24,flex:.12},
 {lengthGain:.38,spread:.18,widthGain:.68,perchBias:.34,flex:.14}
].map(Object.freeze));
export function secondary(t,chain,segment,o){
 const gate=smoother((t-RELEASE)/.65),end=1-smoother((t-6.7)/1.3);
 const lag=.045+.085*segment+.025*chain,u=Math.max(0,t-lag),phase=phaseIntegral(schedule,u,.07);
 let accel=0;
 for(let k=0;k<5;k++){
  const s=Math.max(0,u-k*.045),a=Math.max(0,s-.025),b=s+.025;
  accel+=(rootAt(b).v[1]-rootAt(a).v[1])/(b-a)*[.12,.24,.28,.24,.12][k];
 }
 const lift=o.perchBias*(1-smoother((t-RELEASE)/1.6))*(segment===0?1:0);
 const flex=o.flex*gate*end*(.38+.31*segment);
 return {pitch:lift+flex*(.65*Math.sin(2*Math.PI*(phase-.12*segment-.10*chain))-.35*Math.tanh(accel/2)),yaw:flex*.5*Math.sin(2*Math.PI*(phase-.19*segment+.13*chain))};
}
export function deformTail(bytes,rest,o){
 const shape=remodelTail(bytes,{lengthGain:o.lengthGain,spread:o.spread,widthGain:o.widthGain,reweight:false});
 const {g,bin}=readGLB(shape.bytes),ctx=prepare(shape.bytes,rest),clip=g.animations.at(-1),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),changed=[];
 for(const ch of clip.channels){
  const name=g.nodes[ch.target.node].name,match=/^Tail([LCR])_([012])$/.exec(name);if(!match)continue;
  must(ch.target.path==='rotation','tail track path');
  const s=clip.samplers[ch.sampler],a=g.accessors[s.output],v=g.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0);
  must(a.componentType===5126&&a.type==='VEC4'&&!v.byteStride,'tail layout');
  const times=ctx.read(s.input).flat(),old=ctx.read(s.output),chain='RCL'.indexOf(match[1]),segment=Number(match[2]);let prev;
  for(let i=0;i<times.length;i++){
   const f=secondary(times[i],chain,segment,o),q=norm(qm(qm(Y(f.yaw),Z(f.pitch)),old[i])),value=prev&&dot(prev,q)<0?mul(q,-1):q;
   value.forEach((x,k)=>dv.setFloat32(offset+(i*4+k)*4,x,true));prev=value;
  }
  changed.push(name);
 }
 must(changed.length===9,'nine tail tracks');
 return {bytes:writeGLB(g,bin),geometry:shape.metrics,changed};
}
export function checkTail(bytes,rest,fit,{keyStride=24,timeRange=null}={}){
 const views=['center','left','right','elevated'].map(p=>makeSilhouetteAudit(fit,1440,900,p)),solid=buildRidgeSolid(fit);
 let inside=0,swept=0,prev=null,minGap=Infinity;
 const a=audit(bytes,rest,{keyStride,timeRange,onPose(t,groups){
  for(const v of views)v.visit(t,groups);
  const tail=groups.find(g=>g.name==='PhoenixMesh:1');must(tail,'tail group');const points=tail.points.map(p=>modelToWorld(fit,p));
  if(points.some(p=>solid.contains(p)))inside++;
  if(prev&&points.some((p,i)=>solid.intersectSegment(prev[i],p).length))swept++;
  for(const p of points){const gap=solid.verticalClearance(p);if(gap!==null)minGap=Math.min(minGap,gap);}
  prev=points;
 }});
 return {samples:a.surfaceSamples,proxyRoofHits:a.roofHitSamples,tailMinPlaneClearance:a.tailMinClearance,tailInsideSamples:inside,tailSweptSamples:swept,minVerticalGap:Number.isFinite(minGap)?minGap:null,maxAngleStep:a.maxAngleStep,views:views.map(v=>({preset:v.stats.preset,nonLegOverlap:v.stats.nonLegOverlapSamples,tail:v.stats.byGroup['PhoenixMesh:1']??null}))};
}
export function selectTail(bytes,rest,fit){
 const baseline=checkTail(bytes,rest,fit),trials=[];let selected=null;
 for(const options of OPTIONS){const c=deformTail(bytes,rest,options),qa=checkTail(c.bytes,rest,fit);
  const eligible=qa.proxyRoofHits===0&&qa.tailInsideSamples===0&&qa.tailSweptSamples===0&&qa.views.every(v=>v.nonLegOverlap===0)&&qa.maxAngleStep<.12;
  const trial={options,qa,eligible,arcGain:c.geometry.featherMetrics.map(v=>v.newArc/v.originalArc-1)};
  trials.push(trial);if(eligible)selected={trial,c};
 }
 return {baseline,trials,selected:selected?.trial??null,candidate:selected?.c??null};
}
