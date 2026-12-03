// ART-08B2: bounded, smooth root corrections; preserve bilateral fit and geometry.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {dot,norm,mul,smoother} from '../motion-reference.mjs';
import {selfCollisionAudit,crossingLength} from '../phoenix-self-collision-266/self-collision.mjs';
import {triangleAudit} from '../phoenix-triangle-audit-266/triangle-audit.mjs';
import {makeSilhouetteAudit} from '../phoenix-roof-registration-265/roof-registration.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const axis=(k,a)=>[0,1,2].map(i=>i===k?Math.sin(a/2):0).concat(Math.cos(a/2));
export function patchFold(bytes,rest,p){
 must([p.yaw,p.wingPitch,p.tailPitch].every(v=>Number.isFinite(v)&&Math.abs(v)<=.65),'bounded fold angle');
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),clip=g.animations.at(-1),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),body=ctx.rig.bodyQ;
 let tracks=0;
 for(const ch of clip.channels){
  const name=g.nodes[ch.target.node].name,w=/^WingUpper\.([LR])$/.exec(name),tail=/^Tail[LCR]_0$/.test(name);
  if(!w&&!tail)continue;
  const s=clip.samplers[ch.sampler],a=g.accessors[s.output],v=g.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0),times=ctx.read(s.input).flat(),old=ctx.read(s.output);
  must(ch.target.path==='rotation'&&a.type==='VEC4'&&a.componentType===5126&&!v.byteStride&&a.count===times.length,'track layout');
  let prev=null;
  for(let i=0;i<times.length;i++){
   const t=times[i],gate=1-smoother((t-.70)/.80);
   if(gate===0){must(!prev||dot(prev,old[i])>=0,'quaternion suffix sign');prev=old[i];continue;}
   const world=w?qm(axis(1,(w[1]==='L'?-1:1)*p.yaw*gate),axis(2,p.wingPitch*gate)):axis(2,p.tailPitch*gate);
   const local=qm(qm(inv(body),world),body);let q=norm(qm(local,old[i]));if(prev&&dot(prev,q)<0)q=mul(q,-1);
   q.forEach((x,k)=>dv.setFloat32(o+(i*4+k)*4,x,true));prev=q;
  }tracks++;
 }
 must(tracks===5,'expected five root tracks');return writeGLB(g,bin);
}
export function verifyFold(input,output,rest){
 const a=prepare(input,rest),b=prepare(output,rest),clip=a.g.animations.at(-1),allow=new Uint8Array(a.bin.length),changed=[],unchanged=[];
 must(JSON.stringify(a.g)===JSON.stringify(b.g),'metadata drift');
 for(const ch of clip.channels){
  const n=a.g.nodes[ch.target.node].name,s=clip.samplers[ch.sampler],x=a.g.accessors[s.output],v=a.g.bufferViews[x.bufferView],ok=/^(WingUpper\.[LR]|Tail[LCR]_0)$/.test(n);
  const before=a.read(s.output),after=b.read(s.output),times=a.read(s.input).flat(),same=JSON.stringify(before)===JSON.stringify(after);
  must(same||ok,'unexpected track '+n);(same?unchanged:changed).push(n);
  if(ok){const o=(v.byteOffset||0)+(x.byteOffset||0);allow.fill(1,o,o+x.count*16);must(before.every((q,i)=>times[i]<1.5||q.every((z,k)=>z===after[i][k])),'flight suffix changed');}
 }
 must(a.bin.length===b.bin.length&&a.bin.every((v,i)=>allow[i]||v===b.bin[i]),'binary drift');
 return {changed,unchanged,metadataExact:true,otherBinaryExact:true,flightSuffixExact:true};
}
// Fast search: one representative folded pose, canonical proper-crossing audit.
// Final acceptance uses independent denser time samples and roof geometry.
export function summarize(bytes,rest,options){
 const r=selfCollisionAudit(bytes,rest,options),keyL='tail|wing.L / cross-component',keyR='tail|wing.R / cross-component',leg='leg.L|leg.R / cross-component';
 const poses=r.byPose.map(p=>({t:p.t,pairs:(p.counts[keyL]||0)+(p.counts[keyR]||0),oppositeLeg:p.counts[leg]||0,otherPairs:p.hits-(p.counts[keyL]||0)-(p.counts[keyR]||0)}));
 return {samples:r.samples,peak:Math.max(...poses.map(p=>p.pairs)),total:poses.reduce((a,p)=>a+p.pairs,0),otherTotal:poses.reduce((a,p)=>a+p.otherPairs,0),legPeak:Math.max(...poses.map(p=>p.oppositeLeg)),poses};
}
export function roofCheck(bytes,rest,fit,options){
 const a=triangleAudit(bytes,rest,fit,options),views=['center','left','right','elevated'].map(n=>makeSilhouetteAudit(fit,1440,900,n));
 const m=audit(bytes,rest,{...options,onPose(t,g){for(const v of views)v.visit(t,g);}});
 return {samples:a.samples,plantedHitGroups:Object.keys(a.groups).filter(k=>a.groups[k].plantedHitSamples),postReleaseHitGroups:a.postReleaseHitGroups,maxAngleStep:m.maxAngleStep,nonLegOverlap:views.map(v=>({preset:v.stats.preset,samples:v.stats.nonLegOverlapSamples,maxPx:v.stats.maxNonLegOverlapPx}))};
}
export const GRID=[{yaw:0,wingPitch:0,tailPitch:0},{yaw:.25,wingPitch:0,tailPitch:0},{yaw:.5,wingPitch:0,tailPitch:0},{yaw:.5,wingPitch:.25,tailPitch:-.2},{yaw:.5,wingPitch:-.2,tailPitch:.25},{yaw:0,wingPitch:.45,tailPitch:-.35},{yaw:0,wingPitch:-.35,tailPitch:.45},{yaw:.65,wingPitch:.4,tailPitch:-.4}];
export function screenFold(bytes,rest,fit,grid=GRID){
 const options={keyStride:240,timeRange:[0,0]},baseline=summarize(bytes,rest,options),trials=[];
 for(const p of grid){const b=Object.values(p).every(v=>v===0)?bytes:patchFold(bytes,rest,p),s=summarize(b,rest,options),roof=roofCheck(b,rest,fit,options);
 const eligible=roof.plantedHitGroups.length===0&&roof.nonLegOverlap.every(v=>!v.samples)&&s.legPeak===0&&s.otherTotal<=baseline.otherTotal*1.05;
 trials.push({p,peak:s.peak,total:s.total,otherTotal:s.otherTotal,roof,eligible});}
 return {baseline,trials,ranked:trials.filter(t=>t.eligible).sort((a,b)=>a.total-b.total||a.otherTotal-b.otherTotal)};
}
