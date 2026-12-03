// ART-04: material-only candidate; preserve embedded texture bytes, mesh and motion.
// glTF metallic/roughness factors are linear multipliers of the existing maps.
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const clone=x=>JSON.parse(JSON.stringify(x));
export const PALETTE=Object.freeze({
 M_PhoenixWingFeather:{base:[1,.84,.64,1],metal:.16,rough:.88,normal:.55,sheen:[.55,.24,.06],sheenRough:.62},
 M_PhoenixTailPlume:{base:[1,.86,.67,1],metal:.18,rough:.86,normal:.60,sheen:[.62,.28,.075],sheenRough:.60},
 M_PhoenixBodyPlumage:{base:[1,.88,.74,1],metal:.12,rough:.94,sheen:[.42,.19,.055],sheenRough:.68},
 M_PhoenixGoldBeak:{base:[.84,.45,.065,1],metal:.70,rough:.34},
 M_PhoenixJadeAccent:{base:[.015,.17,.095,1],metal:.18,rough:.42},
 M_PhoenixEye:{base:[.015,.008,.008,1],metal:0,rough:.12,coat:.55,coatRough:.16},
 Phoenix_Tarsus_BurnishedGold:{base:[.43,.18,.055,1],metal:.25,rough:.62},
 Phoenix_Talon_DarkHorn:{base:[.105,.046,.022,1],metal:.05,rough:.54}
});
export function materialCandidate(bytes){
 const {g,bin}=readGLB(bytes),before=clone(g.materials),names=new Set();
 for(const m of g.materials){
  const p=PALETTE[m.name];must(p&&!names.has(m.name),'unknown/duplicate material '+m.name);names.add(m.name);
  const r=m.pbrMetallicRoughness;must(r,'missing PBR');
  r.baseColorFactor=p.base.slice();r.metallicFactor=p.metal;r.roughnessFactor=p.rough;
  if(p.normal!==undefined){must(m.normalTexture,'normal map missing');m.normalTexture.scale=p.normal;}
  if(p.sheen){must(m.extensions?.KHR_materials_sheen,'sheen missing');Object.assign(m.extensions.KHR_materials_sheen,{sheenColorFactor:p.sheen.slice(),sheenRoughnessFactor:p.sheenRough});}
  if(p.coat!==undefined){must(m.extensions?.KHR_materials_clearcoat,'coat missing');Object.assign(m.extensions.KHR_materials_clearcoat,{clearcoatFactor:p.coat,clearcoatRoughnessFactor:p.coatRough});}
 }
 must(names.size===Object.keys(PALETTE).length,'material count');
 return {bytes:writeGLB(g,bin),before,after:g.materials};
}
export function verifyMaterial(input,output){
 const a=readGLB(input),b=readGLB(output),{g}=b;
 must(a.bin.length===b.bin.length&&a.bin.every((v,i)=>v===b.bin[i]),'binary changed');
 for(const key of new Set([...Object.keys(a.g),...Object.keys(g)]))if(key!=='materials')must(JSON.stringify(a.g[key])===JSON.stringify(g[key]),'non-material change '+key);
 const range=v=>Number.isFinite(v)&&v>=0&&v<=1;
 for(let i=0;i<g.materials.length;i++){
  const m=g.materials[i],old=a.g.materials[i],r=m.pbrMetallicRoughness;
  must(r.baseColorFactor.length===4&&r.baseColorFactor.every(range)&&range(r.metallicFactor)&&range(r.roughnessFactor),'PBR range');
  for(const k of ['baseColorTexture','metallicRoughnessTexture'])must(JSON.stringify(r[k])===JSON.stringify(old.pbrMetallicRoughness[k]),'texture reference changed '+k);
  must(m.normalTexture?.index===old.normalTexture?.index&&m.doubleSided===old.doubleSided&&m.alphaMode===old.alphaMode,'material flags changed');
  for(const [name,ext] of Object.entries(m.extensions??{})){must(g.extensionsUsed.includes(name),'extension declaration');for(const v of Object.values(ext))if(typeof v==='number'||Array.isArray(v))must([v].flat().every(range),'extension range');}
 }
 return {materials:g.materials.length,embeddedImages:g.images.length,textures:g.textures.length,animationClips:g.animations.length,binaryBytes:b.bin.length,binaryIdentical:true,nonMaterialJSONIdentical:true,textureReferencesIdentical:true,inputBytes:input.length,outputBytes:output.length};
}
// Renderer-neutral values for a future calibrated lab; not a deployed lighting rig.
export const LIGHTING=Object.freeze({colorSpace:'sRGB',toneMapping:'ACESFilmic',exposure:1,ambient:{color:'#ffe8ca',intensity:.45},key:{color:'#ffd39a',intensity:2.2,position:[-3,5,4]},fill:{color:'#b6c9ce',intensity:.65,position:[3,1,2]},rim:{color:'#ffae55',intensity:1.1,position:[1,3,-4]}});
