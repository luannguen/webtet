// ART-08B3c: bounded weight adjustment on original procedural leg tubes.
// Preserve geometry, toe/talon weights, joints, materials and animation tracks.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const must=(x,m)=>{if(!x)throw Error(m)};
export function patchLegs(bytes,rest,p){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),node=g.nodes.find(n=>n.mesh!==undefined&&g.meshes[n.mesh].name==='Phoenix_ProceduralLegs_Candidate'),skin=g.skins[node.skin],mesh=g.meshes[node.mesh],a=mesh.primitives[0].attributes;
 must(mesh.primitives.length===2&&mesh.primitives[1].attributes.WEIGHTS_0===a.WEIGHTS_0&&mesh.primitives[1].attributes.JOINTS_0===a.JOINTS_0,'shared weights');
 const P=ctx.read(a.POSITION),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),ja=g.accessors[a.JOINTS_0],wa=g.accessors[a.WEIGHTS_0],dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),allowed=new Uint8Array(bin.length),modified=[];
 must(P.length===892&&ja.componentType===5123&&wa.componentType===5126&&ja.type==='VEC4'&&wa.type==='VEC4','original procedural topology');
 must(p.knee.length===3&&p.ankle.length===3&&[p.knee,p.ankle].every(v=>v.every((x,i)=>Number.isFinite(x)&&x>=0&&x<=1&&(!i||x>=v[i-1]))),'bounded monotonic weights');
 const offset=(a,i,k,s)=>{const v=g.bufferViews[a.bufferView];return (v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||4*s)+k*s};
 for(const [side,base] of [['R',0],['L',446]]){
  const id=n=>skin.joints.findIndex(i=>g.nodes[i].name===n+'.'+side),upper=id('LegUpper'),lower=id('LegLower'),foot=id('Foot');
  must([upper,lower,foot].every(i=>i>=0),'leg rig');
  for(const [rings,pair,values] of [[[2,3,4],[upper,lower],p.knee],[[6,7,8],[lower,foot],p.ankle]]){
   for(let r=0;r<3;r++){const ring=rings[r],t=values[r];if(ring===8)must(t===1,'preserve foot end');
    for(const i of [...Array.from({length:12},(_,j)=>base+ring*12+j),...(ring===8?[base+109]:[])]){
     must(J[i].every((j,k)=>W[i][k]===0||pair.includes(j)),'unexpected ring influence '+i);
     const old=J[i].reduce((s,j,k)=>s+(j===pair[1]?W[i][k]:0),0);if(Math.abs(old-t)<1e-7)continue;
     for(let k=0;k<4;k++){const j=offset(ja,i,k,2),w=offset(wa,i,k,4);dv.setUint16(j,pair[k]??0,true);dv.setFloat32(w,k===0?1-t:k===1?t:0,true);allowed.fill(1,j,j+2);allowed.fill(1,w,w+4);}
     modified.push({side,ring,vertex:i,old,t});
    }
   }
  }
 }
 const before=readGLB(bytes);must(JSON.stringify(before.g)===JSON.stringify(g)&&before.bin.length===bin.length&&before.bin.every((x,i)=>allowed[i]||x===bin[i]),'unexpected change');
 return {bytes:writeGLB(g,bin),modified,metadataExact:true,otherBinaryExact:true};
}
export const GRID=[
 {knee:[.2,.5,.8],ankle:[.2,.5,1]},
 {knee:[.35,.5,.65],ankle:[.35,.65,1]},
 {knee:[.1,.35,.7],ankle:[.1,.35,1]},
 {knee:[.3,.65,.9],ankle:[.3,.75,1]},
 {knee:[0,.5,1],ankle:[0,.75,1]},
 {knee:[.35,.7,1],ankle:[.15,.5,1]},
 {knee:[0,.3,.65],ankle:[.35,.75,1]}
];
