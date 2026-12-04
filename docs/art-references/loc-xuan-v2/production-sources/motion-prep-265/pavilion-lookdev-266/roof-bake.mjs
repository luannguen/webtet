// ART-10E offline-only material bake; no Forma runtime dependency.
export function concat(parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length}return out}

export function u32(n){return Uint8Array.of(n>>>24,n>>>16,n>>>8,n)}

export function ascii(s){return Uint8Array.from(s,c=>c.charCodeAt(0))}

export function crc(a){let c=0xffffffff;for(const b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}

export function pngChunk(name,data){const p=concat([ascii(name),data]);return concat([u32(data.length),p,u32(crc(p))])}

export function pngRGB(w,h,rgb){const raw=new Uint8Array(h*(1+w*3));for(let y=0;y<h;y++)raw.set(rgb.subarray(y*w*3,(y+1)*w*3),y*(1+w*3)+1);const blocks=[Uint8Array.of(0x78,0x01)];let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521}for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i),inv=65535-n;blocks.push(Uint8Array.of(i+n===raw.length?1:0,n&255,n>>>8,inv&255,inv>>>8),raw.subarray(i,i+n))}blocks.push(u32((b<<16)|a));return concat([Uint8Array.of(137,80,78,71,13,10,26,10),pngChunk("IHDR",concat([u32(w),u32(h),Uint8Array.of(8,2,0,0,0)])),pngChunk("IDAT",concat(blocks)),pngChunk("IEND",new Uint8Array(0))])}

export function clayTile(size=128){
 const rgb=new Uint8Array(size*size*3),fract=x=>x-Math.floor(x),clamp=x=>Math.max(0,Math.min(1,x));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,row=Math.floor(v*4),p=fract(u*4+(row%2)*.5),q=fract(v*4);
  const seam=Math.min(p,1-p),head=Math.min(q,1-q),barrel=Math.pow(Math.sin(Math.PI*p),.65);
  const relief=.62+.33*barrel+.12*Math.sin(2*Math.PI*p)-.28*(1-clamp(seam/.09))-.19*(1-clamp(head/.09));
  const grain=.025*Math.sin(2*Math.PI*(u*17+v*11))+.02*Math.cos(2*Math.PI*(u*29-v*19));
  const variation=.035*Math.sin(2*Math.PI*(u*2+v*3));
  const tone=relief+grain+variation,idx=(y*size+x)*3;
  for(let k=0;k<3;k++)rgb[idx+k]=Math.round(255*clamp([.72,.38,.23][k]*tone+[.035,.017,.009][k]));
 }
 return pngRGB(size,size,rgb);
}

export function unpackGLB(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length)throw Error("Invalid GLB");
 const n=d.getUint32(12,true),start=20+n;
 if(d.getUint32(16,true)!==0x4e4f534a||d.getUint32(start+4,true)!==0x004e4942||start+8+d.getUint32(start,true)!==bytes.length)throw Error("Unexpected GLB chunks");
 const json=JSON.parse(String.fromCharCode(...bytes.subarray(20,start))),bin=bytes.subarray(start+8);
 return {json,bin};
}

export function packGLB(json,bin){
 const pad=(a,v)=>{const n=(4-a.length%4)%4;return concat([a,new Uint8Array(n).fill(v)])};
 const js=pad(ascii(JSON.stringify(json)),32),b=pad(bin,0),out=new Uint8Array(28+js.length+b.length),d=new DataView(out.buffer);
 [0x46546c67,2,out.length,js.length,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true));
 out.set(js,20);const p=20+js.length;d.setUint32(p,b.length,true);d.setUint32(p+4,0x004e4942,true);out.set(b,p+8);return out;
}

export function bakeRoof(bytes,tile=clayTile()){
 const {json:j,bin}=unpackGLB(bytes);
 if(j.buffers.length!==1||j.images?.length||j.textures?.length||j.buffers[0].byteLength!==bin.length)throw Error("Unexpected roof input");
 const mesh=j.meshes.find(m=>m.name==="upper_roof_eaves"),p=mesh?.primitives?.[0],a=j.accessors[p?.attributes.POSITION],v=j.bufferViews[a?.bufferView];
 if(mesh.primitives.length!==1||a.componentType!==5126||a.type!=="VEC3"||v.byteStride||a.byteOffset||j.nodes.some(n=>n.matrix||n.translation||n.rotation||n.scale))throw Error("Roof signature changed");
 const uv=new Uint8Array(a.count*8),d=new DataView(uv.buffer),src=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 for(let i=0;i<a.count;i++){
  const x=src.getFloat32(v.byteOffset+i*12,true),z=src.getFloat32(v.byteOffset+i*12+8,true);
  d.setFloat32(i*8,x/.52,true);d.setFloat32(i*8+4,z/.64,true);
 }
 const uvView=j.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:uv.length,target:34962})-1;
 const uvAccessor=j.accessors.push({bufferView:uvView,componentType:5126,count:a.count,type:"VEC2"})-1;
 p.attributes.TEXCOORD_1=uvAccessor;
 const imageView=j.bufferViews.push({buffer:0,byteOffset:bin.length+uv.length,byteLength:tile.length})-1;
 j.images=[{name:"Procedural_terracotta_tiles_266",bufferView:imageView,mimeType:"image/png"}];j.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];j.textures=[{sampler:0,source:0}];
 const mat=j.materials[p.material];if(mat.name!=="dinh_tile_clay")throw Error("Unexpected material");
 mat.pbrMetallicRoughness.baseColorFactor=[1,1,1,1];mat.pbrMetallicRoughness.baseColorTexture={index:0,texCoord:1};mat.pbrMetallicRoughness.metallicFactor=.04;mat.pbrMetallicRoughness.roughnessFactor=.79;
 const out=concat([bin,uv,tile]);j.buffers[0].byteLength=out.length;return packGLB(j,out);
}
