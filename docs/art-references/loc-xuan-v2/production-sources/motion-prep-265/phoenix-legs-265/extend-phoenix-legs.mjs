// PREP-16: extend existing GLB without modifying its original mesh or animations.
// glTF model coordinates: +Y up, -X forward, +/-Z lateral.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const T=p=>[1,0,0,0,0,1,0,0,0,0,1,0,...p,1];
const mm=(a,b)=>Array.from({length:16},(_,i)=>{const c=i>>2,r=i%4;return [0,1,2,3].reduce((s,k)=>s+a[4*k+r]*b[4*c+k],0)});
const point=(a,p)=>[0,1,2].map(i=>a[i]*p[0]+a[4+i]*p[1]+a[8+i]*p[2]+a[12+i]);
const lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
const ascii=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return s;};
export function readGLB(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length)throw Error('invalid GLB');
 const n=d.getUint32(12,true),o=20+n;
 if(d.getUint32(16,true)!==0x4e4f534a||d.getUint32(o+4,true)!==0x004e4942||o+8+d.getUint32(o,true)!==bytes.length)throw Error('chunks');
 return {g:JSON.parse(ascii(bytes.subarray(20,o))),bin:bytes.slice(o+8)};
}
export function writeGLB(g,bin){
 const s=JSON.stringify(g),n=(s.length+3)&~3,b=(bin.length+3)&~3,out=new Uint8Array(28+n+b),d=new DataView(out.buffer);
 [0x46546c67,2,out.length,n,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true));
 out.fill(32,20,20+n);for(let i=0;i<s.length;i++){if(s.charCodeAt(i)>127)throw Error('non-ascii JSON');out[20+i]=s.charCodeAt(i);}
 d.setUint32(20+n,b,true);d.setUint32(24+n,0x004e4942,true);out.set(bin,28+n);return out;
}
export function extendPhoenix(bytes){
 const {g,bin}=readGLB(bytes);
 const body=g.nodes.findIndex(n=>n.name==='Body'),arm=g.nodes.findIndex(n=>n.name==='Armature_Phoenix');
 const oldSkin=g.skins[0],ib=g.accessors[oldSkin.inverseBindMatrices],bv=g.bufferViews[ib.bufferView];
 if(body<0||arm<0||oldSkin.joints.length!==19||ib.type!=='MAT4'||ib.componentType!==5126||bv.byteStride)throw Error('unexpected input rig');
 if(g.nodes[arm].matrix||g.nodes[arm].translation||g.nodes[arm].rotation||g.nodes[arm].scale)throw Error('unexpected arm transform');
 const view=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 const off=(bv.byteOffset||0)+(ib.byteOffset||0)+64*oldSkin.joints.indexOf(body);
 const bodyInv=Array.from({length:16},(_,i)=>view.getFloat32(off+i*4,true));
 // Body inverse is rigid; convert its rotation to a quaternion using largest diagonal branch.
 function quat(m){
  const a=m[0],b=m[5],c=m[10],tr=a+b+c;let x,y,z,w,s;
  if(tr>0){s=Math.sqrt(tr+1)*2;w=s/4;x=(m[6]-m[9])/s;y=(m[8]-m[2])/s;z=(m[1]-m[4])/s;}
  else if(a>b&&a>c){s=Math.sqrt(1+a-b-c)*2;w=(m[6]-m[9])/s;x=s/4;y=(m[4]+m[1])/s;z=(m[8]+m[2])/s;}
  else if(b>c){s=Math.sqrt(1+b-a-c)*2;w=(m[8]-m[2])/s;x=(m[4]+m[1])/s;y=s/4;z=(m[9]+m[6])/s;}
  else{s=Math.sqrt(1+c-a-b)*2;w=(m[1]-m[4])/s;x=(m[8]+m[2])/s;y=(m[9]+m[6])/s;z=s/4;}
  return unit([x,y,z,w]);
 }
 const jointNodes=[],inverse=[],rest=[],positions=[],normals=[],joints=[],weights=[],indices=[[],[]];
 function bone(name,p,parent,pp=null){
  const node={name,translation:pp?sub(p,pp):point(bodyInv,p)};
  if(!pp)node.rotation=quat(bodyInv);
  const id=g.nodes.push(node)-1;(g.nodes[parent].children??=[]).push(id);
  const slot=jointNodes.push(id)-1;inverse.push(...T(mul(p,-1)));rest.push({name,p,node:id,slot,parent});return {id,slot,p};
 }
 function vertex(p,n,w){const id=positions.length/3;positions.push(...p);normals.push(...n);joints.push(...w.map(a=>a[0]),...Array(4-w.length).fill(0));weights.push(...w.map(a=>a[1]),...Array(4-w.length).fill(0));return id;}
 // Closed tapered tubes with blended weight rings near leg joints, rigid curved toes/claws.
 function tube(points,radii,ww,mat,segments=12){
  const rings=[],idx=indices[mat];
  for(let i=0;i<points.length;i++){
   const tangent=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
   const axis=Math.abs(tangent[2])<.9?[0,0,1]:[1,0,0],u=unit(cross(axis,tangent)),v=cross(tangent,u);
   const ring=[];
   for(let j=0;j<segments;j++){const th=j*2*Math.PI/segments,n=add(mul(u,Math.cos(th)),mul(v,Math.sin(th)));ring.push(vertex(add(points[i],mul(n,radii[i])),n,ww[i]));}
   rings.push(ring);
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const k=(j+1)%segments,a=rings[i][j],b=rings[i][k],c=rings[i+1][j],d=rings[i+1][k];idx.push(a,b,c,b,d,c);}
  for(const i of [0,rings.length-1]){
   const n=unit(i===0?sub(points[0],points[1]):sub(points[i],points[i-1])),center=vertex(points[i],n,ww[i]);
   for(let j=0;j<segments;j++){const k=(j+1)%segments;if(i===0)idx.push(center,rings[i][k],rings[i][j]);else idx.push(center,rings[i][j],rings[i][k]);}
  }
 }
 for(const side of [-1,1]){
  const tag=side<0?'R':'L',z=side*.125;
  const hp=[.19,-.14,z],kp=[.065,-.43,z],ap=[.25,-.74,z];
  const hip=bone('LegUpper.'+tag,hp,body),knee=bone('LegLower.'+tag,kp,hip.id,hp),ankle=bone('Foot.'+tag,ap,knee.id,kp);
  const A=[[hip.slot,1]],B=[[knee.slot,1]],C=[[ankle.slot,1]],AB=[[hip.slot,.5],[knee.slot,.5]],BC=[[knee.slot,.5],[ankle.slot,.5]];
  tube([hp,lerp(hp,kp,.55),lerp(hp,kp,.87),kp,lerp(kp,ap,.18),lerp(kp,ap,.68),lerp(kp,ap,.90),ap,add(ap,[0,-.045,0])],[.076,.055,.037,.036,.033,.024,.026,.038,.026],[A,A,A,AB,B,B,B,BC,C],0);
  const toes=[[-.16,0],[-.13,-.06],[-.13,.06],[.11,.015]];
  for(let k=0;k<toes.length;k++){
   const [dx,dz]=toes[k],p=add(ap,[Math.sign(dx)*.013,-.025,dz*.18]),q=add(p,[dx,-.025,dz]),mid=lerp(p,q,.55),toe=bone('Toe'+(k+1)+'.'+tag,p,ankle.id,ap);
   const D=[[toe.slot,1]],CD=[[ankle.slot,.5],[toe.slot,.5]];
   tube([p,lerp(p,q,.22),mid,q],[.022,.020,.017,.011],[CD,D,D,D],0,10);
   tube([lerp(mid,q,.82),q,add(q,[Math.sign(dx)*.025,-.008,0]),add(q,[Math.sign(dx)*.035,-.034,0])],[.013,.014,.010,.002],[D,D,D,D],1,10);
  }
 }
 const chunks=[bin];let offset=bin.length;
 function accessor(data,type,component,count,target,extra={}){
  const raw=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),pad=(-offset)&3;
  if(pad){chunks.push(new Uint8Array(pad));offset+=pad;}
  const v={buffer:0,byteOffset:offset,byteLength:raw.length};if(target)v.target=target;
  const vi=g.bufferViews.push(v)-1;chunks.push(raw);offset+=raw.length;
  return g.accessors.push({bufferView:vi,componentType:component,count,type,...extra})-1;
 }
 const count=positions.length/3,axes=[0,1,2],min=axes.map(k=>Math.min(...positions.filter((_,i)=>i%3===k))),max=axes.map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
 const P=accessor(Float32Array.from(positions),'VEC3',5126,count,34962,{min,max}),N=accessor(Float32Array.from(normals),'VEC3',5126,count,34962),J=accessor(Uint16Array.from(joints),'VEC4',5123,count,34962),W=accessor(Float32Array.from(weights),'VEC4',5126,count,34962);
 const mats=[{name:'Phoenix_Tarsus_BurnishedGold',pbrMetallicRoughness:{baseColorFactor:[.48,.19,.045,1],metallicFactor:.32,roughnessFactor:.57}},{name:'Phoenix_Talon_DarkHorn',pbrMetallicRoughness:{baseColorFactor:[.12,.046,.018,1],metallicFactor:.08,roughnessFactor:.43}}].map(m=>g.materials.push(m)-1);
 const primitives=indices.map((idx,i)=>({attributes:{POSITION:P,NORMAL:N,JOINTS_0:J,WEIGHTS_0:W},indices:accessor(Uint16Array.from(idx),'SCALAR',5123,idx.length,34963),material:mats[i]}));
 const mesh=g.meshes.push({name:'Phoenix_ProceduralLegs_Candidate',primitives})-1;
 const ibm=accessor(Float32Array.from(inverse),'MAT4',5126,jointNodes.length);
 const skin=g.skins.push({name:'PhoenixLegSkin',joints:jointNodes,inverseBindMatrices:ibm})-1;
 const meshNode=g.nodes.push({name:'PhoenixLegs_Candidate',mesh,skin})-1;g.nodes[arm].children.push(meshNode);
 const full=new Uint8Array(offset);let pos=0;for(const c of chunks){full.set(c,pos);pos+=c.length;}g.buffers[0].byteLength=full.length;
 return {bytes:writeGLB(g,full),rest,stats:{vertices:count,triangles:indices.reduce((s,a)=>s+a.length/3,0),legJoints:jointNodes.length,originalBytes:bytes.length}};
}
