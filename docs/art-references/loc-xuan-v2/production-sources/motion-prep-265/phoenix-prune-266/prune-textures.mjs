// ART-07A: remove unreachable embedded texture data without modifying live payloads.
export function pruneTextures(input){
 const must=(v,m)=>{if(!v)throw Error(m);},copy=v=>JSON.parse(JSON.stringify(v)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),u=o=>d.getUint32(o,true);
 must(u(0)===0x46546c67&&u(4)===2&&u(8)===input.length&&u(16)===0x4e4f534a,'GLB header');
 const jl=u(12),bo=20+jl;must(jl%4===0&&u(bo+4)===0x004e4942&&bo+8+u(bo)===input.length,'GLB chunks');
 const chars=input.subarray(20,bo);must(chars.every(x=>x<128),'non-ASCII JSON');
 let raw='';for(const x of chars)raw+=String.fromCharCode(x);
 const old=JSON.parse(raw),g=copy(old),bin=input.subarray(bo+8);
 const allowed=['asset','extensionsUsed','extensionsRequired','scene','scenes','nodes','animations','materials','meshes','textures','images','skins','accessors','bufferViews','samplers','buffers'];
 must(Object.keys(g).every(k=>allowed.includes(k)),'unknown root');
 must([...(g.extensionsUsed||[]),...(g.extensionsRequired||[])].every(x=>['KHR_materials_clearcoat','KHR_materials_sheen'].includes(x)),'unsupported extension');
 must(g.buffers.length===1&&!g.buffers[0].uri&&g.buffers[0].byteLength===bin.length,'buffer layout');
 const bytes=v=>{must(v.buffer===0&&Number.isInteger(v.byteLength)&&v.byteLength>0&&Number.isInteger(v.byteOffset||0)&&(v.byteOffset||0)>=0&&(v.byteOffset||0)+v.byteLength<=bin.length&&!v.extensions,'view range');return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);};
 old.bufferViews.forEach(bytes);
 function scan(o,f){if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if(k.endsWith('Texture')&&v&&typeof v==='object'){must(Number.isInteger(v.index)&&v.index>=0&&v.index<old.textures.length,'texture ref');f(v);}scan(v,f);}}
 const usedT=new Set();scan(old.materials,v=>usedT.add(v.index));
 const usedI=new Set(),usedV=new Set(),tm=new Map(),im=new Map(),vm=new Map();
 g.textures=old.textures.filter((t,i)=>{must(!t.extensions&&Number.isInteger(t.source)&&old.images[t.source],'texture source');if(!usedT.has(i))return false;tm.set(i,tm.size);usedI.add(t.source);return true;}).map(copy);
 g.images=old.images.filter((v,i)=>{must(!v.uri&&!v.extensions&&v.mimeType==='image/png'&&old.bufferViews[v.bufferView],'embedded PNG required');if(!usedI.has(i))return false;im.set(i,im.size);usedV.add(v.bufferView);return true;}).map(copy);
 function av(a,f){if(a.bufferView!==undefined)f(a,'bufferView');if(a.sparse){f(a.sparse.indices,'bufferView');f(a.sparse.values,'bufferView');}}
 old.accessors.forEach(a=>av(a,(o,k)=>{must(old.bufferViews[o[k]],'accessor view');usedV.add(o[k]);}));
 function check(o,path=[]){if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if(k==='bufferView')must(['images','accessors'].includes(path[0]),'unknown view reference');check(v,[...path,k]);}}check(old);
 const dead=new Set(old.images.filter((_,i)=>!usedI.has(i)).map(x=>x.bufferView));
 let length=0;const parts=[];g.bufferViews=[];
 old.bufferViews.forEach((v,i)=>{if(dead.has(i)&&!usedV.has(i))return;length=(length+3)&~3;vm.set(i,g.bufferViews.length);const q=copy(v);q.byteOffset=length;g.bufferViews.push(q);parts.push([length,bytes(v)]);length+=v.byteLength;});
 length=(length+3)&~3;const outBin=new Uint8Array(length);for(const [o,b] of parts)outBin.set(b,o);
 g.buffers[0].byteLength=length;
 scan(g.materials,v=>{must(tm.has(v.index),'missing texture');v.index=tm.get(v.index);});
 g.textures.forEach(t=>{must(im.has(t.source),'missing image');t.source=im.get(t.source);});
 const remap=(o,k)=>{must(vm.has(o[k]),'missing view');o[k]=vm.get(o[k]);};
 g.images.forEach(i=>remap(i,'bufferView'));g.accessors.forEach(a=>av(a,remap));
 let retainedBytes=0;for(const [i,j] of vm){const a=bytes(old.bufferViews[i]),v=g.bufferViews[j],b=outBin.subarray(v.byteOffset,v.byteOffset+v.byteLength);must(a.length===b.length&&a.every((x,k)=>x===b[k]),'view bytes changed');retainedBytes+=a.length;const p=copy(old.bufferViews[i]),q=copy(v);delete p.byteOffset;delete q.byteOffset;must(same(p,q),'view metadata changed');}
 const inv=m=>new Map([...m].map(([a,b])=>[b,a])),iv=inv(vm),it=inv(tm),ii=inv(im);
 const restored=copy(g);restored.accessors.forEach(a=>av(a,(o,k)=>o[k]=iv.get(o[k])));must(same(old.accessors,restored.accessors),'accessor drift');
 scan(restored.materials,v=>v.index=it.get(v.index));must(same(old.materials,restored.materials),'material drift');
 restored.textures.forEach(t=>t.source=ii.get(t.source));must(same(restored.textures,old.textures.filter((_,i)=>usedT.has(i))),'texture drift');
 restored.images.forEach(i=>i.bufferView=iv.get(i.bufferView));must(same(restored.images,old.images.filter((_,i)=>usedI.has(i))),'image drift');
 for(const k of allowed.filter(k=>!['materials','textures','images','accessors','bufferViews','buffers'].includes(k)))must(same(old[k],g[k]),k+' drift');
 const json=JSON.stringify(g);must([...json].every(c=>c.charCodeAt(0)<128),'non-ASCII output');const padded=(json.length+3)&~3;
 const output=new Uint8Array(28+padded+length),od=new DataView(output.buffer),put=(o,v)=>od.setUint32(o,v,true);
 put(0,0x46546c67);put(4,2);put(8,output.length);put(12,padded);put(16,0x4e4f534a);output.fill(32,20,20+padded);for(let i=0;i<json.length;i++)output[20+i]=json.charCodeAt(i);put(20+padded,length);put(24+padded,0x004e4942);output.set(outBin,28+padded);
 return {bytes:output,proof:{inputBytes:input.length,outputBytes:output.length,savedBytes:input.length-output.length,texturesBefore:old.textures.length,texturesAfter:g.textures.length,imagesBefore:old.images.length,imagesAfter:g.images.length,removedImages:old.images.filter((_,i)=>!usedI.has(i)).map(x=>x.name),viewsBefore:old.bufferViews.length,viewsAfter:g.bufferViews.length,retainedViewBytes:retainedBytes,accessors:g.accessors.length,animations:g.animations.length,materialBindingsExact:true,retainedViewBytesExact:true,accessorSemanticsExact:true,sceneAndAnimationJSONExact:true}};
}
