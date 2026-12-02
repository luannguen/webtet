import {readGLB,extendPhoenix} from './extend-phoenix-legs.mjs';
export function verify(input,output){
 const a=readGLB(input),b=readGLB(output),g=b.g;
 const ok=(v,msg)=>{if(!v)throw Error(msg);};
 ok(a.bin.every((v,i)=>v===b.bin[i]),'original binary changed');
 for(const key of ['animations','images','textures','samplers'])ok(JSON.stringify(a.g[key])===JSON.stringify(g[key]),key+' changed');
 for(const key of ['accessors','bufferViews','materials','meshes','skins'])ok(JSON.stringify(a.g[key])===JSON.stringify(g[key].slice(0,a.g[key].length)),key+' original changed');
 for(let i=0;i<a.g.nodes.length;i++){const old=a.g.nodes[i],cur={...g.nodes[i]};if(old.name==='Body'||old.name==='Armature_Phoenix')cur.children=cur.children.slice(0,old.children.length);ok(JSON.stringify(old)===JSON.stringify(cur),'original node changed');}
 const mesh=g.meshes.at(-1),skin=g.skins.at(-1),d=new DataView(b.bin.buffer,b.bin.byteOffset,b.bin.byteLength);
 function read(ai){
  const a=g.accessors[ai],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type],size=a.componentType===5123?2:4,off=(v.byteOffset||0)+(a.byteOffset||0);
  ok(off+size*a.count*n<=b.bin.length,'accessor outside bin');
  return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,j)=>a.componentType===5123?d.getUint16(off+(i*n+j)*size,true):d.getFloat32(off+(i*n+j)*size,true)));
 }
 const attr=mesh.primitives[0].attributes,P=read(attr.POSITION),N=read(attr.NORMAL),J=read(attr.JOINTS_0),W=read(attr.WEIGHTS_0),I=read(skin.inverseBindMatrices);
 let maxWeightError=0,maxNormalError=0,minArea=Infinity,triangles=0;
 for(let i=0;i<P.length;i++){ok(P[i].every(Number.isFinite),'position');ok(J[i].every(v=>v>=0&&v<skin.joints.length),'joint index');ok(W[i].every(v=>v>=0&&v<=1),'weight');maxWeightError=Math.max(maxWeightError,Math.abs(W[i].reduce((s,v)=>s+v,0)-1));maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(...N[i])-1));}
 for(const p of mesh.primitives){const idx=read(p.indices).flat();ok(idx.length%3===0,'triangles');for(let i=0;i<idx.length;i+=3){const [a,b,c]=idx.slice(i,i+3).map(j=>P[j]);ok(a&&b&&c,'index');const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);const area=.5*Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);minArea=Math.min(minArea,area);triangles++;}}
 // Verify all new inverse-bind matrices against global bind transforms from the original Body IBM.
 const oldSkin=g.skins[0],body=g.nodes.findIndex(n=>n.name==='Body'),bodyInv=read(oldSkin.inverseBindMatrices)[oldSkin.joints.indexOf(body)];
 const mm=(a,b)=>Array.from({length:16},(_,i)=>[0,1,2,3].reduce((s,k)=>s+a[4*k+i%4]*b[4*(i>>2)+k],0));
 const T=p=>[1,0,0,0,0,1,0,0,0,0,1,0,...p,1];
 const invRigid=m=>{const r=[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1];for(let i=0;i<3;i++)r[12+i]=-(r[i]*m[12]+r[4+i]*m[13]+r[8+i]*m[14]);return r;};
 function local(n){if(!n.rotation)return T(n.translation||[0,0,0]);const [x,y,z,w]=n.rotation;return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,...n.translation,1];}
 const globals=new Map([[body,invRigid(bodyInv)]]);let maxBindError=0;
 for(let i=0;i<skin.joints.length;i++){const id=skin.joints[i],parent=g.nodes.findIndex(n=>n.children?.includes(id));ok(globals.has(parent),'joint parent');const m=mm(globals.get(parent),local(g.nodes[id]));globals.set(id,m);const identity=mm(m,I[i]);maxBindError=Math.max(maxBindError,...identity.map((x,j)=>Math.abs(x-(j%5===0?1:0))));}
 ok(maxBindError<1e-5&&maxWeightError<1e-6&&maxNormalError<1e-6&&minArea>1e-9,'geometry or bind error');
 ok(skin.joints.length===14,'leg joint count');
 return {status:'STRUCTURAL_NUMERICAL_PASS',vertices:P.length,triangles,legJoints:skin.joints.length,maxWeightError,maxNormalError,maxBindError,minArea,originalBinPreserved:true,originalAnimationsPreserved:true,scope:'Rest geometry and skin only; no animated leg, render, art acceptance, collision or runtime QA.'};
}
