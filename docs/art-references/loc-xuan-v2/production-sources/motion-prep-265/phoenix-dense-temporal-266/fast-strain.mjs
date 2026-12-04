// ART-08B4b: fast scalar strain reduction, canonical FK sampling unchanged.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
function shape(a,b,c,out){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
 const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u;
 out[0]=Math.hypot(i,j,k)/2;out[1]=Math.hypot(x,y,z);out[2]=Math.hypot(u-x,v-y,w-z);out[3]=Math.hypot(u,v,w);
}
export function fastStrain(bytes,rest,options={keyStride:1,substeps:2}){
 const {g,read}=prepare(bytes,rest),parts=[],seen=new Set(),q=new Float64Array(4);let duplicates=0,degenerate=0,faces=0;
 for(const [ni,n] of g.nodes.entries()){
  if(n.mesh===undefined||n.skin===undefined)continue;
  const mesh=g.meshes[n.mesh];
  for(const [pi,p] of mesh.primitives.entries()){
   must((p.mode??4)===4&&p.indices!==undefined,'topology');
   const a=p.attributes,P=read(a.POSITION),idx=read(p.indices).flat(),unique=[...new Set(idx)],local=new Map(unique.map((v,i)=>[v,i])),ids=[],base=[];
   for(let j=0;j<idx.length;j+=3){
    const t=idx.slice(j,j+3),key=[ni,a.POSITION,a.JOINTS_0,a.WEIGHTS_0,...t.slice().sort((a,b)=>a-b)].join(':');
    if(seen.has(key)){duplicates++;continue;}seen.add(key);
    shape(P[t[0]],P[t[1]],P[t[2]],q);const max=Math.max(q[1],q[2],q[3]);
    if(!Number.isFinite(q[0])||max<=0||q[0]<=1e-8*max*max||Math.min(q[1],q[2],q[3])<=1e-8*max){degenerate++;continue;}
    ids.push(...t.map(i=>local.get(i)));base.push(...q);faces++;
   }
   parts.push({name:mesh.name+':'+pi,vertices:unique.length,ids:Int32Array.from(ids),base:Float64Array.from(base)});
  }
 }
 must(new Set(parts.map(p=>p.name)).size===parts.length,'ambiguous primitive');
 let severe=0,collapse=0,minArea=Infinity,maxArea=0,minEdge=Infinity,maxEdge=0;const poses=[];
 const r=audit(bytes,rest,{...options,onPose(t,groups){
  let s=0,c=0;const map=new Map(groups.map(g=>[g.name,g.points]));
  for(const p of parts){
   const P=map.get(p.name);must(P?.length===p.vertices,'vertex order');
   for(let i=0,j=0;i<p.ids.length;i+=3,j+=4){
    shape(P[p.ids[i]],P[p.ids[i+1]],P[p.ids[i+2]],q);
    const ar=q[0]/p.base[j],a=q[1]/p.base[j+1],b=q[2]/p.base[j+2],d=q[3]/p.base[j+3],lo=Math.min(a,b,d),hi=Math.max(a,b,d);
    if(!Number.isFinite(ar+lo+hi))throw Error('nonfinite ratio');
    s+=+(ar<.5||ar>2||lo<.5||hi>2);c+=+(ar<.05);
    minArea=Math.min(minArea,ar);maxArea=Math.max(maxArea,ar);minEdge=Math.min(minEdge,lo);maxEdge=Math.max(maxEdge,hi);
   }
  }severe+=s;collapse+=c;poses.push({t,severe:s,collapse:c});
 }});
 must(poses.length===r.surfaceSamples&&poses.length>0,'coverage');
 return {samples:poses.length,faces,duplicates,degenerate,faceSamples:poses.length*faces,severe,collapse,minArea,maxArea,minEdge,maxEdge,poses};
}
