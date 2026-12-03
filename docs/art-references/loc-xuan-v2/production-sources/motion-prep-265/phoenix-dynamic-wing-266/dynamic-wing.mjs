// ART-03E: curved feather blades and delayed span-wise wing articulation.
// Prep only; preserve all non-wing animation tracks and original UV/skin bindings.
import {add,sub,mul,dot,len,norm,cross,smoother} from '../motion-reference.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {makeSilhouetteAudit,modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const mix=(a,b,u)=>add(mul(a,1-u),mul(b,u));
function slerp(a,b,u){let d=dot(a,b);if(d<0){b=mul(b,-1);d=-d;}d=Math.min(1,d);if(d>.9995)return norm(mix(a,b,u));const th=Math.acos(d);return add(mul(a,Math.sin((1-u)*th)/Math.sin(th)),mul(b,Math.sin(u*th)/Math.sin(th)));}
export const OPTIONS=Object.freeze([{curl:.035,lag:.035},{curl:.065,lag:.055},{curl:.095,lag:.075}].map(Object.freeze));
export function shapeWings(bytes,rest,options){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),mesh=g.meshes.find(x=>x.name==='PhoenixMesh'),p=mesh.primitives.find(x=>g.materials[x.material].name==='M_PhoenixWingFeather'),a=p.attributes,skin=g.skins[0];
 const P=ctx.read(a.POSITION),N=ctx.read(a.NORMAL),U=ctx.read(a.TEXCOORD_0),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),I=ctx.read(p.indices).flat(),parents=P.map((_,i)=>i);
 function root(i){while(parents[i]!==i)i=parents[i];return i;}
 for(let i=0;i<I.length;i+=3){parents[root(I[i+1])]=root(I[i]);parents[root(I[i+2])]=root(I[i]);}
 const groups=new Map();P.forEach((_,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);});
 const pos=P.map(v=>v.slice()),avg=ids=>mul(ids.reduce((s,i)=>add(s,P[i]),[0,0,0]),1/ids.length),counts={},metrics=[];
 for(const ids of groups.values()){
  // The material also contains torso coverts. Only exclusively wing-weighted
  // components are eligible. No assumption based solely on component size.
  const influence=new Map();
  for(const i of ids)for(let k=0;k<4;k++)if(W[i][k]>0){const name=g.nodes[skin.joints[J[i][k]]].name;influence.set(name,(influence.get(name)||0)+W[i][k]);}
  const wing=[...influence].filter(([n])=>/^Wing(Upper|Fore|Tip)\.[LR]$/.test(n)).reduce((s,[,v])=>s+v,0);
  if(wing<ids.length*.95){counts.skipped=(counts.skipped||0)+1;continue;}
  const lo=Math.min(...ids.map(i=>U[i][1])),hi=Math.max(...ids.map(i=>U[i][1]));
  must(hi-lo>.9,'uv blade span');
  const e0=avg(ids.filter(i=>Math.abs(U[i][1]-lo)<1e-5)),e1=avg(ids.filter(i=>Math.abs(U[i][1]-hi)<1e-5));
  // Determine root by proximity to the weighted wing joint origins, not UV convention.
  const joints=[...influence].filter(([n])=>/^Wing/.test(n)).map(([n,w])=>({p:ctx.bind.get(g.nodes.findIndex(node=>node.name===n)).p,w}));
  const distance=p=>joints.reduce((s,j)=>s+j.w*len(sub(p,j.p)),0)/wing;
  const reverse=distance(e1)<distance(e0),base=reverse?e1:e0,tip=reverse?e0:e1,L=len(sub(tip,base));
  must(L>1e-6,'degenerate blade');
  const tangent=norm(sub(tip,base)),normal=norm(sub([0,1,0],mul(tangent,tangent[1])),[1,0,0]);
  let maxDelta=0;
  for(const i of ids){const t=reverse?(hi-U[i][1])/(hi-lo):(U[i][1]-lo)/(hi-lo),d=mul(normal,-options.curl*L*t*t);pos[i]=add(P[i],d);maxDelta=Math.max(maxDelta,len(d));}
  metrics.push({vertices:ids.length,rootUV:reverse?hi:lo,length:L,maxDelta});counts.curved=(counts.curved||0)+1;
 }
 const accum=pos.map(()=>[0,0,0]);let minAreaRatio=Infinity,maxAreaRatio=0;
 for(let i=0;i<I.length;i+=3){const [a,b,c]=I.slice(i,i+3),old=cross(sub(P[b],P[a]),sub(P[c],P[a])),n=cross(sub(pos[b],pos[a]),sub(pos[c],pos[a])),ratio=len(n)/len(old);must(Number.isFinite(ratio)&&ratio>.4&&dot(old,n)>0,'blade triangle regression');minAreaRatio=Math.min(minAreaRatio,ratio);maxAreaRatio=Math.max(maxAreaRatio,ratio);for(const j of [a,b,c])accum[j]=add(accum[j],n);}
 const changed=new Set();for(let i=0;i<P.length;i++)if(len(sub(P[i],pos[i]))>1e-10)changed.add(i);
 const normals=N.map((n,i)=>changed.has(i)?norm(accum[i],n):n);
 const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 function write(index,rows){const a=g.accessors[index],v=g.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12;must(a.componentType===5126&&a.type==='VEC3','layout');rows.forEach((r,i)=>r.forEach((x,k)=>dv.setFloat32(o+i*stride+k*4,x,true)));}
 write(a.POSITION,pos);write(a.NORMAL,normals);
 const pa=g.accessors[a.POSITION];pa.min=[0,1,2].map(k=>Math.min(...pos.map(v=>Math.fround(v[k]))));pa.max=[0,1,2].map(k=>Math.max(...pos.map(v=>Math.fround(v[k]))));
 return {bytes:writeGLB(g,bin),geometry:{components:groups.size,counts,vertices:P.length,triangles:I.length/3,changedVertices:changed.size,minAreaRatio,maxAreaRatio,maxDelta:Math.max(...metrics.map(m=>m.maxDelta)),metrics}};
}
export function animateWings(bytes,rest,options){
 const shape=shapeWings(bytes,rest,options),{g,bin}=readGLB(shape.bytes),ctx=prepare(shape.bytes,rest),clip=g.animations.at(-1),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);let tracks=0;
 for(const ch of clip.channels){
  const name=g.nodes[ch.target.node].name,match=/^Wing(Fore|Tip)\.[LR]$/.exec(name);if(!match)continue;
  const s=clip.samplers[ch.sampler],a=g.accessors[s.output],v=g.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0),times=ctx.read(s.input).flat(),old=ctx.read(s.output);
  must(a.componentType===5126&&a.type==='VEC4'&&!v.byteStride,'rotation layout');
  const factor=match[1]==='Tip'?1:.55;let prev;
  for(let i=0;i<times.length;i++){
   const t=times[i],gate=smoother((t-.75)/.55)*(1-smoother((t-6.7)/1.3)),delay=options.lag*factor*gate;
   const j=Math.max(0,Math.min(times.length-1,(t-delay)*240)),k=Math.floor(j),u=j-k;
   let q=k===times.length-1?old[k]:slerp(norm(old[k]),norm(old[k+1]),u);
   q=norm(q);if(prev&&dot(prev,q)<0)q=mul(q,-1);q.forEach((x,k)=>dv.setFloat32(offset+(i*4+k)*4,x,true));prev=q;
  }tracks++;
 }
 must(tracks===4,'four distal tracks');
 return {...shape,bytes:writeGLB(g,bin),tracks};
}
export function checkWing(bytes,rest,fit,{keyStride=24,timeRange=null}={}){
 const views=['center','left','right','elevated'].map(p=>makeSilhouetteAudit(fit,1440,900,p)),solid=buildRidgeSolid(fit);
 let inside=0,swept=0,prev=null;
 const a=audit(bytes,rest,{keyStride,timeRange,onPose(t,groups){
  for(const v of views)v.visit(t,groups);
  const wing=groups.find(g=>g.name==='PhoenixMesh:0');must(wing,'wing group');const points=wing.points.map(p=>modelToWorld(fit,p));
  if(points.some(p=>solid.contains(p)))inside++;
  if(prev&&points.some((p,i)=>solid.intersectSegment(prev[i],p).length))swept++;
  prev=points;
 }});
 return {samples:a.surfaceSamples,proxyRoofHits:a.roofHitSamples,wingInsideSamples:inside,wingSweptSamples:swept,maxAngleStep:a.maxAngleStep,views:views.map(v=>({preset:v.stats.preset,nonLegOverlap:v.stats.nonLegOverlapSamples,wing:v.stats.byGroup['PhoenixMesh:0']??null}))};
}
