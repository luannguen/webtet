// ART-08B3e: smooth distal tail skin weights, retaining the proximal fan articulation.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {smoother} from '../motion-reference.mjs';
const must=(x,m)=>{if(!x)throw Error(m)};
export function patchTail(bytes,rest,p){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),node=g.nodes.find(n=>n.mesh!==undefined&&g.meshes[n.mesh].name==='PhoenixMesh'),skin=g.skins[node.skin],mesh=g.meshes[node.mesh],a=mesh.primitives[1].attributes,P=ctx.read(a.POSITION),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),ja=g.accessors[a.JOINTS_0],wa=g.accessors[a.WEIGHTS_0],s=ja.componentType===5121?1:ja.componentType===5123?2:0,allowed=new Uint8Array(bin.length),modified=[];
 must(P.length===357&&s&&wa.componentType===5126&&!ja.normalized&&!wa.normalized&&ja.type==='VEC4'&&wa.type==='VEC4','pinned tail layout');
 must(mesh.primitives.every((q,i)=>i===1||q.attributes.WEIGHTS_0!==a.WEIGHTS_0&&q.attributes.JOINTS_0!==a.JOINTS_0),'unshared tail accessors');
 must(Number.isFinite(p.start)&&Number.isFinite(p.end)&&p.start>=.85&&p.end<=2&&p.end-p.start>=.15&&p.strength>=0&&p.strength<=1&&p.lateral>=0&&p.lateral<=1,'parameters');
 const slots=new Map(),tail=new Map();
 for(const [i,id] of skin.joints.entries()){const m=/^Tail([LCR])_([012])$/.exec(g.nodes[id].name);if(m){slots.set(m[1]+m[2],i);tail.set(i,{chain:m[1],stage:+m[2]});}}
 must(tail.size===9,'tail rig');
 const offset=(a,i,k,s)=>{const v=g.bufferViews[a.bufferView];return (v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||4*s)+k*s};
 for(let i=0;i<P.length;i++){
  const active=J[i].map((id,k)=>({id,w:W[i][k]})).filter(v=>v.w>0);
  if(active.some(v=>!tail.has(v.id)))continue;
  const f=p.strength*smoother((P[i][0]-p.start)/(p.end-p.start));if(f<1e-7)continue;
  const oldChain={L:0,C:0,R:0};for(const v of active)oldChain[tail.get(v.id).chain]+=v.w;
  const z=P[i][2],r=1-smoother((z+.45)/.55),l=smoother((z+.05)/.55),c=1-r-l;
  must(c>=-1e-9,'lateral partition');
  const target={L:l,C:Math.max(0,c),R:r},weights=new Map();
  const add=(id,w)=>weights.set(id,(weights.get(id)||0)+w);
  for(const v of active)add(v.id,v.w*(1-f));
  for(const k of ['L','C','R'])add(slots.get(k+'2'),f*((1-p.lateral)*oldChain[k]+p.lateral*target[k]));
  const ordered=[...weights].filter(x=>x[1]>1e-9).sort((a,b)=>b[1]-a[1]||a[0]-b[0]),list=ordered.slice(0,4),sum=list.reduce((n,x)=>n+x[1],0);
  must(sum>0&&sum<=1.00001,'weight sum');
  for(let k=0;k<4;k++){const j=offset(ja,i,k,s),w=offset(wa,i,k,4);if(s===1)dv.setUint8(j,list[k]?.[0]??0);else dv.setUint16(j,list[k]?.[0]??0,true);dv.setFloat32(w,(list[k]?.[1]??0)/sum,true);allowed.fill(1,j,j+s);allowed.fill(1,w,w+4);}
  modified.push({vertex:i,f,discarded:Math.max(0,1-sum)});
 }
 const old=readGLB(bytes);must(modified.length&&JSON.stringify(old.g)===JSON.stringify(g)&&old.bin.length===bin.length&&old.bin.every((v,i)=>allowed[i]||v===bin[i]),'unexpected drift');
 return {bytes:writeGLB(g,bin),modified};
}
export const GRID=[{start:1.2,end:1.65,strength:1,lateral:0},{start:1.2,end:1.65,strength:1,lateral:1},{start:1.35,end:1.75,strength:1,lateral:.5},{start:1.4,end:1.8,strength:1,lateral:1},{start:1.05,end:1.55,strength:1,lateral:1},{start:1.2,end:1.7,strength:.8,lateral:.75}];
