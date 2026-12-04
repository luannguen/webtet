import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';

export function bakeFeatherDepth(input){
 const must=(v,m)=>{if(!v)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const {g,bin}=readGLB(input),old=readGLB(input),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 const mesh=g.meshes.find(m=>m.name==='PhoenixMesh'),prims=mesh.primitives,front=prims[0],covertBack=prims[6],under=prims[7];
 must(prims.length===8&&g.materials[front.material].name==='M_PhoenixWingFeather'&&g.materials[under.material].name==='M_PhoenixWingUnderside'&&g.materials[covertBack.material].name==='M_PhoenixWingFeather','wing material layout');
 must([covertBack,under].every(p=>p.attributes.POSITION===front.attributes.POSITION&&p.attributes.TEXCOORD_0===front.attributes.TEXCOORD_0)&&[front,covertBack,under].every(p=>p.attributes.COLOR_0===undefined),'wing attributes');
 function values(id,type,component,n){
  const a=g.accessors[id],v=g.bufferViews[a.bufferView],sz=component===5126?4:2,o=(v.byteOffset??0)+(a.byteOffset??0);
  must(a.type===type&&a.componentType===component&&v.buffer===0&&!a.sparse&&!v.byteStride&&o+a.count*n*sz<=(v.byteOffset??0)+v.byteLength&&o+a.count*n*sz<=bin.length,'accessor format');
  return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>component===5126?dv.getFloat32(o+(i*n+k)*sz,true):dv.getUint16(o+(i*n+k)*sz,true)));
 }
 const pos=values(front.attributes.POSITION,'VEC3',5126,3),uv=values(front.attributes.TEXCOORD_0,'VEC2',5126,2),ix=values(front.indices,'SCALAR',5123,1).flat(),back=values(under.indices,'SCALAR',5123,1).flat(),parents=pos.map((_,i)=>i);
 const root=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i;};
 for(let i=0;i<ix.length;i+=3){parents[root(ix[i+1])]=root(ix[i]);parents[root(ix[i+2])]=root(ix[i]);}
 const groups=new Map();for(let i=0;i<pos.length;i++){const r=root(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(i)}
 const wingGroups=new Set(back.map(root));must(groups.size===119&&wingGroups.size===70&&pos.length===2529,'feather topology drift');
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 // COLOR_0 is a linear multiplier on the existing painted/procedural embedded albedo.
 // Root occlusion follows each component's existing root-to-tip UV (v=1 root);
 // variation follows absolute lateral position, keeping left/right design coherent.
 const dorsal=new Uint8Array(pos.length*4),ventral=new Uint8Array(pos.length*4);
 let min=[255,255,255],max=[0,0,0],underMin=[255,255,255],underMax=[0,0,0],rootTipGroups=0;
 for(const [key,ids] of groups){
  const flight=wingGroups.has(key),rootIds=ids.filter(i=>uv[i][1]>.90),tipIds=ids.filter(i=>uv[i][1]<.10);
  const meanZ=arr=>arr.reduce((s,i)=>s+Math.abs(pos[i][2]),0)/Math.max(1,arr.length);
  const z0=meanZ(rootIds),z1=meanZ(tipIds);
  if(flight){must(rootIds.length&&tipIds.length,'missing feather UV ends');if(z1>z0)rootTipGroups++;}
  const layer=smooth((z0-.18)/1.0),band=.5+.5*Math.sin(z0*17+Math.abs(z1-z0)*7),base=.96-.065*band;
  for(const i of ids){
   const [u,v]=uv[i],isRoot=smooth((v-.45)/.55),edge=smooth((Math.abs(u-.5)*2-.55)/.45),covert=flight?1:.65;
   const shade=covert*(.06+.075*(1-layer))*isRoot+.035*edge*isRoot;
   const a=[base-shade*.58,base-shade*.88,base-shade*1.1];
   const b=[.99-.07*band-shade*.83,.985-.07*band-shade*1.12,.97-.075*band-shade*1.35];
   for(let k=0;k<3;k++){const x=Math.round(clamp(a[k])*255),y=Math.round(clamp(b[k])*255);dorsal[4*i+k]=x;ventral[4*i+k]=y;min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);underMin[k]=Math.min(underMin[k],y);underMax[k]=Math.max(underMax[k],y);}
   dorsal[4*i+3]=ventral[4*i+3]=255;
  }
 }
 must(rootTipGroups===70,'wing UV root-to-tip orientation changed');
 const start=(bin.length+3)&~3,full=new Uint8Array(start+dorsal.length+ventral.length);full.set(bin);full.set(dorsal,start);full.set(ventral,start+dorsal.length);
 const add=(offset,bytes)=>{const bv=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962})-1;return g.accessors.push({bufferView:bv,componentType:5121,normalized:true,count:pos.length,type:'VEC4'})-1;};
 const a=add(start,dorsal),c=add(start+dorsal.length,ventral);
 front.attributes.COLOR_0=covertBack.attributes.COLOR_0=a;under.attributes.COLOR_0=c;g.buffers[0].byteLength=full.length;
 const output=writeGLB(g,full),check=readGLB(output);
 must(check.bin.subarray(0,bin.length).every((x,i)=>x===bin[i]),'original binary changed');
 for(const k of Object.keys(old.g))if(!['accessors','bufferViews','buffers','meshes'].includes(k))must(same(old.g[k],check.g[k]),'protected JSON '+k);
 for(const k of ['accessors','bufferViews'])must(same(old.g[k],check.g[k].slice(0,old.g[k].length)),'protected '+k);
 const restored=JSON.parse(JSON.stringify(check.g.meshes));for(const i of [0,6,7])delete restored.find(m=>m.name==='PhoenixMesh').primitives[i].attributes.COLOR_0;
 must(same(restored,old.g.meshes),'mesh drift');
 return {bytes:output,report:{status:'FEATHER_COMPONENT_LOOKDEV_CANDIDATE',vertices:pos.length,components:groups.size,flightFeathers:wingGroups.size,covertComponents:groups.size-wingGroups.size,rootTipGroups,frontRange:{min,max},undersideRange:{min:underMin,max:underMax},addedBinaryBytes:full.length-bin.length,extraTriangles:0,extraTextures:0,protectedGeometrySkinAnimationExact:true,inputBytes:input.length,outputBytes:output.length,gate:'HOLD'}};
}
