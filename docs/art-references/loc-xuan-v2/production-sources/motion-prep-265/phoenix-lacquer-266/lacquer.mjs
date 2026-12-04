// ART-08C2: replace only embedded texture pixels and selected material parameters.
// Preserve all geometry, skin weights, animation tracks and existing texture bindings.
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {MAPS,png,verifyPNG} from './textures.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const tuning={
 M_PhoenixWingFeather:{normal:.48,sheen:[.38,.16,.045],rough:.78},
 M_PhoenixWingUnderside:{normal:.38,sheen:[.46,.24,.08],rough:.82},
 M_PhoenixTailPlume:{normal:.52,sheen:[.48,.19,.055],rough:.78},
 M_PhoenixBodyPlumage:{normal:.12,sheen:[.30,.12,.035],rough:.85}
};
export function lacquerCandidate(input){
 const {g,bin}=readGLB(input),old=readGLB(input),ranges=[],maps=[];
 for(const name of MAPS){
  const img=g.images.find(i=>i.name==='art266_'+name);
  must(img?.mimeType==='image/png','missing image '+name);
  const view=g.bufferViews[img.bufferView],data=png(name);
  must(view.buffer===0&&data.length===view.byteLength,'image layout drift '+name);
  const start=view.byteOffset??0,end=start+data.length;
  must(end<=bin.length&&ranges.every(r=>end<=r[0]||start>=r[1]),'range overlap');
  must(!g.accessors.some(a=>a.bufferView===img.bufferView||a.sparse?.indices.bufferView===img.bufferView||a.sparse?.values.bufferView===img.bufferView),'image view shared with accessor');
  ranges.push([start,end]);bin.set(data,start);
  maps.push(verifyPNG(bin.subarray(start,end),name));
 }
 for(const m of g.materials){
  const p=tuning[m.name];if(!p)continue;
  must(m.normalTexture&&m.extensions?.KHR_materials_sheen,'material drift');
  m.normalTexture.scale=p.normal;
  m.extensions.KHR_materials_sheen.sheenColorFactor=p.sheen;
  m.extensions.KHR_materials_sheen.sheenRoughnessFactor=p.rough;
 }
 must(g.materials.filter(m=>tuning[m.name]).length===4,'material count');
 for(const key of Object.keys(old.g))if(key!=='materials')must(same(old.g[key],g[key]),'JSON drift '+key);
 let changedBytes=0;
 for(let i=0;i<bin.length;i++)if(bin[i]!==old.bin[i]){
  must(ranges.some(([a,b])=>i>=a&&i<b),'non-image byte changed');changedBytes++;
 }
 must(changedBytes>0,'no texture changes');
 for(let i=0;i<g.materials.length;i++){
  const a=old.g.materials[i],b=g.materials[i];
  must(same(a.pbrMetallicRoughness,b.pbrMetallicRoughness)&&a.normalTexture?.index===b.normalTexture?.index,'texture binding drift');
  if(!tuning[a.name])must(same(a,b),'protected material drift');
 }
 const bytes=writeGLB(g,bin),roundtrip=readGLB(bytes);
 must(same(roundtrip.g,g)&&roundtrip.bin.every((v,i)=>v===bin[i]),'output roundtrip');
 return {bytes,report:{maps,changedBytes,inputBytes:input.length,outputBytes:bytes.length,nonImageBinaryExact:true,nonMaterialJSONExact:true,textureBindingsExact:true,gate:'HOLD'}};
}
