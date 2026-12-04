// ART-08B3g: repair the isolated rigid vertex at the proximal tail junction.
// Interpolate existing neighboring weights; preserve geometry and animation.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const must=(x,m)=>{if(!x)throw Error(m)};
export function patchJunction(bytes,rest,strength){
 must(Number.isFinite(strength)&&strength>=0&&strength<=1,'strength');
 const {g,bin}=readGLB(bytes),{read}=prepare(bytes,rest),node=g.nodes.find(n=>n.mesh!==undefined&&g.meshes[n.mesh].name==='PhoenixMesh'),mesh=g.meshes[node.mesh],skin=g.skins[node.skin],p=mesh.primitives[1],a=p.attributes,P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),idx=read(p.indices).flat(),ja=g.accessors[a.JOINTS_0],wa=g.accessors[a.WEIGHTS_0],size=ja.componentType===5121?1:ja.componentType===5123?2:0;
 must(P.length===357&&size&&wa.componentType===5126&&!ja.normalized&&!wa.normalized&&ja.type==='VEC4'&&wa.type==='VEC4','layout');
 must(mesh.primitives.every((q,i)=>i===1||q.attributes.WEIGHTS_0!==a.WEIGHTS_0&&q.attributes.JOINTS_0!==a.JOINTS_0),'shared accessors');
 must(idx.some((_,i)=>i%3===0&&idx.slice(i,i+3).slice().sort((a,b)=>a-b).join(',')==='54,55,58'),'target face');
 const body=skin.joints.findIndex(id=>g.nodes[id].name==='Body'),tail=new Set(skin.joints.map((id,i)=>/^Tail[LCR]_0$/.test(g.nodes[id].name)?i:-1).filter(i=>i>=0)),v=55;
 must(body>=0&&tail.size===3&&J[v].every((j,k)=>!W[v][k]||j===body)&&Math.abs(W[v].reduce((a,b)=>a+b,0)-1)<1e-6,'rigid source');
 const neighbors=[54,56],weights=new Map([[body,1-strength]]);
 for(const i of neighbors)for(let k=0;k<4;k++){const id=J[i][k],w=W[i][k];if(!w)continue;must(id===body||tail.has(id),'neighbor rig');weights.set(id,(weights.get(id)||0)+strength*w/neighbors.length);}
 const list=[...weights].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0]-b[0]),sum=list.reduce((s,x)=>s+x[1],0);must(list.length<=4&&Math.abs(sum-1)<1e-6,'weight normalization');
 const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),allowed=new Uint8Array(bin.length),offset=(a,k,s)=>{const b=g.bufferViews[a.bufferView];return (b.byteOffset||0)+(a.byteOffset||0)+v*(b.byteStride||4*s)+k*s};
 for(let k=0;k<4;k++){const j=offset(ja,k,size),w=offset(wa,k,4),id=list[k]?.[0]??0;if(size===1)dv.setUint8(j,id);else dv.setUint16(j,id,true);dv.setFloat32(w,(list[k]?.[1]??0)/sum,true);allowed.fill(1,j,j+size);allowed.fill(1,w,w+4);}
 const before=readGLB(bytes);must(JSON.stringify(before.g)===JSON.stringify(g)&&before.bin.length===bin.length&&before.bin.every((x,i)=>allowed[i]||x===bin[i]),'unexpected change');
 return {bytes:writeGLB(g,bin),vertex:v,weights:list.map(([id,w])=>({bone:g.nodes[skin.joints[id]].name,w:w/sum}))};
}
