// ART-08B3d: spatially taper wing-chain influences at the shoulder collar.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {smoother} from '../motion-reference.mjs';
const must=(x,m)=>{if(!x)throw Error(m)};
export function patchWingRoot(bytes,rest,p){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),node=g.nodes.find(n=>n.mesh!==undefined&&g.meshes[n.mesh].name==='PhoenixMesh'),skin=g.skins[node.skin],body=skin.joints.findIndex(i=>g.nodes[i].name==='Body'),wings=new Set(skin.joints.map((id,i)=>/^Wing(Upper|Fore|Tip)\.[LR]$/.test(g.nodes[id].name)?i:-1).filter(i=>i>=0)),seen=new Set(),allowed=new Uint8Array(bin.length),modified=[];
 must(body>=0&&wings.size===6,'rig');must(p.start>=.1&&p.end<=.8&&p.end-p.start>=.1&&p.strength>=0&&p.strength<=1,'parameters');
 const offset=(a,i,k,s)=>{const v=g.bufferViews[a.bufferView];return (v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||4*s)+k*s};
 for(const [pi,prim] of g.meshes[node.mesh].primitives.entries()){
  const a=prim.attributes;if(seen.has(a.WEIGHTS_0))continue;seen.add(a.WEIGHTS_0);
  const P=ctx.read(a.POSITION),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),ja=g.accessors[a.JOINTS_0],wa=g.accessors[a.WEIGHTS_0],s=ja.componentType===5121?1:ja.componentType===5123?2:0;
  must(s&&wa.componentType===5126&&!ja.normalized&&!wa.normalized&&ja.type==='VEC4'&&wa.type==='VEC4','layout');
  for(let i=0;i<P.length;i++){
   const active=J[i].map((id,k)=>({id,w:W[i][k]})).filter(x=>x.w>0);
   if(!active.some(x=>x.id===body)||!active.some(x=>wings.has(x.id))||active.some(x=>x.id!==body&&!wings.has(x.id)))continue;
   const f=1-p.strength*(1-smoother((Math.abs(P[i][2])-p.start)/(p.end-p.start)));if(f>=1-1e-7)continue;
   let transferred=0;const list=active.map(x=>{const w=wings.has(x.id)?x.w*f:x.w;transferred+=x.w-w;return {id:x.id,w}});
   list.find(x=>x.id===body).w+=transferred;const sum=list.reduce((n,x)=>n+x.w,0);must(Math.abs(sum-1)<1e-5,'weight sum');
   for(let k=0;k<4;k++){const j=offset(ja,i,k,s),w=offset(wa,i,k,4);if(s===1)dv.setUint8(j,list[k]?.id??0);else dv.setUint16(j,list[k]?.id??0,true);dv.setFloat32(w,(list[k]?.w??0)/sum,true);allowed.fill(1,j,j+s);allowed.fill(1,w,w+4);}
   modified.push({primitive:pi,vertex:i,f});
  }
 }
 const old=readGLB(bytes);must(modified.length&&JSON.stringify(old.g)===JSON.stringify(g)&&old.bin.length===bin.length&&old.bin.every((v,i)=>allowed[i]||v===bin[i]),'unexpected drift');
 return {bytes:writeGLB(g,bin),modified};
}
export const GRID=[{start:.18,end:.40,strength:.75},{start:.22,end:.48,strength:1},{start:.25,end:.55,strength:1},{start:.20,end:.65,strength:1}];
