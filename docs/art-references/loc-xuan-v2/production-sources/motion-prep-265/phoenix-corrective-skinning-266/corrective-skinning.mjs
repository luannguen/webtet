// ART-08B3b: correct abrupt body/tail weights, leave mesh and tracks unchanged.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {smoother} from '../motion-reference.mjs';
import {deformationAudit} from '../phoenix-feather-deformation-266/deformation-audit.mjs';
const must=(v,m)=>{if(!v)throw Error(m)};
export function patchSkin(bytes,rest,p){
 must(Number.isFinite(p.start)&&Number.isFinite(p.end)&&p.start>=.25&&p.end<=1.2&&p.end-p.start>=.1,'collar limits');
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),node=g.nodes.find(n=>n.mesh!==undefined&&g.meshes[n.mesh].name==='PhoenixMesh'),skin=g.skins[node.skin],body=skin.joints.findIndex(i=>g.nodes[i].name==='Body'),tail=new Set(skin.joints.map((i,k)=>/^Tail[LCR]_0$/.test(g.nodes[i].name)?k:-1).filter(i=>i>=0)),visited=new Set(),spans=[],modified=[];
 must(body>=0&&tail.size===3,'rig');
 const offset=(a,i,k,size)=>{const v=g.bufferViews[a.bufferView];return (v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||4*size)+k*size};
 for(const [pi,prim] of g.meshes[node.mesh].primitives.entries()){
  if(pi>2)continue;
  const a=prim.attributes;if(visited.has(a.WEIGHTS_0))continue;visited.add(a.WEIGHTS_0);
  const P=ctx.read(a.POSITION),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),ja=g.accessors[a.JOINTS_0],wa=g.accessors[a.WEIGHTS_0],size=ja.componentType===5121?1:ja.componentType===5123?2:0;
  must(size&&wa.componentType===5126&&!ja.normalized&&!wa.normalized&&ja.type==='VEC4'&&wa.type==='VEC4','layout');
  for(let i=0;i<P.length;i++){
   const active=J[i].map((id,k)=>({id,w:W[i][k]})).filter(x=>x.w>0);
   if(!active.some(x=>tail.has(x.id))||active.some(x=>x.id!==body&&!tail.has(x.id)))continue;
   const factor=p.rigidBody&&pi!==1?0:smoother((P[i][0]-p.start)/(p.end-p.start));
   if(factor===1)continue;
   const weights=new Map();let transferred=0;
   for(const x of active){const w=tail.has(x.id)?x.w*factor:x.w;weights.set(x.id,(weights.get(x.id)||0)+w);transferred+=x.w-w;}
   weights.set(body,(weights.get(body)||0)+transferred);
   const list=[...weights].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);must(list.length<=4,'four influences');
   const sum=list.reduce((s,x)=>s+x[1],0);must(Math.abs(sum-1)<1e-5,'weight sum');
   for(let k=0;k<4;k++){const j=offset(ja,i,k,size),w=offset(wa,i,k,4),id=list[k]?.[0]??0,val=(list[k]?.[1]??0)/sum;
    if(size===1)dv.setUint8(j,id);else dv.setUint16(j,id,true);dv.setFloat32(w,val,true);spans.push([j,j+size],[w,w+4]);}
   modified.push({primitive:pi,vertex:i,factor});
  }
 }
 must(modified.length>0,'no changes');const out=writeGLB(g,bin),before=readGLB(bytes),allowed=new Uint8Array(bin.length);
 for(const [a,b] of spans)allowed.fill(1,a,b);
 must(JSON.stringify(before.g)===JSON.stringify(g)&&before.bin.length===bin.length&&before.bin.every((x,i)=>allowed[i]||x===bin[i]),'unexpected binary drift');
 return {bytes:out,modified,metadataExact:true,otherBinaryExact:true};
}
export function metrics(d){
 return {severe:Object.values(d.byPrimitive).reduce((s,x)=>s+x.severeSamples,0),body:d.byBone.Body?.severeSamples??0,ever:d.everSevereFaces,peak:Math.max(...d.poses.map(p=>p.severe)),collapse:Math.max(...d.poses.map(p=>p.nearCollapse)),maxArea:Math.max(...Object.values(d.byPrimitive).map(p=>p.maxArea)),maxEdge:Math.max(...Object.values(d.byPrimitive).map(p=>p.maxEdge)),leg:Object.entries(d.byPrimitive).filter(([k])=>k.startsWith('Phoenix_ProceduralLegs')).reduce((s,[k,v])=>s+v.severeSamples,0)};
}
export const GRID=[{start:.4,end:.8,rigidBody:true},{start:.45,end:.9,rigidBody:true},{start:.5,end:1.0,rigidBody:true},{start:.35,end:.85,rigidBody:false},{start:.45,end:1.05,rigidBody:false}];
export function screen(bytes,rest,options={keyStride:96}){
 const baseline=metrics(deformationAudit(bytes,rest,options)),trials=[];
 for(const p of GRID){const c=patchSkin(bytes,rest,p),m=metrics(deformationAudit(c.bytes,rest,options));trials.push({p,modified:c.modified.length,...m});}
 return {baseline,trials,ranked:trials.filter(t=>t.severe<baseline.severe&&t.body<baseline.body&&t.leg===baseline.leg&&!t.collapse).sort((a,b)=>a.severe-b.severe||a.maxArea-b.maxArea)};
}
