// ART-08B3a: localize deformation and crossings before changing skin weights.
// Reference is the unskinned POSITION triangle, not the first animated pose.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {selfCollisionAudit,selfTest as collisionSelfTest} from '../phoenix-self-collision-266/self-collision.mjs';
const must=(x,m)=>{if(!x)throw Error(m)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const len=a=>Math.hypot(...a);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function shape(p){
 const edges=[len(sub(p[0],p[1])),len(sub(p[1],p[2])),len(sub(p[2],p[0]))];
 return {edges,area:len(cross(sub(p[1],p[0]),sub(p[2],p[0])))/2};
}
export function ratios(base,posed){
 const s=shape(posed),e=s.edges.map((v,i)=>v/base.edges[i]);
 return {area:s.area/base.area,minEdge:Math.min(...e),maxEdge:Math.max(...e)};
}
export function deformationSelfTest(){
 const a=[[0,0,0],[1,0,0],[0,1,0]],b=shape(a);
 const rigid=ratios(b,a.map(([x,y,z])=>[-y+3,x+5,z-2])),stretch=ratios(b,a.map(p=>p.map(x=>x*2))),collapse=ratios(b,[[0,0,0],[1,0,0],[.5,0,0]]);
 must(rigid.area===1&&rigid.minEdge===1&&rigid.maxEdge===1,'rigid');
 must(stretch.area===4&&stretch.minEdge===2&&stretch.maxEdge===2,'stretch');
 must(collapse.area===0,'collapse');
 return {rigid,stretch,collapse,collision:collisionSelfTest()};
}
function topology(bytes,rest){
 const {g,read}=prepare(bytes,rest),parts=[],seen=new Set();let duplicateFaces=0,degenerateRest=0;
 for(const [ni,n] of g.nodes.entries()){
  if(n.mesh===undefined||n.skin===undefined)continue;
  const mesh=g.meshes[n.mesh],skin=g.skins[n.skin];
  for(const [pi,p] of mesh.primitives.entries()){
   must((p.mode??4)===4&&p.indices!==undefined,'triangles');
   const a=p.attributes,P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),idx=read(p.indices).flat(),unique=[...new Set(idx)],local=new Map(unique.map((v,i)=>[v,i])),faces=[];
   must(idx.length%3===0,'index count');
   for(let j=0;j<idx.length;j+=3){
    const ids=idx.slice(j,j+3),key=[ni,a.POSITION,a.JOINTS_0,a.WEIGHTS_0,...ids.slice().sort((a,b)=>a-b)].join(':');
    if(seen.has(key)){duplicateFaces++;continue;}seen.add(key);
    const base=shape(ids.map(i=>P[i])),max=Math.max(...base.edges);
    if(!Number.isFinite(base.area)||max<=0||base.area<=1e-8*max*max||Math.min(...base.edges)<=1e-8*max){degenerateRest++;continue;}
    const bones=new Map();
    for(const i of ids)for(let k=0;k<4;k++)if(W[i][k]>1e-6){const bone=g.nodes[skin.joints[J[i][k]]].name;bones.set(bone,(bones.get(bone)||0)+W[i][k]);}
    const order=[...bones].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    faces.push({ids,local:ids.map(i=>local.get(i)),base,bone:order[0]?.[0]??'unknown',mixed:bones.size>1});
   }
   parts.push({name:mesh.name+':'+pi,unique,faces});
  }
 }
 must(new Set(parts.map(p=>p.name)).size===parts.length,'ambiguous primitive name');
 return {parts,duplicateFaces,degenerateRest};
}
export function deformationAudit(bytes,rest,options={keyStride:48}){
 const top=topology(bytes,rest),byBone={},byPrimitive={},poses=[],persistent=new Set(),firstSevere=new Set();let faceSamples=0;
 const thresholds={areaLow:.5,areaHigh:2,edgeLow:.5,edgeHigh:2,nearCollapse:.05};
 function update(out,key,r,t,f,part,severe){
  const z=out[key]??={faceSamples:0,severeSamples:0,mixedSevere:0,nearCollapse:0,minArea:Infinity,maxArea:0,minEdge:Infinity,maxEdge:0,worst:null,score:0};
  z.faceSamples++;z.severeSamples+=+severe;z.mixedSevere+=+(severe&&f.mixed);z.nearCollapse+=+(r.area<thresholds.nearCollapse);
  z.minArea=Math.min(z.minArea,r.area);z.maxArea=Math.max(z.maxArea,r.area);z.minEdge=Math.min(z.minEdge,r.minEdge);z.maxEdge=Math.max(z.maxEdge,r.maxEdge);
  const score=Math.max(r.area,1/Math.max(r.area,1e-12),r.maxEdge,1/Math.max(r.minEdge,1e-12));
  if(score>z.score){z.score=score;z.worst={t,primitive:part.name,indices:f.ids,bone:f.bone,mixed:f.mixed,...r};}
 }
 const a=audit(bytes,rest,{...options,onPose(t,groups){
  const map=new Map(groups.map(x=>[x.name,x.points]));let severe=0,novel=0,nearCollapse=0;
  for(const part of top.parts){
   const points=map.get(part.name);must(points?.length===part.unique.length,'vertex order');
   for(const f of part.faces){
    const r=ratios(f.base,f.local.map(i=>points[i]));must(Object.values(r).every(Number.isFinite),'nonfinite ratio');
    const s=r.area<thresholds.areaLow||r.area>thresholds.areaHigh||r.minEdge<thresholds.edgeLow||r.maxEdge>thresholds.edgeHigh;
    const key=part.name+':'+f.ids.join(',');faceSamples++;
    if(s){severe++;if(!poses.length)firstSevere.add(key);if(!firstSevere.has(key))novel++;persistent.add(key);}
    nearCollapse+=+(r.area<thresholds.nearCollapse);
    update(byBone,f.bone,r,t,f,part,s);update(byPrimitive,part.name,r,t,f,part,s);
   }
  }
  poses.push({t,severe,novelComparedToFirst:novel,nearCollapse});
 }});
 must(poses.length===a.surfaceSamples&&poses.length>0,'sample count');
 return {samples:poses.length,uniqueRestFaces:top.parts.reduce((n,p)=>n+p.faces.length,0),duplicateFaces:top.duplicateFaces,degenerateRest:top.degenerateRest,faceSamples,thresholds,firstSevereFaces:firstSevere.size,everSevereFaces:persistent.size,byBone,byPrimitive,poses,scope:'Sampled area and edge strain versus bind geometry. Thresholds are candidate diagnostics, not visual approval. No normal inversion, coplanar collision, CCD or actual WebGL skin validation.'};
}
export function crossingSummary(bytes,rest,options={keyStride:120}){
 const a=selfCollisionAudit(bytes,rest,options);
 return {samples:a.samples,firstPosePairs:a.firstPosePairs,peakPairs:a.peakPairs,regions:a.byRegion,poses:a.byPose,scope:a.scope};
}
