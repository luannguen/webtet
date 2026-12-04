import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';

// ART-14E2: use the existing artist/lookdev texture bindings and component topology.
// This is a linear vertex-color overlay, not new anatomical artwork.
export function bakePlumage(input) {
 const assert=(v,m)=>{if(!v)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const {g,bin}=readGLB(input),old=readGLB(input),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 const mesh=g.meshes.find(m=>m.name==='PhoenixMesh');
 assert(mesh?.primitives.length===8,'unexpected mesh');
 function read(id,component,dim) {
  const a=g.accessors[id],v=g.bufferViews[a.bufferView],sz=component===5126?4:2,o=(v.byteOffset??0)+(a.byteOffset??0);
  assert(a.componentType===component&&a.type===({1:'SCALAR',2:'VEC2',3:'VEC3'}[dim])&&v.buffer===0&&!a.sparse&&!v.byteStride&&o+a.count*dim*sz<=(v.byteOffset??0)+v.byteLength&&o+a.count*dim*sz<=bin.length,'accessor layout');
  return Array.from({length:a.count},(_,i)=>Array.from({length:dim},(_,k)=>component===5126?dv.getFloat32(o+(i*dim+k)*sz,true):dv.getUint16(o+(i*dim+k)*sz,true)));
 }
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 function paint(index,material,expectedGroups,expectedVertices) {
  const p=mesh.primitives[index];assert(g.materials[p.material].name===material&&p.attributes.COLOR_0===undefined,'material mismatch');
  const pos=read(p.attributes.POSITION,5126,3),uv=read(p.attributes.TEXCOORD_0,5126,2),ix=read(p.indices,5123,1).flat(),parents=pos.map((_,i)=>i);
  const root=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i};
  for(let i=0;i<ix.length;i+=3){assert(ix[i]<pos.length&&ix[i+1]<pos.length&&ix[i+2]<pos.length,'index');parents[root(ix[i+1])]=root(ix[i]);parents[root(ix[i+2])]=root(ix[i]);}
  const groups=new Map();for(let i=0;i<pos.length;i++){const key=root(i);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
  assert(groups.size===expectedGroups&&pos.length===expectedVertices,'component topology drift');
  const colors=new Uint8Array(pos.length*4),min=[255,255,255],max=[0,0,0];let rootTipGroups=0;
  const components=[];
  for(const ids of groups.values()){
   const tail=index===1,main=!tail&&ids.length===781;
   const rootIds=ids.filter(i=>uv[i][1]>.9),tipIds=ids.filter(i=>uv[i][1]<.1);
   const mean=(ids,k)=>ids.reduce((s,i)=>s+pos[i][k],0)/ids.length;
   if(tail){assert(rootIds.length&&tipIds.length&&mean(tipIds,0)>mean(rootIds,0),'tail root-tip orientation');rootTipGroups++;}
   const length=tail?Math.hypot(...[0,1,2].map(k=>mean(tipIds,k)-mean(rootIds,k))):0;
   const plumeTone=smooth((length-1.1)/1.0),localMin=[255,255,255],localMax=[0,0,0];
   for(const i of ids){
    const [x,y,z]=pos[i],[u,v]=uv[i];assert([x,y,z,u,v].every(Number.isFinite)&&u>=-1e-5&&u<=1.00001&&v>=-1e-5&&v<=1.00001,'invalid coordinates');
    let c;
    if(tail){
     // Warm root occlusion, brighter central vane and tip, and darker rolled edges.
     // Seven plumes differ by their actual length; no per-frame variation or shimmer.
     const rootShade=smooth((v-.35)/.65),edge=smooth((Math.abs(u-.5)*2-.40)/.60);
     const mid=smooth((1-v)/.45),occlusion=.11+.095*rootShade+.08*edge;
     c=[.99-.55*occlusion+.025*mid,.97-.94*occlusion+.025*plumeTone,.94-1.30*occlusion+.04*plumeTone];
    }else if(main){
     // Keep the face/neck and breast bright; shade the belly and rear body,
     // using physical coordinates instead of the body texture's wrap seam.
     const belly=smooth((.12-y)/.52),rear=smooth((x-.12)/.48),head=smooth((y-.35)/.64),side=smooth(Math.abs(z)/.26);
     const shade=(.105*belly+.07*rear+.035*side)*(1-.8*head);
     c=[.99-.58*shade,.985-.95*shade,.97-1.35*shade];
    }else{
     // Matched left/right shoulder coverts: shade the attachment toward the body.
     const attach=1-smooth((Math.abs(z)-.12)/.72),edge=smooth((Math.abs(u-.5)*2-.4)/.6);
     const shade=.045+.16*attach+.035*edge;
     c=[.99-.55*shade,.98-.90*shade,.95-1.28*shade];
    }
    for(let k=0;k<3;k++){const n=Math.round(clamp(c[k])*255);colors[4*i+k]=n;min[k]=Math.min(min[k],n);max[k]=Math.max(max[k],n);localMin[k]=Math.min(localMin[k],n);localMax[k]=Math.max(localMax[k],n);}
    colors[4*i+3]=255;
   }
   components.push({vertices:ids.length,role:tail?'tail-plume':main?'body-neck-head':'shoulder-covert',min:localMin,max:localMax});
  }
  return {p,colors,report:{material,vertices:pos.length,components,rootTipGroups,min,max}};
 }
 const paints=[paint(1,'M_PhoenixTailPlume',7,357),paint(2,'M_PhoenixBodyPlumage',3,1041)];
 const start=(bin.length+3)&~3,full=new Uint8Array(start+paints.reduce((s,p)=>s+p.colors.length,0));full.set(bin);let cursor=start;
 for(const {p,colors} of paints){full.set(colors,cursor);const bv=g.bufferViews.push({buffer:0,byteOffset:cursor,byteLength:colors.length,target:34962})-1;p.attributes.COLOR_0=g.accessors.push({bufferView:bv,componentType:5121,normalized:true,count:colors.length/4,type:'VEC4'})-1;cursor+=colors.length;}
 g.buffers[0].byteLength=full.length;
 const bytes=writeGLB(g,full),check=readGLB(bytes);
 assert(check.bin.subarray(0,bin.length).every((v,i)=>v===bin[i]),'existing binary changed');
 for(const k of Object.keys(old.g))if(!['accessors','bufferViews','buffers','meshes'].includes(k))assert(same(old.g[k],check.g[k]),'protected '+k);
 for(const k of ['accessors','bufferViews'])assert(same(old.g[k],check.g[k].slice(0,old.g[k].length)),'existing '+k);
 const restore=JSON.parse(JSON.stringify(check.g.meshes));for(const i of [1,2])delete restore.find(m=>m.name==='PhoenixMesh').primitives[i].attributes.COLOR_0;
 assert(same(restore,old.g.meshes),'mesh changed beyond COLOR_0');
 return {bytes,report:{status:'PLUMAGE_LOOKDEV_CANDIDATE',tail:paints[0].report,body:paints[1].report,addedBinaryBytes:full.length-bin.length,extraTriangles:0,extraTextures:0,protectedGeometrySkinAnimationExact:true,inputBytes:input.length,outputBytes:bytes.length,gate:'HOLD'}};
}
