// Portable single-view resource using original WebP and existing deformer.
import {reliefDepth,regionPartition} from './relief.mjs';
import {deformDragonWithSecondary} from '../visual-resource-lab-265/dragon-motion.mjs';
export function buildDragonGLB(rig,spine,texture,{deform=deformDragonWithSecondary,morphCount=24,clipName='Dragon_Inertial_Loop'}={}){
 const count=rig.verts.length/12,N=morphCount,duration=2.174,align=n=>(n+3)&~3;
 const chunks=[],views=[],accessors=[];let offset=0;
 function append(bytes,target){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const padded=new Uint8Array(align(b.length));padded.set(b);
  const id=views.length;views.push({buffer:0,byteOffset:offset,byteLength:b.length,...(target?{target}:{})});
  chunks.push(padded);offset+=padded.length;return id;
 }
 function accessor(values,type,componentType,target,bounds=false){
  const lanes={SCALAR:1,VEC2:2,VEC3:3}[type],a={bufferView:append(values,target),componentType,count:values.length/lanes,type};
  if(bounds){a.min=Array(lanes).fill(Infinity);a.max=Array(lanes).fill(-Infinity);
   for(let i=0;i<values.length;i++){const k=i%lanes;a.min[k]=Math.min(a.min[k],values[i]);a.max[k]=Math.max(a.max[k],values[i]);}}
  accessors.push(a);return accessors.length-1;
 }
 const pos=new Float32Array(count*3),uv=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const v=rig.verts.slice(i*12,i*12+12);
  pos.set([v[0]-.5,(322.5-v[1]*645)/1200,reliefDepth(v)],i*3);uv.set([v[0],v[1]],i*2);
 }
 const p=accessor(pos,'VEC3',5126,34962,true),tex=accessor(uv,'VEC2',5126,34962),indices=accessor(new Uint16Array(rig.indices),'SCALAR',5123,34963);
 const targets=[];
 for(let k=0;k<N;k++){
  const pose=deform(rig,spine,k/N,.16,'inertial266').vertices,delta=new Float32Array(count*3);
  for(let i=0;i<count;i++){delta[i*3]=(pose[i][0]-600)/1200-pos[i*3];delta[i*3+1]=(322.5-pose[i][1])/1200-pos[i*3+1];}
  targets.push({POSITION:accessor(delta,'VEC3',5126,34962,true)});
 }
 const times=Float32Array.from({length:N+1},(_,i)=>duration*i/N),weights=new Float32Array((N+1)*N);
 for(let k=0;k<=N;k++)weights[k*N+k%N]=1;
 const input=accessor(times,'SCALAR',5126,undefined,true),output=accessor(weights,'SCALAR',5126);
 const imageView=append(texture),groups=regionPartition(rig);
 const j={asset:{version:'2.0',generator:'Loc Xuan ART-09A offline relief'},
  extensionsUsed:['KHR_materials_unlit','EXT_texture_webp'],extensionsRequired:['KHR_materials_unlit','EXT_texture_webp'],
  scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Dragon_Relief_266',mesh:0}],
  meshes:[{name:'Dragon_Relief',weights:[1,...Array(N-1).fill(0)],primitives:[{attributes:{POSITION:p,TEXCOORD_0:tex},indices,material:0,targets}],extras:{regionTriangleCounts:Object.fromEntries(Object.entries(groups).map(([n,x])=>[n,x.length/3])),scope:'Single-view relief, no underside or back'}}],
  materials:[{name:'Pinned_Artwork',doubleSided:true,alphaMode:'BLEND',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1},extensions:{KHR_materials_unlit:{}}}],
  textures:[{sampler:0,extensions:{EXT_texture_webp:{source:0}}}],samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],images:[{bufferView:imageView,mimeType:'image/webp'}],
  animations:[{name:clipName,samplers:[{input,output,interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:0,path:'weights'}}]}],
  buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const raw=Uint8Array.from(JSON.stringify(j),c=>c.charCodeAt(0)),json=new Uint8Array(align(raw.length));json.fill(32);json.set(raw);
 const bytes=new Uint8Array(12+8+json.length+8+offset),dv=new DataView(bytes.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.length,true);dv.setUint32(12,json.length,true);dv.setUint32(16,0x4e4f534a,true);bytes.set(json,20);
 const bin=20+json.length;dv.setUint32(bin,offset,true);dv.setUint32(bin+4,0x004e4942,true);
 let at=bin+8;for(const c of chunks){bytes.set(c,at);at+=c.length;}
 return {bytes,json:j,regions:groups,duration};
}
