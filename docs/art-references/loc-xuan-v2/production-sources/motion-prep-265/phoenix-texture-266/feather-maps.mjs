// ART-04B: deterministic procedural feather microtexture candidate, not approved painted art.
// PNG encoder uses stored DEFLATE blocks to remain dependency-free and reproducible.
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),byte=x=>Math.round(255*clamp(x));
const concat=parts=>{const a=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let o=0;for(const p of parts){a.set(p,o);o+=p.length;}return a;};
const u32=n=>Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);
function crc(a){let c=0xffffffff;for(const b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const t=Uint8Array.from(name,x=>x.charCodeAt(0)),p=concat([t,data]);return concat([u32(data.length),p,u32(crc(p))]);}
export function pngRGB(w,h,rgb){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||rgb.length!==w*h*3)throw Error('PNG dimensions');
 const raw=new Uint8Array(h*(1+w*3));for(let y=0;y<h;y++)raw.set(rgb.subarray(y*w*3,(y+1)*w*3),y*(1+w*3)+1);
 let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
 const blocks=[Uint8Array.of(0x78,0x01)];for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i),m=(~n)&65535;blocks.push(Uint8Array.of(i+n===raw.length?1:0,n&255,n>>8,m&255,m>>8),raw.subarray(i,i+n));}blocks.push(u32((b<<16)|a));
 return concat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',concat([u32(w),u32(h),Uint8Array.of(8,2,0,0,0)])),chunk('IDAT',concat(blocks)),chunk('IEND',new Uint8Array())]);
}
// Existing albedo is preserved. Microstructure uses feather-local UV and a
// smooth shaft plus paired barbs, with a separate warm tint encoded as vertex color.
export function featherMaps(size=128){
 if(![64,128,256].includes(size))throw Error('texture size');
 const height=(u,v)=>{const x=u-.5,shaft=Math.exp(-x*x*950),phase=2*Math.PI*(v*29+Math.abs(x)*13+.18*Math.sin(v*17)),grain=Math.sin(2*Math.PI*(u*23+v*19));return .22*shaft+.045*Math.sin(phase)+.012*grain;};
 const normal=new Uint8Array(size*size*3),mr=new Uint8Array(normal.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,d=1/size;
  const dx=(height(u+d,v)-height(u-d,v))/(2*d),dy=(height(u,v+d)-height(u,v-d))/(2*d),n=[-dx*.012,-dy*.012,1],l=Math.hypot(...n),i=(y*size+x)*3;
  normal.set(n.map(a=>byte(.5+.5*a/l)),i);
  mr.set([255,byte(.66+.14*Math.sin(Math.PI*v)+.045*Math.sin(2*Math.PI*(v*29+Math.abs(u-.5)*13))),byte(.38+.16*Math.exp(-((u-.5)**2)*80))],i);
 }
 return {size,normal,mr,normalPNG:pngRGB(size,size,normal),mrPNG:pngRGB(size,size,mr)};
}
export function applyFeatherMaps(bytes,size=128){
 const {g,bin}=readGLB(bytes),m=featherMaps(size),chunks=[bin];let offset=bin.length;
 function append(data){const pad=(-offset)&3;if(pad){chunks.push(new Uint8Array(pad));offset+=pad;}const i=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1;chunks.push(data);offset+=data.length;return i;}
 function texture(name,data){const source=g.images.push({name,mimeType:'image/png',bufferView:append(data)})-1;return g.textures.push({source,sampler:0})-1;}
 const n=texture('phoenix_barb_normal_266',m.normalPNG),r=texture('phoenix_barb_metalrough_266',m.mrPNG);
 const names=['M_PhoenixWingFeather','M_PhoenixTailPlume'];
 for(const name of names){const mat=g.materials.find(x=>x.name===name);if(!mat)throw Error('missing '+name);mat.normalTexture={index:n,scale:.65};mat.pbrMetallicRoughness.metallicRoughnessTexture={index:r};}
 g.buffers[0].byteLength=offset;
 return {bytes:writeGLB(g,concat(chunks)),maps:{size,normalBytes:m.normalPNG.length,mrBytes:m.mrPNG.length,normalTexture:n,mrTexture:r}};
}
export function verifyFeatherMaps(input,output){
 const a=readGLB(input),b=readGLB(output),must=(v,m)=>{if(!v)throw Error(m);};
 must(a.bin.every((v,i)=>v===b.bin[i]),'original binary changed');
 for(const k of ['nodes','meshes','skins','animations','accessors','samplers','extensionsUsed'])must(JSON.stringify(a.g[k])===JSON.stringify(b.g[k]),k+' changed');
 for(const k of ['images','textures','bufferViews'])must(JSON.stringify(a.g[k])===JSON.stringify(b.g[k].slice(0,a.g[k].length)),k+' prefix changed');
 must(b.g.images.length===a.g.images.length+2&&b.g.textures.length===a.g.textures.length+2,'append count');
 for(let i=0;i<a.g.materials.length;i++){const x=a.g.materials[i],y=b.g.materials[i];must(JSON.stringify(x.pbrMetallicRoughness.baseColorTexture)===JSON.stringify(y.pbrMetallicRoughness.baseColorTexture),'albedo changed');if(!['M_PhoenixWingFeather','M_PhoenixTailPlume'].includes(x.name))must(JSON.stringify(x)===JSON.stringify(y),'unrelated material changed');}
 return {originalBinaryPreserved:true,geometryAndMotionIdentical:true,originalAlbedoPreserved:true,addedImages:2,addedTextures:2,inputBytes:input.length,outputBytes:output.length};
}
