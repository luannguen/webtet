// ART-04B: embed generated texture maps, split wing backs with distinct warm material.
// Preserve original binary prefix, geometry attributes and animation accessors.
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {MAPS,png,verifyPNG} from './textures.mjs';
const must=(v,m)=>{if(!v)throw Error(m);},copy=x=>JSON.parse(JSON.stringify(x));
export function textureCandidate(bytes,rest,maps=Object.fromEntries(MAPS.map(n=>[n,png(n)]))){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),chunks=[bin];let offset=bin.length;
 const append=(data,target)=>{const padding=(-offset)&3;if(padding){chunks.push(new Uint8Array(padding));offset+=padding;}const v={buffer:0,byteOffset:offset,byteLength:data.length};if(target)v.target=target;const i=g.bufferViews.push(v)-1;chunks.push(data);offset+=data.length;return i;};
 const tex={};
 for(const name of MAPS){verifyPNG(maps[name],name);const view=append(maps[name]),image=g.images.push({name:'art266_'+name,mimeType:'image/png',bufferView:view})-1;tex[name]=g.textures.push({source:image,sampler:0})-1;}
 const mat=name=>{const i=g.materials.findIndex(m=>m.name===name);must(i>=0,'missing material '+name);return g.materials[i];};
 function apply(m,albedo,normalScale,metalScale=1){
  Object.assign(m.pbrMetallicRoughness,{baseColorTexture:{index:tex[albedo]},baseColorFactor:[1,1,1,1],metallicRoughnessTexture:{index:tex['feather-metalrough']},metallicFactor:metalScale,roughnessFactor:1});
  m.normalTexture={index:tex['feather-normal'],scale:normalScale};
 }
 const front=mat('M_PhoenixWingFeather');
 apply(front,'wing-albedo',.52);apply(mat('M_PhoenixTailPlume'),'tail-albedo',.58);apply(mat('M_PhoenixBodyPlumage'),'body-albedo',.27,.75);
 const back=copy(front);back.name='M_PhoenixWingUnderside';apply(back,'underside-albedo',.42,.7);
 back.extensions.KHR_materials_sheen.sheenColorFactor=[.56,.31,.13];back.extensions.KHR_materials_sheen.sheenRoughnessFactor=.72;
 front.doubleSided=false;back.doubleSided=false;const backMaterial=g.materials.push(back)-1;
 const mesh=g.meshes.find(x=>x.name==='PhoenixMesh'),p=mesh.primitives[0],a=p.attributes,skin=g.skins[0];must(g.materials[p.material]===front,'wing primitive drift');
 const P=ctx.read(a.POSITION),N=ctx.read(a.NORMAL),J=ctx.read(a.JOINTS_0),W=ctx.read(a.WEIGHTS_0),I=ctx.read(p.indices).flat(),parent=P.map((_,i)=>i);
 function root(i){while(parent[i]!==i)i=parent[i];return i;}
 for(let i=0;i<I.length;i+=3){parent[root(I[i+1])]=root(I[i]);parent[root(I[i+2])]=root(I[i]);}
 const groups=new Map();P.forEach((_,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);});
 const wingRoots=new Set();for(const [k,ids] of groups){let w=0;for(const i of ids)for(let j=0;j<4;j++)if(/^Wing(Upper|Fore|Tip)\.[LR]$/.test(g.nodes[skin.joints[J[i][j]]].name))w+=W[i][j];if(w>=ids.length*.95)wingRoots.add(k);}
 must(groups.size===119&&wingRoots.size===70,'wing classification drift');
 const reversed=[[],[]];for(let i=0;i<I.length;i+=3){const [a,b,c]=I.slice(i,i+3);must(root(a)===root(b)&&root(a)===root(c),'component drift');reversed[wingRoots.has(root(a))?1:0].push(a,c,b);}
 function acc(data,type,component,count,target,extra={}){const raw=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),v=append(raw,target);return g.accessors.push({bufferView:v,componentType:component,count,type,...extra})-1;}
 const normal=acc(Float32Array.from(N.flat().map(v=>-v)),'VEC3',5126,N.length,34962);
 for(let k=0;k<2;k++){const idx=reversed[k];must(idx.length>0&&idx.every(i=>i>=0&&i<P.length),'back index bounds');const index=acc(Uint16Array.from(idx),'SCALAR',5123,idx.length,34963,{min:[Math.min(...idx)],max:[Math.max(...idx)]});mesh.primitives.push({...copy(p),attributes:{...a,NORMAL:normal},indices:index,material:k?backMaterial:p.material});}
 const full=new Uint8Array(offset);let o=0;for(const c of chunks){full.set(c,o);o+=c.length;}g.buffers[0].byteLength=offset;
 return {bytes:writeGLB(g,full),stats:{maps:MAPS.length,wingComponents:wingRoots.size,coverts:groups.size-wingRoots.size,frontTriangles:I.length/3,backWingTriangles:reversed[1].length/3,backCovertTriangles:reversed[0].length/3,addedPrimitives:2,addedMaterials:1}};
}
export function verifyTexture(input,output,rest,stats){
 const a=prepare(input,rest),b=prepare(output,rest),g=b.g;
 must(a.bin.every((v,i)=>v===b.bin[i]),'original binary prefix changed');
 for(const key of ['nodes','skins','animations','samplers','extensionsUsed'])must(JSON.stringify(a.g[key])===JSON.stringify(g[key]),key+' changed');
 for(const key of ['accessors','bufferViews','images','textures'])must(JSON.stringify(a.g[key])===JSON.stringify(g[key].slice(0,a.g[key].length)),key+' prefix changed');
 const old=a.g.meshes.find(x=>x.name==='PhoenixMesh'),mesh=g.meshes.find(x=>x.name==='PhoenixMesh');
 must(JSON.stringify(old.primitives)===JSON.stringify(mesh.primitives.slice(0,old.primitives.length)),'original primitives changed');
 const p=old.primitives[0],I=a.read(p.indices).flat(),N=a.read(p.attributes.NORMAL),back=mesh.primitives.slice(old.primitives.length),faces=new Map();
 for(let i=0;i<I.length;i+=3){const k=I.slice(i,i+3).join(',');faces.set(k,(faces.get(k)||0)+1);}
 for(const q of back){for(const k of Object.keys(p.attributes))if(k!=='NORMAL')must(q.attributes[k]===p.attributes[k],'back attribute');const n=b.read(q.attributes.NORMAL);must(n.every((v,i)=>v.every((x,k)=>x===-N[i][k])),'back normal');const ids=b.read(q.indices).flat();for(let i=0;i<ids.length;i+=3){const k=[ids[i],ids[i+2],ids[i+1]].join(',');must(faces.get(k)>0,'back winding');faces.set(k,faces.get(k)-1);}}
 must([...faces.values()].every(n=>n===0),'missing back triangles');
 must(g.materials[back[1].material].name==='M_PhoenixWingUnderside'&&!g.materials[p.material].doubleSided&&!g.materials[back[1].material].doubleSided,'underside flags');
 for(const name of MAPS){const img=g.images.find(i=>i.name==='art266_'+name),v=g.bufferViews[img.bufferView];verifyPNG(b.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),name);}
 must(stats.frontTriangles===stats.backWingTriangles+stats.backCovertTriangles,'triangle partition');
 return {...stats,originalBinaryBytes:a.bin.length,outputBinaryBytes:b.bin.length,outputBytes:output.length,originalPrefixExact:true,originalAnimationsExact:true,originalGeometryExact:true,reversedFacesExact:true,embeddedMapsVerified:MAPS.length};
}
