import {buildTerrain} from './terrain.mjs';
export function buildTerrainGLB(meadow,rock){
 const meshes=buildTerrain(),chunks=[],views=[],accessors=[];let offset=0;
 const align=x=>(x+3)&~3;
 function append(v,target){
  const bytes=v instanceof Uint8Array?v:new Uint8Array(v.buffer,v.byteOffset,v.byteLength),padded=new Uint8Array(align(bytes.length));padded.set(bytes);
  const k=views.length;views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,...(target?{target}:{})});chunks.push(padded);offset+=padded.length;return k;
 }
 function acc(v,type,componentType,target,bounds=false){
  const lanes={SCALAR:1,VEC2:2,VEC3:3}[type],a={bufferView:append(v,target),componentType,count:v.length/lanes,type};
  if(bounds){a.min=Array(lanes).fill(Infinity);a.max=Array(lanes).fill(-Infinity);for(let i=0;i<v.length;i++){let k=i%lanes;a.min[k]=Math.min(a.min[k],v[i]);a.max[k]=Math.max(a.max[k],v[i]);}}
  accessors.push(a);return accessors.length-1;
 }
 const primitives=meshes.map(m=>({name:m.name,primitives:[{attributes:{POSITION:acc(m.positions,'VEC3',5126,34962,true),TEXCOORD_0:acc(m.uv,'VEC2',5126,34962),COLOR_0:acc(m.colors,'VEC3',5126,34962)},indices:acc(m.indices,'SCALAR',5123,34963),material:m.band==='shore'?1:0}]}));
 const images=[meadow,rock].map(t=>({bufferView:append(t),mimeType:'image/webp'}));
 const j={asset:{version:'2.0',generator:'Loc Xuan ART-10A terrain'},extensionsUsed:['KHR_materials_unlit','EXT_texture_webp'],extensionsRequired:['KHR_materials_unlit','EXT_texture_webp'],scene:0,scenes:[{nodes:meshes.map((_,i)=>i)}],nodes:meshes.map((m,i)=>({name:m.name,mesh:i})),meshes:primitives,materials:['Meadow_Artwork','Rock_Artwork'].map((name,i)=>({name,pbrMetallicRoughness:{baseColorTexture:{index:i},metallicFactor:0,roughnessFactor:1},extensions:{KHR_materials_unlit:{}},alphaMode:'OPAQUE',doubleSided:false})),textures:images.map((_,i)=>({sampler:0,extensions:{EXT_texture_webp:{source:i}}})),samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],images,buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const raw=Uint8Array.from(JSON.stringify(j),c=>c.charCodeAt(0)),json=new Uint8Array(align(raw.length));json.fill(32);json.set(raw);
 const bytes=new Uint8Array(28+json.length+offset),dv=new DataView(bytes.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.length,true);dv.setUint32(12,json.length,true);dv.setUint32(16,0x4e4f534a,true);bytes.set(json,20);
 const k=20+json.length;dv.setUint32(k,offset,true);dv.setUint32(k+4,0x004e4942,true);let at=k+8;for(const c of chunks){bytes.set(c,at);at+=c.length;}
 return {bytes,json:j,meshes};
}
